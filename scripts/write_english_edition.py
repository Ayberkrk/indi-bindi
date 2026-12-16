"""Writes the English edition of GTFA from the Turkish workbook and tables.

    .venv/bin/python scripts/write_english_edition.py

Run after write_workbook.py, then export_csv.py. Sheet names and their descriptions come from the Sayfalar sheet, column names and
definitions from Sözlük. Cell values are translated with the website's dictionaries (scripts/site_ceviri.mjs) and
input/v3_0_en_terms.json. Free-text note columns are left in Turkish and their names end in _tr.
"""
import csv
import json
import re
import subprocess
import tempfile
from pathlib import Path

import openpyxl

import build_gtfa as gtfa
import write_workbook

ROOT, DATA = gtfa.ROOT, gtfa.ROOT / "data"
TARGETS = [gtfa.REPO / "veri" / "Global_Transit_Fare_Atlas_GTFA_EN.xlsx"]
if gtfa.REPO != ROOT:
    TARGETS.append(ROOT / "Global Transit Fare Atlas (GTFA) EN.xlsx")
TERMS = gtfa.INPUT / "v3_0_en_terms.json"
NOTES = {  # (sheet, column) whose cells are free-text notes; kept in Turkish
    ("Mesafe", "Hesap izi"), ("Yolcu Hakları", "Hak kuralı"), ("Ödeme ve Kart", "Not"), ("Özel Hizmetler", "Koşul"),
    ("Tarihçe Olayları", "Not"), ("Tarife Paneli", "Eksik nedeni"), ("Kurallar", "Koşul"), ("Coğrafya Uyum", "Not"),
    ("Altyapı", "Not"), ("Ekonomi", "Not"), ("Makro Seriler", "Not"), ("Doğrulama", "Karar"), ("Doğrulama", "Not"),
    ("Yöntem", "Açıklama"), ("Atıf", "Not"), ("Açık Dağıtım", "Kapsam Etkisi ve Not"),
    ("Modlar", "Not"), ("Ek kanıt", "Not"), ("Açık Kontroller", "Not"),
}
OWN = ("Sözlük", "Sayfalar")


def texts(wb):
    out = set()
    for ws in wb:
        if ws.title in OWN:
            continue
        for row in ws.iter_rows(min_row=2, values_only=True):
            out.update(v for v in row if isinstance(v, str) and not v.startswith("="))
    for path in DATA.glob("*.csv"):
        with open(path, encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                out.update(v for v in row.values() if v)
    return out


def dictionary(strings):
    """Website translations first, then the terms written for the dataset."""
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "in.json", Path(tmp) / "out.json"
        src.write_text(json.dumps(sorted(strings), ensure_ascii=False), encoding="utf-8")
        subprocess.run(["node", str(ROOT / "scripts" / "site_ceviri.mjs"), str(src), str(dst)], check=True)
        site = json.loads(dst.read_text(encoding="utf-8"))
    return {**gtfa.read_json(TERMS), **site}


def english_part(text):
    return text.split(" / ", 1)[1] if isinstance(text, str) and " / " in text else text


def names_en(text, sheets, en):
    """English definitions still name Turkish sheets, the Kaynak column and quoted Turkish codes."""
    if not isinstance(text, str):
        return text
    for tr, name in sheets.items():
        text = re.sub(rf"(?<!\w){re.escape(tr)} sheet", f"{name} sheet", text)
    text = text.replace("Kaynak column", "source_id column").replace("Kaynak code", "source_id code")
    return re.sub(r"'([^']+)'", lambda m: f"'{en.get(m[1], m[1])}'", text)


def write_workbook_en(en):
    wb = openpyxl.load_workbook(write_workbook.TARGETS[0])
    sheets = {r[0]: r[1] for r in wb["Sayfalar"].iter_rows(min_row=2, values_only=True) if r[0]}
    fields = {(r[0], r[1]): r[2] for r in wb["Sözlük"].iter_rows(min_row=2, values_only=True) if r[0]}
    field_name = lambda sheet, label: fields.get((sheet, label), label) + ("_tr" if (sheet, label) in NOTES else "")

    for ws in wb:
        if ws.title in OWN:
            continue
        labels = [c.value for c in ws[1]]
        for c in ws[1]:
            c.value = field_name(ws.title, c.value)
        for row in ws.iter_rows(min_row=2):
            for c in row:
                v = c.value
                if isinstance(v, str) and not v.startswith("=") and (ws.title, labels[c.column - 1]) not in NOTES:
                    c.value = en.get(v, v)

    words = wb["Sözlük"]  # Sheet, Column, Field, Type, Açıklama, Definition (EN), Codes -> Sheet, Field, Type, Definition, Codes
    for r in words.iter_rows(min_row=2):
        if r[0].value:
            sheet, label = r[0].value, r[1].value
            r[0].value, r[2].value, r[3].value = sheets[sheet], field_name(sheet, label), english_part(r[3].value)
            r[5].value = names_en(r[5].value, sheets, en)
            r[6].value = en.get(r[6].value, r[6].value)
    words.delete_cols(5)
    words.delete_cols(2)
    for c, name in zip(words[1], ("Sheet", "Field", "Type / unit", "Definition", "Coded values")):
        c.value = name

    pages = wb["Sayfalar"]  # Sayfa, Sheet (EN), Satır, Sütun, Açıklama, Description (EN) -> Sheet, Rows, Columns, Description
    pages.delete_cols(5)
    pages.delete_cols(1)
    for c, name in zip(pages[1], ("Sheet", "Rows", "Columns", "Description")):
        c.value = name

    for ws in wb:
        for rng in (ws.auto_filter.ref,):
            if rng and ws.title in OWN:
                ws.auto_filter.ref = f"A1:{openpyxl.utils.get_column_letter(ws.max_column)}{ws.max_row}"
    for old, new in sheets.items():
        wb[old].title = new
    city_list = wb.defined_names["CityList"]
    city_list.attr_text = city_list.attr_text.replace("'Şehirler'", "Cities")
    wb.active = 0
    wb.properties.title = "Global Transit Fare Atlas (GTFA), English edition"
    wb.save(TARGETS[0])
    for target in TARGETS[1:]:  # same bytes, as for the Turkish workbook
        target.write_bytes(TARGETS[0].read_bytes())
    return wb


def main():
    wb = openpyxl.load_workbook(write_workbook.TARGETS[0])
    en = dictionary(texts(wb))
    out = write_workbook_en(en)
    print(len(en), "translations;", len(out.sheetnames), "sheets:", ", ".join(out.sheetnames[:5]), "...")


if __name__ == "__main__":
    main()
