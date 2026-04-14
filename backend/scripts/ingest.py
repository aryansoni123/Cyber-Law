"""
scripts/ingest.py

CLI script to run the full ingestion pipeline.

Usage:
    python scripts/ingest.py                        # ingest all JSON datasets
    python scripts/ingest.py --pdf path/to/law.pdf  # ingest a single PDF
    python scripts/ingest.py --pdf path/to/scan.pdf --type real_case
"""

import argparse
import sys
import logging
from pathlib import Path

# Root and Data paths — ensures script finds 'backend' and 'data' correctly
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
sys.path.insert(0, str(PROJECT_ROOT))

from backend.ingestion.ingest_pipeline import IngestPipeline
from backend.utils.logger import setup_logging

setup_logging()
logger = logging.getLogger(__name__)


def main():
    parser = argparse.ArgumentParser(
        description="CyberLaw RAG — Data Ingestion CLI"
    )
    parser.add_argument(
        "--pdf",
        type=Path,
        default=None,
        help="Path to a single PDF file to ingest.",
    )
    parser.add_argument(
        "--type",
        choices=["law", "real_case", "scenario"],
        default="law",
        help="Document type for PDF ingestion (default: law).",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        default=False,
        help="Run full ingestion of all JSON datasets.",
    )
    args = parser.parse_args()

    pipeline = IngestPipeline()

    if args.pdf:
        if not args.pdf.exists():
            logger.error(f"PDF not found: {args.pdf}")
            sys.exit(1)
        count = pipeline.ingest_pdf(args.pdf, doc_type=args.type)
        logger.info(f"PDF ingested: {args.pdf.name} → {count} documents.")
    else:
        # Default: run full ingestion
        summary = pipeline.run()
        print("\n── Ingestion Summary ──────────────────────")
        for k, v in summary.items():
            print(f"  {k:30s}: {v}")
        print("────────────────────────────────────────────\n")


if __name__ == "__main__":
    main()
