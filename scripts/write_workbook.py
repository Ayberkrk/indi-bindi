"""Writes the published GTFA workbook from the tables of build_gtfa.

The v2.2 workbook is the template. A cell is rewritten only when its value changed between the
v2.2 tables and the new ones, so the Turkish notes, formulas and formats of existing rows stay.

    .venv/bin/python scripts/write_workbook.py
"""

from copy import copy
from urllib.parse import urlparse
import re

import openpyxl
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.hyperlink import Hyperlink

import build_gtfa as gtfa

TEMPLATE = gtfa.INPUT / "gtfa_v2_2_template.xlsx"
TARGETS = [gtfa.REPO / "veri" / "Global_Transit_Fare_Atlas_GTFA.xlsx"]
if gtfa.REPO != gtfa.ROOT:
    TARGETS.append(gtfa.ROOT / "Global Transit Fare Atlas (GTFA).xlsx")

SHEETS = {
    "Şehirler": "cities", "Karşılaştırma": "cities", "Mesafe": "distance", "Modlar": "transit_modes", "Yolcu Hakları": "rider_profiles",
    "Ödeme ve Kart": "payment_channels", "Özel Hizmetler": "special_services", "Geçmiş": "history", "Tarihçe Olayları": "history_events",
    "Tarife Paneli": "tariff_panel_2015_2026", "Binişler": "fares", "Kurallar": "rules", "Nüfus": "demographics",
    "Coğrafya Uyum": "geography_harmonized", "Altyapı": "transit_infrastructure", "Ekonomi": "macro", "Ödenebilirlik": "affordability",
    "Makro Seriler": "macro_economic_series", "Doğrulama": "verification_log", "Kanıt": "source_index",
}
STATE = {"dated": "Tarihli kurum", "date_secondary": "Tarih haberden", "secondary": "İkincil", "undated": "Tarih eksik", "period": "Dönemsel"}
MISSING = {gtfa.NO_ARCHIVE: "2026 öncesi resmî tarife arşivi bulunamadı"}
NO_LINK = "kalıcı bağlantı yok"


def domain(url):
    if not url.startswith("http"):
        return NO_LINK
    return re.sub(r"^www\.", "", urlparse(url).netloc)


def cell_value(field, value, numeric):
    value = gtfa.text(value)
    if value == "" or (field in ("integrated_fare", "transfer_right") and value == "unknown"):
        return None
    if field == "review_state":
        return STATE[value]
    if field == "missing_reason":
        return MISSING.get(value, value)
    if numeric:
        try:
            n = float(value)
            return int(n) if n.is_integer() else n
        except ValueError:
            return value
    return value


def numeric_columns(ws):
    """Column type is taken from the template rows, not guessed from the field name."""
    result = set()
    for column in ws.iter_cols(min_row=2):
        values = [c.value for c in column if c.value is not None]
        if values and all(isinstance(v, (int, float)) or (isinstance(v, str) and v.startswith("=")) for v in values):
            result.add(column[0].column)
    return result


def formula(text, row, source_row):
    return re.sub(rf"(?<![A-Z])([A-Z]){source_row}(?!\d)", rf"\g<1>{row}", text)


def set_link(cell, value, expired=False):
    value = gtfa.text(value)
    cell.hyperlink = None
    if not value:
        cell.value = NO_LINK if expired else None
        return
    cell.value = domain(value)
    if cell.value != NO_LINK:
        cell.hyperlink = Hyperlink(ref=cell.coordinate, target=value)


def fill(ws, fields, rows, old_rows):
    """Rewrites one sheet. Every row carries the index it had in v2.2, or None when it is new."""
    numeric = numeric_columns(ws)
    last = len(old_rows) + 1
    assert ws.max_row == last, (ws.title, ws.max_row, last)
    styles = [copy(c._style) for c in ws[last]]
    height = ws.row_dimensions[last].height
    old_cells = [[(c.value, c.hyperlink.target if c.hyperlink else None) for c in r] for r in ws.iter_rows(min_row=2)]
    link_style = {}
    for row in ws.iter_rows(min_row=2):
        for field, c in zip(fields, row):
            if c.hyperlink and field not in link_style:
                link_style[field] = copy(c._style)
    formulas = {c.column: c.value for c in ws[2] if isinstance(c.value, str) and c.value.startswith("=")}
    moved = any(row.get("_i") not in (None, i) for i, row in enumerate(rows))
    changed = 0
    for i, row in enumerate(rows):
        r, before = i + 2, row.get("_i")
        if before is None:
            ws.row_dimensions[r].height = height
        for j, field in enumerate(fields):
            c = ws.cell(r, j + 1)
            url = field.endswith("_url") or field.startswith("source_url_")
            if before is None:
                c._style = copy(styles[j])
            elif gtfa.text(row.get(field)) == old_rows[before][field]:
                if moved:
                    value, target = old_cells[before][j]
                    c.value = formula(value, r, before + 2) if c.column in formulas and value else value
                    c.hyperlink = Hyperlink(ref=c.coordinate, target=target) if target else None
                continue
            else:
                changed += 1
            if c.column in formulas:
                c.value = formula(formulas[c.column], r, 2) if gtfa.text(row.get(field)) else None
            elif url:
                set_link(c, row.get(field), before is not None and bool(gtfa.REDIRECT.match(old_rows[before][field])))
                if c.hyperlink and field in link_style:
                    c._style = copy(link_style[field])
            else:
                c.value = cell_value(field, row.get(field), c.column in numeric)
    ws.auto_filter.ref = f"A1:{get_column_letter(len(fields))}{len(rows) + 1}"
    return changed


def add_sheets(wb, tables, schema):
    """Sheets of v3.1. They follow the template sheets and take their look from the tariff panel."""
    words, pages, model = wb["Sözlük"], wb["Sayfalar"], wb["Tarife Paneli"]
    known = {r[2]: r[3:] for r in words.iter_rows(min_row=2, values_only=True)}
    known.update({k: (kind, tr, en, codes) for k, (kind, tr, en, codes) in schema["fields"].items()})
    link = next(c for row in model.iter_rows(min_row=2) for c in row if c.hyperlink)

    def append(ws, values):
        last = [copy(c._style) for c in ws[ws.max_row]]
        ws.append(values)
        for c, style in zip(ws[ws.max_row], last):
            c._style = style
        ws.auto_filter.ref = f"A1:{get_column_letter(ws.max_column)}{ws.max_row}"

    for spec in schema["sheets"]:
        ws, rows = wb.create_sheet(spec["sheet"]), tables[spec["table"]]
        for j, (label, field) in enumerate(spec["columns"], 1):
            head = ws.cell(1, j, label)
            head._style = copy(model["A1"]._style)
            for i, row in enumerate(rows, 2):
                c = ws.cell(i, j)
                c._style = copy(model["A2"]._style)
                if field.endswith("_url"):
                    set_link(c, row[field])
                    if c.hyperlink:
                        c._style = copy(link._style)
                else:
                    c.value = row[field] if row[field] != "" else None
            width = max([len(label)] + [len(str(ws.cell(i, j).value or "")) for i in range(2, min(len(rows), 300) + 2)])
            ws.column_dimensions[get_column_letter(j)].width = min(width, 42) + 2
            append(words, [spec["sheet"], label, field, *known[field]])
        ws.freeze_panes = "C2"
        ws.auto_filter.ref = f"A1:{get_column_letter(len(spec['columns']))}{len(rows) + 1}"
        ws.sheet_view.showGridLines = model.sheet_view.showGridLines
        append(pages, [spec["sheet"], spec["sheet_en"], len(rows), len(spec["columns"]), spec["desc"], spec["desc_en"]])


def write():
    _, tables, info = gtfa.build()
    wb = openpyxl.load_workbook(TEMPLATE)
    columns = {}
    for sheet, _, field in wb["Sözlük"].iter_rows(min_row=2, max_col=3, values_only=True):
        columns.setdefault(sheet, []).append(field)
    for sheet, table in SHEETS.items():
        _, old = gtfa.read_table("cities_161" if table == "cities" else table)
        changed = fill(wb[sheet], columns[sheet], tables[table], old)
        print(f"{sheet}: {len(old)} > {len(tables[table])} rows, {changed} existing cells updated")
    wb.defined_names["CityList"].attr_text = f"'Şehirler'!$B$2:$B${len(tables['cities']) + 1}"
    add_sheets(wb, tables, info["schema"])
    release_texts(wb, tables, info)
    wb.save(TARGETS[0])
    for target in TARGETS[1:]:  # a second save would stamp a new time, so the copies are kept byte-identical
        target.write_bytes(TARGETS[0].read_bytes())


def release_texts(wb, tables, info):
    for row in wb["Sözlük"].iter_rows(min_row=2):
        row[6].value = info["schema"]["codes"].get(row[2].value, row[6].value)
    for row in wb["Sayfalar"].iter_rows(min_row=2):
        ws = wb[row[0].value]
        row[2].value = ws.max_row - 1
        for c in (row[4], row[5]):
            c.value = c.value.replace("161", str(len(tables["cities"])))
    for row in wb["Yöntem"].iter_rows(min_row=2):
        note = info["notes"].get(row[1].value, (None, None))[1]
        if note:
            row[2].value = note
    for topic, note in info["added_notes"]:
        ws = wb["Yöntem"]
        styles = [copy(c._style) for c in ws[ws.max_row]]
        ws.append([ws.max_row, topic, note])
        for c, style in zip(ws[ws.max_row], styles):
            c._style = style
    wb["Yöntem"].auto_filter.ref = f"A1:C{wb['Yöntem'].max_row}"
    for ws in (wb["Atıf"], wb["Açık Dağıtım"]):
        for row in ws.iter_rows(min_row=2):
            for c in row:
                if isinstance(c.value, str):
                    for old, new in info["replacements"]:
                        c.value = c.value.replace(old, new)
    wb.properties.description = wb.properties.description.replace("v2.2", f"v{gtfa.VERSION}").replace(
        "161 cities", f"{len(tables['cities'])} cities").replace("80 world", f"{len(tables['cities']) - 81} world")


if __name__ == "__main__":
    write()
