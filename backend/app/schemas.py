from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class DocumentBase(BaseModel):
    company_name: str
    document_type: str
    year: int
    quarter: Optional[str] = None

class DocumentCreate(DocumentBase):
    file_name: str

class DocumentResponse(DocumentBase):
    id: int
    file_name: str
    status: str
    error_message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class IngestRequest(BaseModel):
    document_id: int

class IngestResponse(BaseModel):
    document_id: int
    status: str
    message: str

class FilterParams(BaseModel):
    company_name: Optional[str] = None
    document_type: Optional[str] = None
    year: Optional[int] = None
    quarter: Optional[str] = None

class ChatRequest(BaseModel):
    question: str
    filters: Optional[FilterParams] = None
    model_override: Optional[str] = None

class Citation(BaseModel):
    document_id: int
    file_name: str
    company_name: str
    document_type: str
    year: int
    quarter: Optional[str] = None
    page_number: int
    text: str

class ChatResponse(BaseModel):
    answer: str
    citations: List[Citation]

class CompareRequest(BaseModel):
    company_a: str
    company_b: str
    year: Optional[int] = None
    comparison_type: str = "general"  # "general", "metrics", "risks", "ai"

class CompareResponse(BaseModel):
    comparison_text: str
    company_a_metrics: Optional[Dict[str, Any]] = None
    company_b_metrics: Optional[Dict[str, Any]] = None

class MetricsResponse(BaseModel):
    company_name: str
    year: int
    quarter: Optional[str] = None
    revenue: Optional[float] = None
    net_income: Optional[float] = None
    operating_income: Optional[float] = None
    eps: Optional[float] = None
    operating_cash_flow: Optional[float] = None
    citations: Optional[List[Citation]] = None
