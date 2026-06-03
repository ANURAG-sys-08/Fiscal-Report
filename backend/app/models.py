from sqlalchemy import Column, Integer, String, DateTime, Text, Float, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String, index=True, nullable=False)
    document_type = Column(String, index=True, nullable=False)  # '10-K', '10-Q', 'Transcript', 'Presentation'
    year = Column(Integer, index=True, nullable=False)
    quarter = Column(String, index=True, nullable=True)  # 'Q1', 'Q2', 'Q3', 'Q4'
    file_name = Column(String, nullable=False)
    status = Column(String, default="pending", nullable=False)  # 'pending', 'processing', 'completed', 'failed'
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    metrics = relationship("FinancialMetric", back_populates="document", cascade="all, delete-orphan")

class FinancialMetric(Base):
    __tablename__ = "financial_metrics"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    company_name = Column(String, index=True, nullable=False)
    year = Column(Integer, index=True, nullable=False)
    quarter = Column(String, index=True, nullable=True)
    
    revenue = Column(Float, nullable=True)  # In millions
    net_income = Column(Float, nullable=True)  # In millions
    operating_income = Column(Float, nullable=True)  # In millions
    eps = Column(Float, nullable=True)  # Exact
    operating_cash_flow = Column(Float, nullable=True)  # In millions
    raw_json = Column(Text, nullable=True)  # Caches citations or full structure

    document = relationship("Document", back_populates="metrics")

