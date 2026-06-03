import uuid
import chromadb
from openai import OpenAI
from typing import List, Dict, Any, Optional
from app.config import settings

class VectorService:
    def __init__(self):
        self.chroma_client = chromadb.PersistentClient(path=settings.CHROMA_DB_DIR)
        self.collection = self.chroma_client.get_or_create_collection(
            name="financial_docs",
            metadata={"hnsw:space": "cosine"}
        )
        self._openai_client = None

    @property
    def openai_client(self):
        if self._openai_client is None:
            self._openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        return self._openai_client

    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for a list of texts using text-embedding-3-small.
        """
        if not texts:
            return []
        
        # Batch requests to OpenAI (limit batch size to 100 texts at a time)
        embeddings = []
        batch_size = 100
        for i in range(0, len(texts), batch_size):
            batch = texts[i:i + batch_size]
            response = self.openai_client.embeddings.create(
                input=batch,
                model="text-embedding-3-small"
            )
            embeddings.extend([item.embedding for item in response.data])
        return embeddings

    def add_chunks(self, document_id: int, company_name: str, document_type: str, year: int, quarter: Optional[str], chunks: List[Dict[str, Any]], file_name: str):
        """
        Store chunks, embeddings, and metadata in ChromaDB.
        """
        if not chunks:
            return

        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.get_embeddings(texts)
        
        ids = []
        metadatas = []
        
        for idx, chunk in enumerate(chunks):
            chunk_id = f"doc_{document_id}_p{chunk['page_number']}_c{idx}_{uuid.uuid4().hex[:6]}"
            ids.append(chunk_id)
            
            # ChromaDB metadata must have simple types: str, int, float, bool
            metadatas.append({
                "document_id": document_id,
                "file_name": file_name,
                "company_name": company_name,
                "document_type": document_type,
                "year": year,
                "quarter": quarter if quarter else "None",
                "page_number": chunk["page_number"]
            })

        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=texts
        )

    def _build_where_clause(self, company_name: Optional[str] = None, document_type: Optional[str] = None, year: Optional[int] = None, quarter: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Builds ChromaDB's where metadata query.
        """
        conditions = []
        if company_name:
            conditions.append({"company_name": company_name})
        if document_type:
            conditions.append({"document_type": document_type})
        if year:
            conditions.append({"year": int(year)})
        if quarter:
            conditions.append({"quarter": quarter})

        if not conditions:
            return None
        elif len(conditions) == 1:
            return conditions[0]
        else:
            return {"$and": conditions}

    def search(self, query: str, limit: int = 10, company_name: Optional[str] = None, document_type: Optional[str] = None, year: Optional[int] = None, quarter: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Perform a similarity search in ChromaDB.
        """
        query_embedding = self.get_embeddings([query])[0]
        where_clause = self._build_where_clause(company_name, document_type, year, quarter)

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=limit,
            where=where_clause
        )

        formatted_results = []
        if results and results["documents"] and len(results["documents"][0]) > 0:
            for idx in range(len(results["documents"][0])):
                formatted_results.append({
                    "text": results["documents"][0][idx],
                    "metadata": results["metadatas"][0][idx],
                    "distance": results["distances"][0][idx] if "distances" in results and results["distances"] else 0.0
                })
        return formatted_results

    def delete_document_chunks(self, document_id: int):
        """
        Delete all chunks associated with a document_id.
        """
        self.collection.delete(
            where={"document_id": document_id}
        )

# Singleton vector service instance
vector_service = VectorService()
