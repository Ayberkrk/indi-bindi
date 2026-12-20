"""Release check of the Global Transit Fare Atlas: tables, workbook, site data and maps.

Usage: python3 scripts/verify_gtfa.py (needs openpyxl)
Exits with an error list when a rule is broken.
"""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from urllib.parse import urlparse

import openpyxl

import build_gtfa as gtfa
import export_csv
import write_english_edition
import write_release_files
import write_workbook

SITE = gtfa.REPO / "site"
CITIES, TURKIYE = 482, 81
PER_CITY = {  # table: rows per city
    "affordability": 1, "demographics": 1, "geography_harmonized": 1, "scenarios": 1, "scenario_audit": 1,
    "transit_infrastructure": 1, "city_coverage": 1, "transit_modes": 4, "tariff_panel_2015_2026": 12, "city_metadata": 1,
}
errors = []


def rule(ok, message):
    if not ok:
        errors.append(message)


def number(v):
    return float(v) if v not in ("", None) else None


def slug(t):
    t = unicodedata.normalize("NFD", t.lower().replace("ı", "i"))
    return re.sub(r"[^a-z0-9]+", "-", t.encode("ascii", "ignore").decode()).strip("-")


def check_tables(T):
    cities = {c["city_id"]: c for c in T["cities"]}
    rule(len(T["cities"]) == CITIES == len(cities), f"{len(cities)} unique cities, expected {CITIES}")
    rule(sum(i[0] == "T" for i in cities) == TURKIYE, "81 provinces expected")
    names = Counter(slug(c["city"]) for c in T["cities"])
    rule(max(names.values()) == 1, f"city names share a page address: {[n for n, k in names.items() if k > 1]}")

    iso = {c["iso3"] for c in T["cities"]}
    for table in ("macro", "macro_economic_series"):
        rule({r["iso3"] for r in T[table]} == iso, f"{table}: economies differ from cities")
    for table, n in PER_CITY.items():
        count = Counter(r["city_id"] for r in T[table])
        rule(set(count) == set(cities) and set(count.values()) == {n}, f"{table}: {n} rows per city expected")
    for table, rows in T.items():
        if rows and "city_id" in rows[0]:
            unknown = {r["city_id"] for r in rows if r["city_id"] and r["city_id"] not in cities}
            rule(not unknown, f"{table}: unknown cities {sorted(unknown)}")

    new = [c for c in T["cities"] if c["city_id"][0] == "G" and int(c["city_id"][1:]) > 80]
    primary = defaultdict(list)
    for f in T["fares"]:
        if f["primary_product"] == "1" and f["rider"] == "Tam":
            primary[f["city_id"]].append(f)
    modes = defaultdict(list)
    for m in T["transit_modes"]:
        modes[m["city_id"]].append(m)
    for cid, c in cities.items():
        fare = number(c["fare_local"])
        rule(fare is not None and fare >= 0, f"{cid}: no fare")
        rule(len(primary[cid]) == 1 and number(primary[cid][0]["amount_local"]) == fare, f"{cid}: fares table differs")
        if c["other_fare_local"]:
            rule(c["other_group"] and number(c["other_fare_local"]) <= fare, f"{cid}: second fare {c['other_fare_local']} of {fare}")
        second = [f for f in T["fares"] if f["city_id"] == cid and f["primary_product"] == "1" and f["rider"] != "Tam"]
        rule(not c["other_fare_local"] or number(c["other_fare_local"]) in [number(f["amount_local"]) for f in second], f"{cid}: second fare missing in fares")
        reason = c["missing_other_fare_reason"]
        rule(reason == "documented" if c["other_fare_local"] else reason in gtfa.NO_SECOND_FARE, f"{cid}: second fare reason {reason}")
        rule((reason == "fare_free") == (fare == 0), f"{cid}: free city with reason {reason}")
        for k in ("valid_from", "valid_to_exclusive", "checked_on"):
            rule(not c[k] or re.fullmatch(r"\d{4}-\d\d-\d\d", c[k]), f"{cid}: {k} {c[k]}")
        rule(not c["valid_from"] or c["valid_from"] <= c["checked_on"], f"{cid}: starts after the check date")
        rule(not c["valid_to_exclusive"] or c["valid_to_exclusive"] > c["checked_on"] or c["period_warning"] == "1",
             f"{cid}: expired on {c['valid_to_exclusive']} without a period warning")

    last = {}
    for e in T["history_events"]:
        if e["effective_date"] <= cities[e["city_id"]]["checked_on"] and e["rider"] == "Tam":
            last[e["city_id"]] = max(last.get(e["city_id"], ("",)), (e["effective_date"], number(e["fare_local"])))
    for c in new:
        cid = c["city_id"]
        rule(cid not in last or last[cid][1] == number(c["fare_local"]), f"{cid}: history ends with {last.get(cid)}, fare is {c['fare_local']}")
        rule(any(m["status"] == "available" for m in modes[cid]), f"{cid}: no mode available")
    evidence = {r["city_id"] for r in T["verification_log"] if r["status"] == "verified"}
    missing = [c["city_id"] for c in new if c["city_id"] not in evidence]
    rule(not missing, f"no evidence record: {missing}")

    for name, rows in T.items():
        for r in rows:
            for k, v in r.items():
                if v and (k.endswith("_url") or k.startswith("source_url_")):
                    for link in re.split(r"\s+", v.strip()):
                        u = urlparse(link)
                        rule(u.scheme in ("http", "https") and "." in u.netloc, f"{name}.{k} {r.get('city_id', '')}: {link[:80]}")
                        rule("vertexaisearch" not in link, f"{name}.{k} {r.get('city_id', '')}: search redirect")
    check_coverage(T, cities)
    return cities


def check_coverage(T, cities):
    """The coverage tables must agree with the tables they summarise."""
    afford = {r["city_id"]: r for r in T["affordability"]}
    for r in T["city_coverage"]:
        a = afford[r["city_id"]]
        measure = gtfa.WAGE_MEASURE.get(a["min_wage_geo_scope"])
        rule(bool(number(a["effective_min_wage_local"])) == bool(measure), f"{r['city_id']}: minimum wage without a scope")
        rule(not measure or r["income_measure"] == measure, f"{r['city_id']}: income measure {r['income_measure']}")
        own = [p for p in T["tariff_panel_2015_2026"] if p["city_id"] == r["city_id"]]
        filled = sum(p["fare_local"] != "" for p in own)
        rule(filled == int(r["panel_years_observed"]) + int(r["panel_years_carried"]), f"{r['city_id']}: panel years differ")
        rule((r["balanced_panel"] == "1") == (filled == len(own)), f"{r['city_id']}: balanced flag")
        rule((r["is_fare_free"] == "1") == (number(cities[r["city_id"]]["fare_local"]) == 0), f"{r['city_id']}: free flag")
    for r in T["summary_statistics"]:
        members = TURKIYE if r["city_group"] == "turkiye" else CITIES - TURKIYE if r["city_group"] == "world" else CITIES
        used = sum(int(r[k]) for k in ("cities_used", "free_cities_excluded", "cities_without_data"))
        rule(used == members, f"summary {r['city_group']} {r['metric']}: {used} cities")
    logged = {r["city_id"] for r in T["verification_log"] if r["status"] == "checked_unresolved"}
    rule({r["city_id"] for r in T["open_checks"]} == logged, "open_checks: cities differ from the log")


def check_workbook(T):
    paths = write_workbook.TARGETS
    rule(len({p.read_bytes() for p in paths}) == 1, "the two workbook copies differ")
    wb = openpyxl.load_workbook(paths[0])
    columns = defaultdict(list)
    for sheet, _, field in wb["Sözlük"].iter_rows(min_row=2, max_col=3, values_only=True):
        columns[sheet].append(field)
    rule(len(wb.sheetnames) == write_release_files.SHEETS, f"{len(wb.sheetnames)} sheets")
    added = {s["sheet"]: s["table"] for s in gtfa.read_json(gtfa.INPUT / "v3_1_coverage_schema.json")["sheets"]}
    for sheet, table in {**write_workbook.SHEETS, **added}.items():
        ws, rows = wb[sheet], T[table]
        rule(ws.max_row - 1 == len(rows), f"{sheet}: {ws.max_row - 1} rows, table has {len(rows)}")
        rule(ws.auto_filter.ref is None or ws.auto_filter.ref.endswith(str(ws.max_row)), f"{sheet}: filter range {ws.auto_filter.ref}")
        key = next((i for i, f in enumerate(columns[sheet]) if f == "city_id"), None)
        fare = next((i for i, f in enumerate(columns[sheet]) if f in ("fare_local", "amount_local")), None)
        for cells, row in zip(ws.iter_rows(min_row=2), rows):
            for c in cells:
                if isinstance(c.value, str) and c.value.startswith("#"):
                    errors.append(f"{sheet}!{c.coordinate}: {c.value}")
                if isinstance(c.value, str) and c.value.startswith("="):
                    rule(all(int(n) == c.row for n in re.findall(r"[A-Z](\d+)", c.value)), f"{sheet}!{c.coordinate}: {c.value}")
            if key is not None:
                rule(cells[key].value == row["city_id"], f"{sheet} row {cells[0].row}: {cells[key].value} / {row['city_id']}")
            if fare is not None and isinstance(cells[fare].value, (int, float)):
                rule(abs(cells[fare].value - number(row[columns[sheet][fare]])) < 1e-9, f"{sheet} row {cells[0].row}: fare differs from the table")


def check_english(T):
    paths = write_english_edition.TARGETS
    rule(len({p.read_bytes() for p in paths}) == 1, "the two English workbook copies differ")
    tr, en = openpyxl.load_workbook(write_workbook.TARGETS[0], read_only=True), openpyxl.load_workbook(paths[0], read_only=True)
    rule(len(en.sheetnames) == len(tr.sheetnames), f"English edition: {len(en.sheetnames)} sheets")
    for a, b in zip(tr.worksheets, en.worksheets):
        if a.title not in write_english_edition.OWN:
            rule(a.max_row == b.max_row and a.max_column == b.max_column, f"English {b.title}: size differs from {a.title}")
    for edition in ("tr", "en"):
        files = sorted((export_csv.OUT / edition).glob("*.csv"))
        rule(len(files) == len(tr.sheetnames), f"csv/{edition}: {len(files)} files")
        for f, ws in zip(sorted(files, key=lambda p: [export_csv.slug(n) for n in en.sheetnames].index(p.stem)), tr.worksheets):
            with open(f, encoding="utf-8-sig", newline="") as h:
                n = sum(1 for _ in csv.reader(h))
            rule(n == ws.max_row, f"csv/{edition}/{f.name}: {n} rows, sheet has {ws.max_row}")


def check_site(cities):
    data = json.loads((SITE / "src" / "veri.json").read_text(encoding="utf-8"))
    shown = {s["id"]: s for s in data["sehirler"]}
    rule(set(shown) == set(cities), "site cities differ from the table")
    rule(data["guncel"] == max(c["checked_on"] for c in cities.values()), f"site date {data['guncel']}")
    for cid, s in shown.items():
        rule(s["u"] == number(cities[cid]["fare_local"]), f"site {cid}: fare {s['u']}")
        rule((SITE / "public" / "geo" / f"{s['iso']}.json").exists(), f"map missing: {s['iso']}")
        if cid[0] == "G":
            rule(bool(s.get("k")) and -180 <= s["k"][0] <= 180 and -90 <= s["k"][1] <= 90, f"site {cid}: coordinates {s.get('k')}")
    names = json.loads((SITE / "src" / "ceviri.json").read_text(encoding="utf-8"))
    rule({s["ulke"] for s in shown.values()} <= set(names["ulke"]), "country without an English name")


def main():
    T = {p.stem: gtfa.read_table(p.stem, gtfa.OUT)[1] for p in sorted(gtfa.OUT.glob("*.csv"))}
    cities = check_tables(T)
    check_workbook(T)
    check_english(T)
    check_site(cities)
    for e in errors:
        print("ERROR", e)
    print(len(cities), "cities,", len(T["macro"]), "economies,", sum(map(len, T.values())), "rows,", len(errors), "errors")
    sys.exit(bool(errors))


if __name__ == "__main__":
    main()
