"""Export Group 6 facts from the canonical synthetic dataset without changing it."""

import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
if not __package__:
    sys.path.insert(0, str(ROOT))

from modules.group06_knowledge import knowledge_document
from shared.loader import load_environment


def main():
    path = ROOT / "data" / "knowledge_facts.json"
    document = knowledge_document(load_environment())
    path.write_text(json.dumps(document, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Exported {len(document['facts'])} explicit facts to {path.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
