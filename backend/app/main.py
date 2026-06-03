from fastapi import FastAPI, Depends, UploadFile, File, Form, BackgroundTasks, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import os
import json
from typing import List, Optional

from app import models, schemas, database
from app.config import settings
from app.services.document_service import DocumentService
from app.services.vector_service import vector_service
from app.services.llm_service import llm_service

# Initialize tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Financial Research Copilot API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def run_ingestion_in_background(document_id: int):
    """
    Background job to run text extraction, chunking, vector embedding storage,
    and automatic financial metrics extraction/caching in SQLite.
    """
    db = database.SessionLocal()
    try:
        # Retrieve document
        doc = db.query(models.Document).filter(models.Document.id == document_id).first()
        if not doc:
            print(f"Background task: Doc {document_id} not found in database.")
            return

        file_path = os.path.join(settings.UPLOAD_DIR, doc.file_name)
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File {doc.file_name} does not exist in upload directory.")

        # 1. Extract text page-by-page
        pages_data = DocumentService.extract_text_from_pdf(file_path)
        
        # 2. Chunk text
        chunks = DocumentService.chunk_document(pages_data)
        
        # 3. Add chunks to ChromaDB
        vector_service.add_chunks(
            document_id=doc.id,
            company_name=doc.company_name,
            document_type=doc.document_type,
            year=doc.year,
            quarter=doc.quarter,
            chunks=chunks,
            file_name=doc.file_name
        )
        
        # 4. Extract and cache financial metrics
        # Search for metrics-related chunks in the uploaded document
        metric_chunks = vector_service.search(
            query="financial statements, income statement, balance sheet, revenue, net income, operating cash flow, EPS",
            limit=8,
            company_name=doc.company_name,
            document_type=doc.document_type,
            year=doc.year,
            quarter=doc.quarter
        )
        
        metrics_data = llm_service.extract_financial_metrics(
            company_name=doc.company_name,
            year=doc.year,
            quarter=doc.quarter,
            chunks=metric_chunks
        )
        
        # Save metrics to SQLite
        metric_record = models.FinancialMetric(
            document_id=doc.id,
            company_name=doc.company_name,
            year=doc.year,
            quarter=doc.quarter,
            revenue=metrics_data.get("revenue"),
            net_income=metrics_data.get("net_income"),
            operating_income=metrics_data.get("operating_income"),
            eps=metrics_data.get("eps"),
            operating_cash_flow=metrics_data.get("operating_cash_flow"),
            raw_json=json.dumps(metrics_data)
        )
        db.add(metric_record)
        
        # Update status
        doc.status = "completed"
        db.commit()
        print(f"Ingestion succeeded for doc {document_id}.")
    except Exception as e:
        db.rollback()
        # Fetch document again to update status to failed
        doc = db.query(models.Document).filter(models.Document.id == document_id).first()
        if doc:
            doc.status = "failed"
            doc.error_message = str(e)
            db.commit()
        print(f"Ingestion failed for doc {document_id}: {e}")
    finally:
        db.close()

@app.post("/upload", response_model=schemas.DocumentResponse)
async def upload_document(
    company_name: str = Form(...),
    document_type: str = Form(...),
    year: int = Form(...),
    quarter: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(database.get_db)
):
    # Validate PDF extension
    if not file.filename.endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF documents are supported."
        )
    
    # Normalize inputs
    norm_company_name = company_name.strip()
    norm_quarter = quarter.strip() if quarter and quarter.strip() else None
    
    # Check if document already exists
    existing = db.query(models.Document).filter(
        models.Document.company_name == norm_company_name,
        models.Document.document_type == document_type,
        models.Document.year == year,
        models.Document.quarter == norm_quarter,
        models.Document.file_name == file.filename
    ).first()
    
    if existing:
        # Re-upload/update case: delete old chunks and metrics, reset status
        vector_service.delete_document_chunks(existing.id)
        db.query(models.FinancialMetric).filter(models.FinancialMetric.document_id == existing.id).delete()
        
        existing.status = "pending"
        existing.error_message = None
        db.commit()
        db.refresh(existing)
        db_doc = existing
    else:
        db_doc = models.Document(
            company_name=norm_company_name,
            document_type=document_type,
            year=year,
            quarter=norm_quarter,
            file_name=file.filename,
            status="pending"
        )
        db.add(db_doc)
        db.commit()
        db.refresh(db_doc)
    
    # Save the file
    file_path = os.path.join(settings.UPLOAD_DIR, file.filename)
    with open(file_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
        
    return db_doc

@app.post("/ingest", response_model=schemas.IngestResponse)
def ingest_document(
    request: schemas.IngestRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(database.get_db)
):
    doc = db.query(models.Document).filter(models.Document.id == request.document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
        
    if doc.status == "processing":
        return schemas.IngestResponse(
            document_id=doc.id,
            status=doc.status,
            message="Document is already processing."
        )
        
    # Mark as processing and enqueue background task
    doc.status = "processing"
    doc.error_message = None
    db.commit()
    
    background_tasks.add_task(run_ingestion_in_background, doc.id)
    
    return schemas.IngestResponse(
        document_id=doc.id,
        status="processing",
        message="Ingestion started in the background."
    )

@app.post("/chat", response_model=schemas.ChatResponse)
def chat(request: schemas.ChatRequest, db: Session = Depends(database.get_db)):
    filters = request.filters
    
    # Step 1: Query rewriting to optimize vector lookup
    search_query = llm_service.rewrite_query(request.question, model_override=request.model_override)
    
    company_name = filters.company_name if filters and filters.company_name else None
    document_type = filters.document_type if filters and filters.document_type else None
    year = filters.year if filters and filters.year else None
    quarter = filters.quarter if filters and filters.quarter else None
    
    # Step 2: Vector search in ChromaDB
    chunks = vector_service.search(
        query=search_query,
        limit=15,
        company_name=company_name,
        document_type=document_type,
        year=year,
        quarter=quarter
    )
    
    # Step 3: LLM-based reranking
    top_chunks = llm_service.rerank_chunks(
        query=request.question,
        chunks=chunks,
        limit=6,
        model_override=request.model_override
    )
    
    # Step 4: RAG generation
    answer, citations = llm_service.generate_rag_answer(
        query=request.question,
        chunks=top_chunks,
        model_override=request.model_override
    )
    
    return schemas.ChatResponse(
        answer=answer,
        citations=citations
    )

@app.post("/compare", response_model=schemas.CompareResponse)
def compare(request: schemas.CompareRequest, db: Session = Depends(database.get_db)):
    # 1. Fetch metrics from SQLite if available
    comp_a_metric_q = db.query(models.FinancialMetric).filter(
        models.FinancialMetric.company_name.ilike(request.company_a)
    )
    comp_b_metric_q = db.query(models.FinancialMetric).filter(
        models.FinancialMetric.company_name.ilike(request.company_b)
    )
    
    if request.year:
        comp_a_metric_q = comp_a_metric_q.filter(models.FinancialMetric.year == request.year)
        comp_b_metric_q = comp_b_metric_q.filter(models.FinancialMetric.year == request.year)
        
    comp_a_metric_record = comp_a_metric_q.order_by(models.FinancialMetric.year.desc()).first()
    comp_b_metric_record = comp_b_metric_q.order_by(models.FinancialMetric.year.desc()).first()
    
    # 2. Query vectors separately for both companies
    query_map = {
        "general": "financial summary, general operations, strategy, business overview",
        "metrics": "revenue, sales growth, net income, operating income, cash flow, EPS",
        "risks": "business risks, operational risks, regulatory compliance, risk factors",
        "ai": "artificial intelligence, AI investment, machine learning, technology innovation"
    }
    search_q = query_map.get(request.comparison_type, request.comparison_type)
    
    chunks_a = vector_service.search(
        query=search_q,
        limit=8,
        company_name=request.company_a,
        year=request.year
    )
    chunks_b = vector_service.search(
        query=search_q,
        limit=8,
        company_name=request.company_b,
        year=request.year
    )
    
    # 3. LLM comparison report
    comparison_text = llm_service.generate_comparison(
        company_a=request.company_a,
        company_b=request.company_b,
        year=request.year,
        comparison_type=request.comparison_type,
        company_a_chunks=chunks_a,
        company_b_chunks=chunks_b
    )
    
    # 4. Build response JSON
    metric_a = None
    metric_b = None
    if comp_a_metric_record:
        try:
            metric_a = json.loads(comp_a_metric_record.raw_json)
        except:
            metric_a = {
                "revenue": comp_a_metric_record.revenue,
                "net_income": comp_a_metric_record.net_income,
                "operating_income": comp_a_metric_record.operating_income,
                "eps": comp_a_metric_record.eps,
                "operating_cash_flow": comp_a_metric_record.operating_cash_flow
            }
    if comp_b_metric_record:
        try:
            metric_b = json.loads(comp_b_metric_record.raw_json)
        except:
            metric_b = {
                "revenue": comp_b_metric_record.revenue,
                "net_income": comp_b_metric_record.net_income,
                "operating_income": comp_b_metric_record.operating_income,
                "eps": comp_b_metric_record.eps,
                "operating_cash_flow": comp_b_metric_record.operating_cash_flow
            }
            
    return schemas.CompareResponse(
        comparison_text=comparison_text,
        company_a_metrics=metric_a,
        company_b_metrics=metric_b
    )

@app.get("/metrics", response_model=List[schemas.MetricsResponse])
def get_metrics(company_name: Optional[str] = None, year: Optional[int] = None, db: Session = Depends(database.get_db)):
    query = db.query(models.FinancialMetric)
    if company_name:
        query = query.filter(models.FinancialMetric.company_name.ilike(company_name))
    if year:
        query = query.filter(models.FinancialMetric.year == year)
        
    records = query.order_by(models.FinancialMetric.year.desc()).all()
    
    results = []
    for r in records:
        results.append(schemas.MetricsResponse(
            company_name=r.company_name,
            year=r.year,
            quarter=r.quarter,
            revenue=r.revenue,
            net_income=r.net_income,
            operating_income=r.operating_income,
            eps=r.eps,
            operating_cash_flow=r.operating_cash_flow,
            citations=[]
        ))
    return results

@app.get("/documents", response_model=List[schemas.DocumentResponse])
def get_documents(db: Session = Depends(database.get_db)):
    return db.query(models.Document).order_by(models.Document.created_at.desc()).all()

@app.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: int, db: Session = Depends(database.get_db)):
    doc = db.query(models.Document).filter(models.Document.id == document_id).first()
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found."
        )
        
    # Delete local file
    file_path = os.path.join(settings.UPLOAD_DIR, doc.file_name)
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception as e:
            print(f"Error removing file {file_path}: {e}")
            
    # Delete chunks from ChromaDB
    try:
        vector_service.delete_document_chunks(doc.id)
    except Exception as e:
        print(f"Error deleting chunks from vector database: {e}")
        
    # Delete from SQLite (cascade deletes metrics)
    db.delete(doc)
    db.commit()
    return
