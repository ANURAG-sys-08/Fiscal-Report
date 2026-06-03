import json
from openai import OpenAI
from typing import List, Dict, Any, Optional, Tuple
from app.config import settings
from app.schemas import Citation

class LLMService:
    def __init__(self):
        self._openai_client = None

    @property
    def openai_client(self):
        if self._openai_client is None:
            self._openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        return self._openai_client

    def get_model(self, model_override: Optional[str] = None) -> str:
        return model_override if model_override else settings.OPENAI_MODEL

    def rewrite_query(self, query: str, model_override: Optional[str] = None) -> str:
        """
        Rewrite a search query to optimize it for similarity search in financial documents.
        """
        model = self.get_model(model_override)
        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are an assistant for a Financial Research Copilot. Rewrite the user's question "
                            "into a descriptive, keyword-rich search query optimized for vector database similarity search. "
                            "Focus on financial terms, balance sheet items, income statements, or transcript sections. "
                            "Do not include search operators like AND, OR, or quotes. "
                            "Output ONLY the rewritten search query. No preamble, no explanation."
                        )
                    },
                    {"role": "user", "content": f"Question: {query}"}
                ],
                temperature=0.0
            )
            rewritten = response.choices[0].message.content.strip()
            return rewritten if rewritten else query
        except Exception as e:
            # Fallback to original query on failure
            print(f"Error during query rewriting: {e}")
            return query

    def rerank_chunks(self, query: str, chunks: List[Dict[str, Any]], limit: int = 5, model_override: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Score and rerank similarity search chunks using a lightweight LLM call.
        Returns the top `limit` chunks.
        """
        if not chunks:
            return []
        
        if len(chunks) <= limit:
            return chunks

        model = self.get_model(model_override)
        # Format chunks for LLM scoring
        chunks_input = []
        for idx, chunk in enumerate(chunks):
            chunks_input.append({
                "index": idx,
                "text": chunk["text"][:300] + "..." if len(chunk["text"]) > 300 else chunk["text"]
            })

        prompt = (
            f"User Query: {query}\n\n"
            f"Here are {len(chunks)} text snippets from financial reports. "
            "Evaluate the relevance of each snippet to answering the user query. "
            "Assign a score from 0 to 10 (10 being highly relevant and containing direct answers, 0 being completely irrelevant).\n"
            "Return your scores as a JSON array of objects, with keys 'index' and 'score':\n"
            '[{"index": 0, "score": 8.5}, {"index": 1, "score": 2.0}, ...]\n'
            "Return ONLY the raw JSON list. Do not include any markdown wrapper like ```json."
        )

        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a financial analyst. You output clean JSON arrays only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.0,
                response_format={"type": "json_object"}
            )
            
            raw_res = response.choices[0].message.content.strip()
            # Clean possible markdown wrapping if returned anyway
            if raw_res.startswith("```"):
                lines = raw_res.split("\n")
                if lines[0].startswith("```"):
                    lines = lines[1:]
                if lines[-1].startswith("```"):
                    lines = lines[:-1]
                raw_res = "\n".join(lines).strip()
            
            data = json.loads(raw_res)
            # Support both {"scores": [...]} and a direct array if returned
            scores_list = data.get("scores", data) if isinstance(data, dict) else data
            if not isinstance(scores_list, list):
                scores_list = list(data.values())[0] if isinstance(data, dict) and data else []

            score_map = {item["index"]: float(item["score"]) for item in scores_list if "index" in item and "score" in item}
            
            # Sort original chunks based on scores
            scored_chunks = []
            for idx, chunk in enumerate(chunks):
                score = score_map.get(idx, 0.0)
                scored_chunks.append((score, chunk))
            
            scored_chunks.sort(key=lambda x: x[0], reverse=True)
            return [chunk for score, chunk in scored_chunks[:limit]]
        except Exception as e:
            print(f"Error during chunk reranking: {e}")
            # Fallback to vector search ranking on failure
            return chunks[:limit]

    def generate_rag_answer(self, query: str, chunks: List[Dict[str, Any]], model_override: Optional[str] = None) -> Tuple[str, List[Citation]]:
        """
        Generate a RAG answer based on top chunks, returns (answer, citations).
        """
        if not chunks:
            return "No relevant financial documents were found in the database to answer this question. Please upload documents first.", []

        model = self.get_model(model_override)
        context_str = ""
        citation_mapping = []

        for idx, chunk in enumerate(chunks):
            doc_idx = idx + 1
            meta = chunk["metadata"]
            
            # Save mapping
            citation_mapping.append(Citation(
                document_id=meta.get("document_id", 0),
                file_name=meta.get("file_name", "Unknown"),
                company_name=meta.get("company_name", "Unknown"),
                document_type=meta.get("document_type", "Unknown"),
                year=int(meta.get("year", 0)),
                quarter=meta.get("quarter") if meta.get("quarter") != "None" else None,
                page_number=int(meta.get("page_number", 1)),
                text=chunk["text"]
            ))

            # Build context string
            doc_info = f"{meta.get('company_name')} {meta.get('year')} {meta.get('document_type')}"
            if meta.get("quarter") and meta.get("quarter") != "None":
                doc_info += f" {meta.get('quarter')}"
            
            context_str += f"Context [{doc_idx}] (Source: {doc_info}, Page {meta.get('page_number')}):\n{chunk['text']}\n\n"

        prompt = (
            f"User Question: {query}\n\n"
            "Context Snippets:\n"
            f"{context_str}"
            "--- Instructions:\n"
            "1. Answer the user question comprehensively, professionally, and structured using markdown.\n"
            "2. Rely ONLY on the provided Context Snippets. Do not make up info or assume facts. If information is missing, state it clearly.\n"
            "3. Cite sources in the body of the answer using numbers corresponding to the context index in brackets, e.g. [1], [2].\n"
            "4. Combine multiple citations where appropriate, e.g. [1][3]. Make sure every assertion of fact, especially financial figures, has a citation.\n"
            "Let's begin."
        )

        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a professional financial research assistant. Format all responses using beautiful markdown syntax."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2
            )
            answer = response.choices[0].message.content.strip()
            
            # Filter citation mapping: only return citations that the model actually used in the answer
            used_citations = []
            for idx, citation in enumerate(citation_mapping):
                citation_marker = f"[{idx + 1}]"
                if citation_marker in answer:
                    used_citations.append(citation)
            
            # If no citations were explicitly found, return all available reranked contexts as citations
            if not used_citations:
                used_citations = citation_mapping

            return answer, used_citations
        except Exception as e:
            return f"Error generating answer: {str(e)}", []

    def extract_financial_metrics(self, company_name: str, year: int, quarter: Optional[str], chunks: List[Dict[str, Any]], model_override: Optional[str] = None) -> Dict[str, Any]:
        """
        Extract key financial metrics from context chunks using JSON schema.
        """
        model = self.get_model(model_override)
        
        context_str = ""
        for idx, chunk in enumerate(chunks):
            meta = chunk["metadata"]
            context_str += f"Context [{idx+1}] (Page {meta.get('page_number')}):\n{chunk['text']}\n\n"

        prompt = (
            f"Company: {company_name}\n"
            f"Period: {year}" + (f" {quarter}" if quarter else " Annual") + "\n\n"
            "Relevant Text Chunks:\n"
            f"{context_str}"
            "Extract the following financial metrics if they are explicitly mentioned. Keep numbers as floating point values in millions (e.g. 154200.0 for $154.2 Billion, or 12.5 for 12.5 Million). "
            "For EPS, keep it as exact value (e.g. 4.25). If a metric is not mentioned or cannot be calculated, return null.\n"
            "Also return the citation indexes (1-based from the Context) representing where you found the value.\n"
            "Format the output strictly as a JSON object with the following fields:\n"
            "{\n"
            '  "revenue": float or null,\n'
            '  "revenue_citation": [int] or null,\n'
            '  "net_income": float or null,\n'
            '  "net_income_citation": [int] or null,\n'
            '  "operating_income": float or null,\n'
            '  "operating_income_citation": [int] or null,\n'
            '  "eps": float or null,\n'
            '  "eps_citation": [int] or null,\n'
            '  "operating_cash_flow": float or null,\n'
            '  "operating_cash_flow_citation": [int] or null\n'
            "}\n"
            "Return ONLY the raw JSON object. Do not wrap in markdown."
        )

        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a financial metrics extractor. Output structured JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.0,
                response_format={"type": "json_object"}
            )
            raw_res = response.choices[0].message.content.strip()
            data = json.loads(raw_res)
            return data
        except Exception as e:
            print(f"Error extracting metrics: {e}")
            return {
                "revenue": None, "revenue_citation": None,
                "net_income": None, "net_income_citation": None,
                "operating_income": None, "operating_income_citation": None,
                "eps": None, "eps_citation": None,
                "operating_cash_flow": None, "operating_cash_flow_citation": None
            }

    def extract_risks(self, company_name: str, year: int, chunks: List[Dict[str, Any]], model_override: Optional[str] = None) -> Dict[str, Any]:
        """
        Extract and categorize business risks from document chunks.
        """
        model = self.get_model(model_override)
        context_str = ""
        for idx, chunk in enumerate(chunks):
            meta = chunk["metadata"]
            context_str += f"Context [{idx+1}] (Page {meta.get('page_number')}):\n{chunk['text']}\n\n"

        prompt = (
            f"Company: {company_name}\n"
            f"Year: {year}\n\n"
            "Text Chunks:\n"
            f"{context_str}"
            "Based on the text above, extract the risks faced by the company and categorize them into:\n"
            "1. Business Risks (general competition, strategy, products)\n"
            "2. Operational Risks (supply chain, systems, talent, execution)\n"
            "3. Market Risks (currency, interest rate, economic downturn, inflation)\n"
            "4. Regulatory Risks (legal, environmental, tax, compliance)\n\n"
            "For each category, provide a concise summary paragraph and a list of key bullet points. "
            "Cite the context sources (1-based indexes) for each point.\n"
            "Format the output strictly as a JSON object with this structure:\n"
            "{\n"
            '  "business_risks": {"summary": "...", "bullets": [{"text": "...", "citations": [int]}]},\n'
            '  "operational_risks": {"summary": "...", "bullets": [{"text": "...", "citations": [int]}]},\n'
            '  "market_risks": {"summary": "...", "bullets": [{"text": "...", "citations": [int]}]},\n'
            '  "regulatory_risks": {"summary": "...", "bullets": [{"text": "...", "citations": [int]}]}\n'
            "}\n"
            "Return ONLY the raw JSON object. Do not wrap in markdown."
        )

        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a risk analysis specialist. Output structured JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.0,
                response_format={"type": "json_object"}
            )
            raw_res = response.choices[0].message.content.strip()
            return json.loads(raw_res)
        except Exception as e:
            print(f"Error extracting risks: {e}")
            return {
                "business_risks": {"summary": f"Could not extract business risks: {e}", "bullets": []},
                "operational_risks": {"summary": "", "bullets": []},
                "market_risks": {"summary": "", "bullets": []},
                "regulatory_risks": {"summary": "", "bullets": []}
            }

    def generate_comparison(self, company_a: str, company_b: str, year: Optional[int], comparison_type: str, company_a_chunks: List[Dict[str, Any]], company_b_chunks: List[Dict[str, Any]], model_override: Optional[str] = None) -> str:
        model = self.get_model(model_override)
        
        context_a = "\n".join([f"- {chunk['text']}" for chunk in company_a_chunks])
        context_b = "\n".join([f"- {chunk['text']}" for chunk in company_b_chunks])
        
        year_str = f" for the year {year}" if year else ""
        
        prompt = (
            f"Compare {company_a} and {company_b}{year_str} based on their financial documents.\n"
            f"Comparison Type: {comparison_type}\n\n"
            f"Here are relevant extracts for {company_a}:\n{context_a}\n\n"
            f"Here are relevant extracts for {company_b}:\n{context_b}\n\n"
            "Generate a structured, professional, and detailed side-by-side comparison report. "
            "Use Markdown formatting like tables, headers, and bullet points. "
            "Highlight key differences in their financial performance, strategy, risks, or investments as appropriate. "
            "Rely only on the provided facts."
        )
        
        try:
            response = self.openai_client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": "You are a professional financial research assistant specializing in competitive analysis."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            return f"Error generating comparison: {str(e)}"

# Singleton LLM service instance
llm_service = LLMService()
