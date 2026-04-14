"""
backend/ingestion/pdf_loader.py

PDF ingestion with two-stage extraction:
  1. PyMuPDF (fitz) for text-based PDFs — fast, preserves layout
  2. pdfplumber for tables and structured content
  3. Tesseract OCR fallback for scanned/image-only PDFs

Page-level text quality detection determines which path is used per page.
"""

import uuid
import logging
import re
from pathlib import Path
from typing import List, Optional, Dict, Any

from backend.schemas.document import Document
from .document_loader import DocumentLoader

logger = logging.getLogger(__name__)

# Minimum character count to consider a page "text-based" (not scanned)
MIN_TEXT_THRESHOLD = 50


class PDFLoader(DocumentLoader):
    """
    Loads PDF files (text-based or scanned) into Document objects.

    Args:
        source_path: Path to the PDF file.
        doc_type: One of "law", "real_case", "scenario" (default: "law").
        metadata_overrides: Optional dict to override/extend auto-detected metadata.
        chunk_by_page: If True, each page becomes one Document. 
                       If False, pages are merged into paragraph-level chunks.
        ocr_language: Tesseract language string (default: "eng").
    """

    def __init__(
        self,
        source_path: Path,
        doc_type: str = "law",
        metadata_overrides: Optional[Dict[str, Any]] = None,
        chunk_by_page: bool = True,
        ocr_language: str = "eng",
    ):
        super().__init__(source_path)
        self.doc_type = doc_type
        self.metadata_overrides = metadata_overrides or {}
        self.chunk_by_page = chunk_by_page
        self.ocr_language = ocr_language

    def load(self) -> List[Document]:
        logger.info(f"Loading PDF: {self.source_path.name}")
        try:
            import fitz  # PyMuPDF
        except ImportError:
            raise ImportError("PyMuPDF not installed. Run: pip install pymupdf")

        documents: List[Document] = []
        pdf = fitz.open(str(self.source_path))

        for page_num in range(len(pdf)):
            page = pdf[page_num]
            text = page.get_text("text").strip()

            if len(text) >= MIN_TEXT_THRESHOLD:
                # Good text extraction via PyMuPDF
                page_text = self._clean_text(text)
                extraction_method = "pymupdf"
            else:
                # Try pdfplumber for tables/structured content
                page_text = self._extract_with_pdfplumber(page_num)
                extraction_method = "pdfplumber"

                if not page_text or len(page_text) < MIN_TEXT_THRESHOLD:
                    # Final fallback: OCR
                    page_text = self._ocr_page(page)
                    extraction_method = "tesseract_ocr"

            if not page_text:
                logger.warning(f"Page {page_num + 1} yielded no text — skipping.")
                continue

            metadata = self._build_metadata(
                doc_type=self.doc_type,
                is_real_case=(self.doc_type == "real_case"),
                section=self._infer_section(page_text),
                keywords=self._extract_keywords(page_text),
                intent="",
                severity="medium",
                extra={
                    "page_number": page_num + 1,
                    "extraction_method": extraction_method,
                    "source_dataset": self.source_path.stem,
                    **self.metadata_overrides,
                },
            )

            doc = Document(
                page_content=page_text,
                metadata=metadata,
                doc_id=f"pdf_{self.source_path.stem}_p{page_num + 1}_{uuid.uuid4().hex[:8]}",
            )
            documents.append(doc)

        pdf.close()
        logger.info(
            f"Extracted {len(documents)} pages from {self.source_path.name}"
        )
        return documents

    # ─── Extraction Helpers ───────────────────────────────────────────────────

    def _extract_with_pdfplumber(self, page_num: int) -> str:
        """Use pdfplumber to extract text + tables from a page."""
        try:
            import pdfplumber
        except ImportError:
            logger.debug("pdfplumber not installed; skipping.")
            return ""

        try:
            with pdfplumber.open(str(self.source_path)) as pdf:
                if page_num >= len(pdf.pages):
                    return ""
                page = pdf.pages[page_num]
                text = page.extract_text() or ""

                # Also extract any tables
                tables = page.extract_tables()
                for table in tables:
                    for row in table:
                        row_text = " | ".join(
                            str(cell) for cell in row if cell
                        )
                        if row_text.strip():
                            text += f"\n{row_text}"
                return self._clean_text(text)
        except Exception as e:
            logger.warning(f"pdfplumber failed on page {page_num}: {e}")
            return ""

    def _ocr_page(self, page) -> str:
        """
        Render page as image and run Tesseract OCR.
        Requires: pytesseract, Pillow, and Tesseract binary installed.
        """
        try:
            import pytesseract
            from PIL import Image
            import io
        except ImportError:
            raise ImportError(
                "OCR dependencies missing. Run: pip install pytesseract Pillow"
            )

        try:
            # Render at 300 DPI for good OCR quality
            mat = page.get_pixmap(dpi=300)
            img_bytes = mat.tobytes("png")
            img = Image.open(io.BytesIO(img_bytes))
            text = pytesseract.image_to_string(img, lang=self.ocr_language)
            return self._clean_text(text)
        except Exception as e:
            logger.error(f"OCR failed: {e}")
            return ""

    # ─── Text Post-processing ─────────────────────────────────────────────────

    @staticmethod
    def _clean_text(text: str) -> str:
        """Normalise whitespace and remove junk characters."""
        text = re.sub(r"\s+", " ", text)
        text = re.sub(r"[^\x00-\x7F]+", " ", text)  # strip non-ASCII
        return text.strip()

    @staticmethod
    def _infer_section(text: str) -> str:
        """Best-effort: extract a section number from the first 200 chars."""
        snippet = text[:200]
        match = re.search(r"[Ss]ection\s+(\d+[A-Z]?)", snippet)
        return match.group(1) if match else ""

    @staticmethod
    def _extract_keywords(text: str, max_kw: int = 8) -> List[str]:
        """
        Very lightweight keyword extraction — just pulls capitalised phrases.
        Replace with KeyBERT or RAKE in production for better quality.
        """
        words = re.findall(r"\b[A-Z][a-z]{3,}\b", text)
        seen: Dict[str, int] = {}
        for w in words:
            seen[w] = seen.get(w, 0) + 1
        top = sorted(seen, key=seen.get, reverse=True)[:max_kw]
        return top
