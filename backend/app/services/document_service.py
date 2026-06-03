import os
import fitz  # PyMuPDF
import re
from typing import List, Dict, Any

class DocumentService:
    @staticmethod
    def extract_text_from_pdf(pdf_path: str) -> List[Dict[str, Any]]:
        """
        Extracts text page by page from a PDF file.
        Returns a list of dicts: [{"page_number": 1, "text": "..."}]
        """
        if not os.path.exists(pdf_path):
            raise FileNotFoundError(f"PDF file not found at {pdf_path}")

        pages_data = []
        doc = fitz.open(pdf_path)
        for page_idx, page in enumerate(doc):
            text = page.get_text("text")
            # Basic cleaning: replace multiple whitespaces and newlines
            text = re.sub(r'\s+', ' ', text).strip()
            pages_data.append({
                "page_number": page_idx + 1,
                "text": text
            })
        doc.close()
        return pages_data

    @staticmethod
    def chunk_document(pages_data: List[Dict[str, Any]], chunk_size: int = 1500, chunk_overlap: int = 300) -> List[Dict[str, Any]]:
        """
        Chunks the page-wise text data.
        Returns a list of chunk dicts: [{"text": "...", "page_number": 1}]
        """
        chunks = []
        for page in pages_data:
            text = page["text"]
            page_num = page["page_number"]
            
            if not text:
                continue

            # If the page text is shorter than chunk_size, keep it as one chunk
            if len(text) <= chunk_size:
                chunks.append({
                    "text": text,
                    "page_number": page_num
                })
                continue

            # Sliding window chunking within the page
            start = 0
            while start < len(text):
                end = start + chunk_size
                chunk_text = text[start:end]
                
                # Try to adjust chunk boundary to end of a sentence if possible
                if end < len(text):
                    # Look for sentence endings (., !, ?) in the last 150 characters of the chunk
                    boundary_search = chunk_text[-150:]
                    last_period = -1
                    for match in re.finditer(r'[.!?]\s', boundary_search):
                        last_period = match.start()
                    if last_period != -1:
                        # Adjust end to period boundary
                        end = start + (len(chunk_text) - 150) + last_period + 1
                        chunk_text = text[start:end]

                chunks.append({
                    "text": chunk_text.strip(),
                    "page_number": page_num
                })
                
                start = end - chunk_overlap
                # Prevent getting stuck in infinite loops if overlap doesn't advance start
                if start <= 0 or start >= len(text) - 100:
                    break
                    
        return chunks
