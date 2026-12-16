"""Recomputes the calculated columns from the published tables and compares them with the published values.

    python3 scripts/recompute_gtfa.py

Reads only data/*.csv and input/historical_ppp.csv, and writes nothing. The functions are the ones
build_gtfa.py uses. Fares, dates, sources and reason codes are observations, so they are taken as given.
"""
from collections import Counter, defaultdict
import sys

import build_gtfa as gtfa

# Recorded by hand, not calculated: the reason for a missing second fare, and the text and links of history.csv.
RECORDED = {("cities", "missing_other_fare_reason"), ("history", "comparison"), ("history", "earlier_url"), ("history", "later_url")}


def same(old, new):
    a, b = gtfa.text(old), gtfa.text(new)
    if a == b:
        return True
    try:
        return abs(float(a) - float(b)) < 1e-9
    except ValueError:
        return False


class Comparison:
    def __init__(self):
        self.cells = Counter()
        self.differences = []

    def row(self, table, key, old, new):
        for column, value in new.items():
            if (table, column) in RECORDED:
                continue
            self.cells[table] += 1
            if not same(old.get(column), value):
                self.differences.append(f"{table} {key} {column}: published {old.get(column)!r}, recomputed {value!r}")

    def rows(self, table, published, recomputed, *key):
        if len(published) != len(recomputed):
            self.differences.append(f"{table}: published {len(published)} rows, recomputed {len(recomputed)}")
        for old, new in zip(published, recomputed):
            self.row(table, " ".join(str(new[k]) for k in key), old, new)


def recompute():
    table = lambda name: gtfa.read_table(name, gtfa.OUT)[1]
    grouped = lambda name: group(table(name), "city_id")
    cities = table("cities")
    macro, series = ({r["iso3"]: r for r in table(name)} for name in ("macro", "macro_economic_series"))
    afford, pairs = ({r["city_id"]: r for r in table(name)} for name in ("affordability", "history"))
    events, panel = grouped("history_events"), grouped("tariff_panel_2015_2026")
    past_ppp = gtfa.historical_ppp()
    result = Comparison()
    unpaired = []

    for c in cities:
        cid, iso, a = c["city_id"], c["iso3"], afford[c["city_id"]]
        result.row("cities", cid, c, gtfa.derive_city(dict(c), macro[iso]))
        wage = None
        if a["min_wage_geo_scope"] not in ("", "national_statutory"):
            wage = (gtfa.num(a["effective_min_wage_local"]), a["min_wage_geo_scope"], a["min_wage_basis"], a["source_url_min_wage"],
                    gtfa.WORK_HOURS_PER_MONTH)
        result.row("affordability", cid, a, gtfa.derive_affordability(c, series[iso], wage, past_ppp.get(iso)))
        reason = next((p["missing_reason"] for p in panel[cid] if p["missing_reason"]), "")
        result.rows("tariff_panel_2015_2026", panel[cid], gtfa.derive_panel(c, events[cid], reason), "city_id", "year")
        pair = gtfa.derive_pair(c, events[cid])
        if pair and cid in pairs:
            result.row("history", cid, pairs[cid], pair)
        elif cid in pairs:
            unpaired.append(cid)
        elif pair:
            result.differences.append(f"history {cid}: missing from the published table")

    all_years = [p for rows in panel.values() for p in rows]
    checks = gtfa.derive_open_checks(table("verification_log"), cities)
    result.rows("history_coverage_matrix", table("history_coverage_matrix"), gtfa.derive_coverage(all_years, cities), "year")
    result.rows("open_checks", table("open_checks"), checks, "city_id", "check_topic")
    result.rows("city_coverage", table("city_coverage"), gtfa.derive_city_coverage(cities, afford, all_years, checks), "city_id")
    result.rows("summary_statistics", table("summary_statistics"), gtfa.derive_summary(cities, afford, series), "city_group", "metric")
    return result, unpaired


def group(rows, column):
    groups = defaultdict(list)
    for r in rows:
        groups[r[column]].append(r)
    return groups


def main():
    result, unpaired = recompute()
    for name, n in result.cells.items():
        print(f"{name}: {n} cells")
    if unpaired:
        print("history rows without two dated fares in history_events, not recomputed:", ", ".join(unpaired))
    for line in result.differences:
        print(line)
    print(sum(result.cells.values()), "cells recomputed,", len(result.differences), "differences")
    sys.exit(bool(result.differences))


if __name__ == "__main__":
    main()
