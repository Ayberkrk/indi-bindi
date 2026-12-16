"""Writes every sheet of both GTFA workbooks as CSV, one file per sheet, with formulas replaced by their values.

    python3 scripts/export_csv.py

Run after write_english_edition.py. Output: veri/csv/tr/ and veri/csv/en/, file names from the
English sheet names in both, so the two folders line up file by file. In the working project, which
keeps the repository in indi-bindi/, the source tables and the build files are also copied there.
"""
import csv
import re
import shutil
from decimal import ROUND_HALF_UP, Decimal

import openpyxl

import build_gtfa as gtfa
import write_english_edition
import write_workbook

OUT = gtfa.REPO / "veri" / "csv"
TABLES = gtfa.REPO / "data"
PUBLISHED = {  # build files copied to the repository; README.md files there are written by hand
    "scripts": ["build_gtfa.py", "write_workbook.py", "write_english_edition.py", "site_ceviri.mjs", "export_csv.py",
                "write_release_files.py", "verify_gtfa.py", "recompute_gtfa.py"],
    "input": ["v3_1_coverage_schema.json", "historical_ppp.csv"],
}
EDITIONS = {"tr": write_workbook.TARGETS[0], "en": write_english_edition.TARGETS[0]}
CELL = re.compile(r"\b([A-Z]{1,2})(\d+)\b")


def excel_round(x, digits):
    """ROUND as Excel does it: halves away from zero."""
    q = Decimal(1).scaleb(-int(digits))
    return float(Decimal(repr(x)).quantize(q, rounding=ROUND_HALF_UP))


def evaluate(formula, row):
    """The workbook only uses same-row arithmetic, ROUND and IFERROR(x, "")."""
    body = formula[1:]
    fallback = None
    if body.startswith("IFERROR(") and body.endswith(',"")'):
        body, fallback = body[len("IFERROR("):-len(',"")')], ""
    if re.search(r"[A-Z]{2,}\(", body.replace("ROUND(", "")):
        raise ValueError(f"unsupported formula: {formula}")
    value = lambda m: repr(float(row[openpyxl.utils.column_index_from_string(m.group(1)) - 1] or 0))
    try:
        result = eval(CELL.sub(value, body).replace("ROUND(", "excel_round("), {"excel_round": excel_round, "__builtins__": {}})
    except ZeroDivisionError:
        if fallback is None:
            raise
        return fallback
    return round(result, 10)


def plain(v):
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return "" if v is None else v


def slug(name):
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")


def copy_tables():
    TABLES.mkdir(exist_ok=True)
    for old in TABLES.glob("*.csv"):  # README.md in the same folder is written by hand
        old.unlink()
    tables = sorted(gtfa.OUT.glob("*.csv"))
    for path in tables:
        shutil.copy(path, TABLES)
    print("data", len(tables), "files in", TABLES.relative_to(gtfa.ROOT))


def copy_build_files():
    for folder, names in PUBLISHED.items():
        (gtfa.REPO / folder).mkdir(exist_ok=True)
        for name in names:
            shutil.copy(gtfa.ROOT / folder / name, gtfa.REPO / folder)
    print("build files:", sum(map(len, PUBLISHED.values())))


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    en_names = openpyxl.load_workbook(EDITIONS["en"], read_only=True).sheetnames
    for edition, path in EDITIONS.items():
        wb = openpyxl.load_workbook(path)
        folder = OUT / edition
        folder.mkdir(parents=True)
        for ws, name in zip(wb.worksheets, en_names):
            rows = [list(r) for r in ws.iter_rows(values_only=True)]
            for r in rows[1:]:
                r[:] = [evaluate(v, r) if isinstance(v, str) and v.startswith("=") else v for v in r]
            with open(folder / f"{slug(name)}.csv", "w", encoding="utf-8-sig", newline="") as f:
                csv.writer(f).writerows([[plain(v) for v in r] for r in rows])
        print(edition, len(wb.worksheets), "files in", folder.relative_to(gtfa.ROOT))
    if gtfa.REPO != gtfa.ROOT:
        copy_tables()
        copy_build_files()


if __name__ == "__main__":
    main()
