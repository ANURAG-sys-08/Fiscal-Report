import os
import sys
import unittest
from fastapi.testclient import TestClient

# Ensure app is in python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.document_service import DocumentService
from app.database import Base, engine, SessionLocal
from app import models
from app.main import app

class TestFinancialCopilot(unittest.TestCase):
    def setUp(self):
        # Create tables
        Base.metadata.create_all(bind=engine)
        self.db = SessionLocal()
        self.client = TestClient(app)

    def tearDown(self):
        self.db.close()

    def test_chunking_logic(self):
        """
        Verify that chunking divides long text and retains metadata (page numbers).
        """
        dummy_pages = [
            {"page_number": 1, "text": "This is page one text. " * 100},
            {"page_number": 2, "text": "Short page text."}
        ]
        
        # Test basic chunk size limit
        chunks = DocumentService.chunk_document(dummy_pages, chunk_size=300, chunk_overlap=50)
        self.assertTrue(len(chunks) > 1)
        # Ensure page numbers are correct
        self.assertEqual(chunks[-1]["page_number"], 2)
        self.assertEqual(chunks[-1]["text"], "Short page text.")

    def test_database_models(self):
        """
        Verify that Documents and FinancialMetrics can be stored in SQLite.
        """
        # Create a document
        doc = models.Document(
            company_name="Apple",
            document_type="10-K",
            year=2024,
            quarter=None,
            file_name="apple_2024_10k.pdf",
            status="pending"
        )
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)
        
        self.assertIsNotNone(doc.id)
        
        # Create a metric cached for it
        metric = models.FinancialMetric(
            document_id=doc.id,
            company_name="Apple",
            year=2024,
            quarter=None,
            revenue=391035.0,
            net_income=93736.0,
            eps=6.16,
            operating_cash_flow=110000.0,
            raw_json="{}"
        )
        self.db.add(metric)
        self.db.commit()
        self.db.refresh(metric)
        
        self.assertEqual(metric.revenue, 391035.0)
        
        # Test cascade delete
        self.db.delete(doc)
        self.db.commit()
        
        # The metric should be deleted as well
        deleted_metric = self.db.query(models.FinancialMetric).filter(models.FinancialMetric.document_id == doc.id).first()
        self.assertIsNone(deleted_metric)

    def test_api_routes(self):
        """
        Test that FastAPI routers and endpoints respond to GET requests.
        """
        # Test GET /documents
        response = self.client.get("/documents")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), list)

        # Test GET /metrics
        response = self.client.get("/metrics")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), list)

if __name__ == "__main__":
    unittest.main()
