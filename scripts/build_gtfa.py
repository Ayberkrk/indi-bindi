"""GTFA table builder.

Takes the frozen v2.2 tables in Arsiv_v2_2/data, applies the re-verification patches for
existing cities, appends the new cities and economies from input/, and writes data/*.csv.
Rows that did not change are copied as they are, so v2.2 values stay byte-identical.

    python3 scripts/build_gtfa.py            build data/
    python3 scripts/build_gtfa.py --check    recompute the v2.2 cities and compare with v2.2
"""

from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse
import csv
import json
import math
import re
import statistics
import sys

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT / "indi-bindi" if (ROOT / "indi-bindi").is_dir() else ROOT  # the same scripts run inside the repository
BASE = ROOT / "Arsiv_v2_2" / "data"
INPUT = ROOT / "input"
OUT = ROOT / "data"

WORK_HOURS_PER_MONTH = 173.33333333333334
PANEL_YEARS = range(2015, 2027)
VERSION = "3.2"
RIDER_CLASS = re.compile("İndirimli|Öğrenci|Genç|Çocuk|Yaşlı|Emekli|Engelli")
NO_SECOND_CLASS = {"other_group": "", "other_fare_local": None, "other_fare_url": ""}
PANEL_DATE_2026 = "2026-12-12"
NO_ARCHIVE = "no_pre_2026_archive"
RESOLVED_LINKS = "v3_1_resolved_links.json"
REGIONAL_WAGES = "v3_1_regional_wages.json"
SECOND_FARES = "v3_1_second_fares.json"
FARE_CHANGES = "v3_1_fare_changes.json"
AMOUNT_CHECKS = "v3_1_amount_checks.json"
NEW_CITIES = "v3_1_new_cities.json"
NEW_ECONOMIES = "v3_1_macro_new.json"
NEW_URBAN_AREAS = "v3_1_urban_area.json"
NEW_TRANSLATIONS = "v3_1_translations_en.json"
V3_2_NEW_CITIES = "v3_2_new_cities.json"
V3_2_NEW_ECONOMIES = "v3_2_macro_new.json"
V3_2_SOURCE_UPGRADES = "v3_2_source_upgrades.json"
V3_2_URBAN_AREAS = "v3_2_urban_area.json"
V3_2_TRANSLATIONS = "v3_2_translations_en.json"
V3_2_REGIONAL_WAGES = "v3_2_regional_wages.json"
WAGE_MEASURE = {"national_statutory": "min_wage_national", "city_or_subnational": "min_wage_subnational", "sector_or_size_class": "min_wage_sectoral"}
NO_SECOND_FARE = {"fare_free", "no_single_ride_discount", "not_on_fare_page", "fare_page_not_readable"}
REDIRECT = re.compile(r"https?://vertexaisearch\S+")

# v2.2 rows whose source was replaced in the last patch but whose dependent rows were left behind.
LEFT_BEHIND = {"T22", "T40", "T48"}
CODES = {
    "mode": {"bus", "metro", "tram", "ferry"},
    "status": {"available", "no_service"},
    "channel": {"transit_card", "bank_card", "mobile_qr", "single_ticket", "cash"},
    "service_type": {"airport", "express", "weekend", "off_peak", "night", "peak"},
    "rider_class": {"student", "senior_65", "disabled", "companion", "child", "veteran_relative", "youth"},
}
PRICING = {
    "base_plus_km": "base_plus_per_km", "base_plus_distance_step": "base_plus_per_km", "distance_band": "distance_bracket",
    "distance_step": "distance_bracket", "distance_zone": "zone_ring", "zone_step": "zone_ring", "flat_urban": "baseline_distance",
    "time_bracket": "time_bracket", "zone_ring": "zone_ring", "station_bracket": "station_bracket",
}


# Release texts: {methodology topic: (CSV note, workbook note)} and the replacements in the other descriptive tables.
def release_texts(cities, economies, coverage, checks):
    world = [c for c in cities if c["city_id"][0] == "G"]
    secondary = [c for c in cities if c["source_tier"] == "C"]
    kept = {c["iso3"] for c in cities if c["source_tier"] != "C"}
    lost = sorted({c["iso3"] for c in cities} - kept)
    administrative = [c["city"] for c in world if c["geography"] == "Administrative city"]
    in_turkish = lambda date: f"{int(date[8:])} Aralık {date[:4]}"
    day = in_turkish(max(c["checked_on"] for c in cities))  # last source check, also the publication day
    head = (f"Kesit günü {in_turkish(PANEL_DATE_2026)}, son kaynak kontrolü {day} • Sürüm {VERSION}. 81 Türkiye ili ve {len(world)} yurt dışı şehri ({len(economies)} ekonomi). "
            "Seçim olasılıklı örnekleme dayanmıyor. Doğrulama değişiklikleri ")
    scenario = ("30 günlük varsayımsal dönem pazartesi başlar. Hafta içi 22 gün, sabah ve akşam birer bağımsız normal yolculuk. "
                f"Tüm {len(cities)} şehir scenario_audit.csv içinde denetlenmiştir.")
    people = ("Türkiye için TÜİK ADNKS 2025 il nüfusu ve Harita Genel Müdürlüğü il yüzölçümleri. Diğer şehirlerde BM WUP 2025 revizyonu, "
              "2026 kentsel alan tahmini Worldometer üzerinden. ")
    if administrative:
        people += f"{' ve '.join(administrative)} bu tabloda ayrı yer almadığı için idari kent sınırıyla verildi. "
    people += "Coğrafi sınırlar eşdeğer değildir."
    states = Counter(m["wage_status"] for m in economies)
    in_cities = Counter(c["wage_status"] for c in cities)
    measures = Counter(r["income_measure"] for r in coverage)
    wages = (f"Türkiye net ücret; Eurostat ve ILOSTAT/ulusal kaynaklı veriler brüt aylıktır. Yasal ulusal asgari ücreti olmayan "
             f"{states['no_statutory_min_wage']} ekonomi ({in_cities['no_statutory_min_wage']} şehir) ve asgari ücreti bölge, sektör veya işletme büyüklüğüne göre değişen "
             f"{states['subnational_only']} ekonomi ({in_cities['subnational_only']} şehir) wage_status ile ayrıldı; bu şehirlerin {measures['min_wage_subnational'] + measures['min_wage_sectoral']} tanesinde o şehirde geçerli tutar kullanılır. Asgari ücret oranı "
             f"hesaplanamayan şehirlerin {measures['avg_earnings']} tanesinde ortalama kazanç ölçütü vardır (income_measure).")
    free = [c["city"] for c in cities if num(c["fare_local"]) == 0]
    balanced = [r for r in coverage if r["balanced_panel"]]
    still_open = [r for r in checks if r["check_state"] == "open"]
    added = [
        ("Özet istatistikler", f"Özetlere yalnız ücretli şehirler girer; ücretsiz şehirler ({', '.join(free)}) ayrıca sayılır. Örneklem rastgele "
         f"değildir ve {len(cities)} şehrin 81'i Türkiye'dedir. Bu nedenle Türkiye, dünya ve eşit ağırlıklı ekonomi değerleri ayrı verilir; "
         "hiçbiri dünya ortalaması olarak okunmamalıdır. 2024 öncesine ait kazanç verisi ve güncelliğini yitirmiş asgari ücret özetlere alınmaz."),
        ("Zaman serisi", f"Panelde on iki yılın tamamı dolu olan {len(balanced)} şehir balanced_panel=1 ile işaretlidir; "
         f"{sum(r['panel_years_observed'] == len(PANEL_YEARS) for r in balanced)} tanesinde her yıl doğrudan gözlemdir. Boş yıllar tahminle doldurulmaz."),
        ("Açık kontroller", f"Sonuçsuz kalan kontroller konu bazında son duruma indirgenir: {len({r['city_id'] for r in still_open})} şehirde "
         f"{len(still_open)} konu açıktır. Günlükteki kayıtlar silinmez."),
    ]
    notes = {"Araştırma kesiti": (head + "verification_log.csv ve second_reviewer_audit.csv içinde izlenir.", head + "Doğrulama sayfasında izlenir."),
             "Hesap": (scenario, None), "Nüfus": (people, people), "Gelir": (wages, wages)}
    replacements = [
        ("Küresel Kent İçi Ulaşım Projesi (v1.1)", f"Global Transit Fare Atlas (GTFA), Sürüm {VERSION}"),
        ("Küresel Kent İçi Ulaşım Maliyetleri Veri Seti, Sürüm 1.1, 12 Aralık 2026",
         f"Korkmaz, A. (2026). Global Transit Fare Atlas (GTFA), Sürüm {VERSION}, {day}."),
        ("Sürüm 2.2, 12 Aralık 2026", f"Sürüm {VERSION}, {day}"), ("(GTFA), Sürüm 2.2", f"(GTFA), Sürüm {VERSION}"),
        ("80 küresel Worldometer", f"{len(world) - len(administrative)} küresel Worldometer"),
        ("Tier C, 42 şehir", f"Tier C, {len(secondary)} şehir"), ("Tier A/B, 119 şehir", f"Tier A/B, {len(cities) - len(secondary)} şehir"),
        ("119 kurumsal şehir / 54 ekonomi kalır (THA, ETH, GHA düşer)",
         f"{len(cities) - len(secondary)} kurumsal şehir / {len(kept)} ekonomi kalır ({', '.join(lost)} düşer)"),
        ("161 şehir", f"{len(cities)} şehir"), ("161 cities", f"{len(cities)} cities"), ("161-city", f"{len(cities)}-city"),
    ]
    return notes, replacements, added


# ---------------------------------------------------------------- input and output

def read_table(name, folder=BASE):
    with open(folder / f"{name}.csv", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    return reader.fieldnames, rows


def write_table(name, fields, rows):
    OUT.mkdir(exist_ok=True)
    with open(OUT / f"{name}.csv", "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fields)
        writer.writeheader()
        writer.writerows({k: text(r.get(k)) for k in fields} for r in rows)


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def text(v):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "1" if v else "0"
    return str(v).strip()


def num(v):
    return None if v in (None, "") else float(v)


def flag(v):
    """Binary fields arrive as 0/1, "0"/"1", true/false or null."""
    if v in (None, ""):
        return ""
    s = str(v).lower()
    if s in ("1", "true", "1.0"):
        return "1"
    if s in ("0", "false", "0.0"):
        return "0"
    if s == "unknown":
        return s
    raise ValueError(f"not a flag: {v!r}")


def code(field, v):
    if v not in CODES[field]:
        raise ValueError(f"unknown {field}: {v!r}")
    return v


def ratio(part, whole, digits):
    return round(part / whole, digits) if whole else None


def historical_ppp():
    """PPP conversion factors by economy and year (World Bank PA.NUS.PPP; IMF for Taiwan)."""
    years = defaultdict(dict)
    for r in read_table("historical_ppp", INPUT)[1]:
        years[r["iso3"]][r["year"]] = r["ppp_lcu_per_intl"]
    return years


# ---------------------------------------------------------------- derived values

def review_state(c):
    if c["source_tier"] == "C":
        return "secondary"
    if text(c["period_warning"]) == "1":
        return "period"
    if not c["valid_from"]:
        return "undated"
    return "date_secondary" if c["date_evidence"] == "secondary" else "dated"


def derive_city(c, macro):
    """Fills the calculated columns of one cities.csv row from its recorded values."""
    fare, other = num(c["fare_local"]), num(c["other_fare_local"])
    ppp, wage = num(macro["ppp_2026"]), num(macro["wage_local"])
    gross = round(fare * 44 + 1e-9, 2)
    c["discount_ratio"] = round(1 - other / fare, 6) if other is not None and fare else None
    c["gross_44_local"] = gross
    c["review_state"] = review_state(c)
    c["gdp_ppp_lcu_per_intl_2026"] = macro["ppp_2026"]
    c["gdp_pc_ppp_2026"] = macro["gdp_pc_ppp_2026"]
    c["fare_ppp"] = round(fare / ppp, 4) if ppp else None
    c["gross_44_ppp"] = round(gross / ppp, 4) if ppp else None
    c["min_wage_local"], c["wage_basis"] = macro["wage_local"], macro["wage_basis"]
    c["wage_url"], c["wage_status"] = macro["wage_url"], macro["wage_status"]
    c["wage_share_44"] = ratio(gross, wage, 6)
    c["work_minutes_per_trip"] = round(60 * fare / (wage / WORK_HOURS_PER_MONTH), 2) if wage else None
    old_price = text(c["period_warning"]) == "1" or (c["valid_from"] and c["valid_from"] < "2026-01-01")
    c["period_ppp_mismatch"] = 1 if ppp and old_price else 0
    if c["valid_from"] and c["date_evidence"] == "institution":
        c["missing_date_reason"] = "documented"
    elif c["valid_from"] and c["date_evidence"] == "secondary":
        c["missing_date_reason"] = "secondary_only"
    elif text(c["period_warning"]) == "1":
        c["missing_date_reason"] = "period_warning"
    else:
        c["missing_date_reason"] = "not_in_source"
    c["missing_other_fare_reason"] = "documented" if other is not None else "not_researched_or_unavailable"
    return c


def derive_affordability(c, series, wage=None, hist=None):
    """wage: (amount, scope, basis, url, monthly hours) when a subnational minimum applies."""
    fare, gross = num(c["fare_local"]), num(c["gross_44_local"])
    fx, hh_ppp = num(series["fx_lcu_per_usd_2026"]), num(series["household_ppp_lcu_per_intl"])
    if wage is None:
        amount = num(c["min_wage_local"])
        wage = (amount, "national_statutory" if amount else "", c["wage_basis"] if amount else "", c["wage_url"], WORK_HOURS_PER_MONTH)
    amount, scope, basis, url, hours = wage
    earn, earn_hours = num(series["avg_earnings_local"]), num(series["assumed_monthly_hours"]) or WORK_HOURS_PER_MONTH
    disposable = num(series["household_disp_monthly_local"])
    year = text(c["valid_from"])[:4]
    if year == "2026" and num(c["fare_ppp"]) is not None:
        fare_hist, year_used = c["fare_ppp"], "2026"
    elif hist and hist.get(year):
        fare_hist, year_used = round(fare / float(hist[year]), 4), year
    else:
        fare_hist, year_used = None, ""
    cpi = series["cpi_inflation_2026_pct"]
    if text(c["period_ppp_mismatch"]) == "1":
        note = f"Nominal tarife ({c['valid_from']}); {year_used or 'tarihsiz'} dönemi SGP ile kıyaslanmalı (2026 TÜFE %{cpi})"
    else:
        note = f"2026 kesiti; yıllık TÜFE %{cpi}"
    return {
        **{k: c[k] for k in ("city_id", "city", "country", "iso3", "currency", "fare_local", "gross_44_local", "valid_from")},
        "fare_usd_fx": ratio(fare, fx, 4), "gross_44_usd_fx": ratio(gross, fx, 2),
        "fare_gdp_ppp_2026": c["fare_ppp"], "fare_hh_ppp": ratio(fare, hh_ppp, 4),
        "fare_hist_year_ppp": fare_hist, "hist_ppp_year_used": year_used,
        "effective_min_wage_local": amount, "min_wage_geo_scope": scope, "min_wage_basis": basis,
        "burden_44_min_wage_pct": round(100 * gross / amount, 2) if amount else None,
        "work_min_per_trip_min_wage": round(60 * fare / (amount / hours), 2) if amount else None,
        "avg_earnings_local": series["avg_earnings_local"], "earnings_net_gross": series["earnings_net_gross"],
        "earnings_geo": series["earnings_geo"], "assumed_monthly_hours": round(earn_hours, 2),
        "burden_44_avg_earnings_pct": round(100 * gross / earn, 2) if earn else None,
        "work_min_per_trip_avg_earnings": round(60 * fare / (earn / earn_hours), 2) if earn else None,
        "household_disp_monthly_local": series["household_disp_monthly_local"],
        "burden_44_household_pct": round(100 * gross / disposable, 2) if disposable else None,
        "cpi_inflation_2026_pct": cpi, "real_fare_2026_equiv_note": note,
        "source_url_min_wage": url, "source_url_earnings": series["earnings_source_url"], "source_url_household": series["hh_source_url"],
    }


def derive_panel(c, events, missing_reason=NO_ARCHIVE):
    """One row per year, 2015 to 2026, valued on a fixed reference day."""
    adult = sorted((e for e in events if e["rider"] == "Tam"), key=lambda e: e["effective_date"])
    rows = []
    for year in PANEL_YEARS:
        day = PANEL_DATE_2026 if year == 2026 else f"{year}-07-01"
        prior = [e for e in adult if e["effective_date"] <= day]
        later = [e for e in adult if e["effective_date"] > day]
        row = {
            "city_id": c["city_id"], "city": c["city"], "iso3": c["iso3"], "currency": c["currency"], "mode": c["mode"],
            "rider": "Tam", "year": year, "ref_date": day, "missing_reason": "",
        }
        if prior:
            e = prior[-1]
            seen = (e["effective_date"][:4] == str(year) or (not later and flag(e["is_consecutive_verified"]) == "1")
                    or (later and flag(later[0]["is_consecutive_verified"]) == "1"))
            row |= {"fare_local": e["fare_local"], "effective_date": e["effective_date"], "source_tier": e["source_tier"],
                    "source_url": e["source_url"], "observation_type": "observed_valid_on_ref_date" if seen else "carried_forward_derived"}
        elif year == 2026:
            row |= {"fare_local": c["fare_local"], "effective_date": c["valid_from"], "source_tier": c["source_tier"],
                    "source_url": c["fare_url"], "observation_type": "observed_valid_on_ref_date"}
        else:
            row |= {"fare_local": None, "effective_date": "", "source_tier": "", "source_url": "",
                    "observation_type": "missing_no_archive", "missing_reason": missing_reason}
        rows.append(row)
    return rows


def derive_coverage(panel, cities):
    population = {c["city_id"]: float(c["population"]) for c in cities}
    mean_all = sum(population.values()) / len(population)
    rows = []
    for year in PANEL_YEARS:
        group = defaultdict(list)
        for p in panel:
            if int(p["year"]) == year:
                group[p["observation_type"]].append(p)
        seen, missing = group["observed_valid_on_ref_date"], group["missing_no_archive"]
        mean = lambda l: sum(population[p["city_id"]] for p in l) / len(l) if l else None
        turkish = sum(p["city_id"][0] == "T" for p in seen)
        rows.append({
            "year": year, "ref_date": PANEL_DATE_2026 if year == 2026 else f"{year}-07-01",
            "cities_observed": len(seen), "cities_carried_forward": len(group["carried_forward_derived"]), "cities_missing": len(missing),
            "economies_observed": len({p["iso3"] for p in seen}), "tr_observed": turkish, "global_observed": len(seen) - turkish,
            "observed_share_pct": round(100 * len(seen) / len(cities), 1),
            "mean_pop_observed": round(mean(seen), 0) if seen else None, "mean_pop_missing": round(mean(missing), 0) if missing else None,
            "survivorship_pop_ratio": round(mean(seen) / mean_all, 3) if seen else None,
            "note": "Tam 2026 kesiti" if year == 2026 else "Geçmiş yıllara gidildikçe büyük metropol ağırlığı (survivorship bias > 1.0) artar.",
        })
    return rows


def derive_pair(c, events):
    adult = sorted((e for e in events if e["rider"] == "Tam"), key=lambda e: e["effective_date"])
    if len(adult) < 2 or not num(adult[0]["fare_local"]):
        return None
    first, last = adult[0], adult[-1]
    kind = "ardışık" if flag(last["is_consecutive_verified"]) == "1" else "ara dönem olabilir"
    return {
        "city_id": c["city_id"], "city": c["city"], "currency": c["currency"],
        "earlier_start": first["effective_date"], "earlier_fare": first["fare_local"],
        "later_start": last["effective_date"], "later_fare": last["fare_local"],
        "change_ratio": round(num(last["fare_local"]) / num(first["fare_local"]) - 1, 6),
        "comparison": f"{first['mode']} • {len(adult)} tarihli gözlem ({kind})",
        "earlier_url": first["source_url"], "later_url": last["source_url"],
    }


def derive_scenario(c, rules):
    """New cities keep the flat 44-ride amount; passes are listed but not modelled."""
    fare, gross = num(c["fare_local"]), c["gross_44_local"]
    passes = [num(r["amount_local"]) for r in rules if r["kind"] == "Abonman" and r["rider"] == "Tam" and num(r["amount_local"])]
    lowest = min(passes) if passes else None
    kinds = {r["kind"] for r in rules}
    if kinds & {"Abonman", "Tavan", "Paket", "Günlük bilet"}:
        rule, status = "has_pass_or_cap_in_rules", "not_auto_modeled_scope_diff"
        note = "Kurallar tablosunda abonman, tavan veya günlük bilet var; yetişkin tam ana ürünle birebir modellenmedi."
    elif kinds & {"Aktarma"}:
        rule, status = "transfer_rule_only", "not_triggered_independent_trips"
        note = "Yalnızca aktarma/süre kuralı belgeli; günde 2 bağımsız yolculukta tetiklenmez."
    else:
        rule, status = "no_documented_rule", "flat_only_no_rule"
        note = "Kurallar tablosunda belgelenmiş abonman/tavan/aktarma kuralı yok; düz 44 × tam tutar gösterilir."
    head = {"city_id": c["city_id"], "city": c["city"], "currency": c["currency"], "gross_44_local": gross, "rule_url": c["fare_url"]}
    return (
        {**head, "method": "Düz çarpım", "condition": "Kural kapsamı yetersiz"},
        {**head, "lowest_tam_pass_local": lowest, "breakeven_rides": math.ceil(lowest / fare) if lowest and fare else None,
         "first_savings_ride": math.floor(lowest / fare) + 1 if lowest and fare else None, "rule_availability": rule,
         "modeled_in_v1_1": 0, "calendar_check_status": status, "audit_note": note},
    )


# ---------------------------------------------------------------- coverage and summaries

CHECK_TOPICS = {
    "amount": {"fare_local", "other_fare_local", "other_group"},
    "source": {"source_tier", "fare_url", "other_fare_url"},
    "start_date": {"valid_from", "valid_to_exclusive", "date_evidence", "date_url", "period_warning"},
    "product": {"mode", "payment", "product_scope"},
    "economy": {"SEN ppp_2026", "gdp_pc_ppp_2026"},
}
SUMMARY_METRICS = ("fare_ppp", "fare_usd_fx", "work_min_per_trip_min_wage", "burden_44_min_wage_pct", "burden_44_avg_earnings_pct")


def settled_by_source(c, topic):
    """A check of v3.0 covers fare, date and source together, so the topic is read against the evidence the city has now."""
    if topic in ("amount", "source"):
        return c["source_tier"] in ("A", "B") and c["date_evidence"] != "secondary"
    return topic == "start_date" and c["date_evidence"] == "institution"


def derive_open_checks(log, cities):
    """Latest state of each city and topic that has an unresolved record; the log itself stays complete."""
    city = {c["city_id"]: c for c in cities}
    records = defaultdict(list)
    for i, r in enumerate(log):
        parts = {p.strip() for p in r["field"].split(",")}
        for topic, columns in CHECK_TOPICS.items():
            if parts & columns:
                records[r["city_id"], topic].append((r["checked_on"], i, r))
    order = list(CHECK_TOPICS)
    rows = []
    for (cid, topic), found in sorted(records.items(), key=lambda x: (x[0][0][0] == "G", int(x[0][0][1:]), order.index(x[0][1]))):
        unresolved = sum(r["status"] == "checked_unresolved" for *_, r in found)
        if not unresolved:
            continue
        last = max(found, key=lambda x: x[:2])[2]
        is_open = last["status"] == "checked_unresolved" and not settled_by_source(city[cid], topic)
        rows.append({
            "city_id": cid, "city": city[cid]["city"], "check_topic": topic, "check_state": "open" if is_open else "closed",
            "unresolved_records": unresolved, "last_checked_on": last["checked_on"], "last_evidence_url": last["evidence_url"], "last_note": last["note"],
        })
    return rows


def derive_city_coverage(cities, afford, panel, checks):
    years, open_topics = defaultdict(list), Counter(r["city_id"] for r in checks if r["check_state"] == "open")
    for p in panel:
        years[p["city_id"]].append(p)
    rows = []
    for c in cities:
        a, own = afford[c["city_id"]], years[c["city_id"]]
        kinds = Counter(p["observation_type"] for p in own)
        filled = [int(p["year"]) for p in own if p["observation_type"] != "missing_no_archive"]
        if num(a["effective_min_wage_local"]):
            income = WAGE_MEASURE[a["min_wage_geo_scope"]]
        else:
            income = "avg_earnings" if num(a["avg_earnings_local"]) else "household_income" if num(a["household_disp_monthly_local"]) else "none"
        rows.append({
            "city_id": c["city_id"], "city": c["city"], "iso3": c["iso3"], "is_fare_free": int(num(c["fare_local"]) == 0),
            "has_second_fare": int(num(c["other_fare_local"]) is not None),
            "missing_other_fare_reason": c["missing_other_fare_reason"], "income_measure": income,
            "panel_years_observed": kinds["observed_valid_on_ref_date"], "panel_years_carried": kinds["carried_forward_derived"],
            "panel_years_missing": kinds["missing_no_archive"], "panel_first_year": min(filled),
            "balanced_panel": int(len(filled) == len(PANEL_YEARS)), "open_check_topics": open_topics[c["city_id"]],
        })
    return rows


def derive_summary(cities, afford, series):
    """Medians and means of the fare-charging cities. Outdated wage and earnings series are left out, as on the website."""
    def value(c, metric):
        a = afford[c["city_id"]]
        if "min_wage" in metric and "obsolete" in a["min_wage_basis"]:
            return None
        if "earnings" in metric and (series[c["iso3"]]["earnings_year"] or "0") < "2024":
            return None
        return num(c[metric] if metric in c else a[metric])

    charged = [c for c in cities if num(c["fare_local"])]
    groups = {"all_cities": lambda c: True, "turkiye": lambda c: c["iso3"] == "TUR", "world": lambda c: c["iso3"] != "TUR",
              "economies_equal": lambda c: True}
    rows = []
    for group, member in groups.items():
        own = [c for c in charged if member(c)]
        for metric in SUMMARY_METRICS:
            found = [(c["iso3"], v) for c in own if (v := value(c, metric)) is not None]
            values, by_economy = [v for _, v in found], defaultdict(list)
            for iso, v in found:
                by_economy[iso].append(v)
            if group == "economies_equal":
                values = [statistics.median(l) for l in by_economy.values()]
            p25, median, p75 = statistics.quantiles(values, n=4, method="inclusive")
            rows.append({
                "city_group": group, "metric": metric, "cities_used": len(found), "economies_used": len(by_economy),
                "free_cities_excluded": sum(member(c) for c in cities) - len(own), "cities_without_data": len(own) - len(found),
                "median": round(median, 4), "mean": round(statistics.fmean(values), 4), "p25": round(p25, 4), "p75": round(p75, 4),
            })
    return rows


# ---------------------------------------------------------------- v3.1 additions

AMOUNT_COLUMNS = {
    "fares": ("amount_local",), "rules": ("amount_local",), "distance": ("fare_5km", "fare_10km"), "payment_channels": ("fare_local",),
    "special_services": ("fare_local",), "transit_modes": ("adult_fare_local",),
}

AMOUNT_DECISION = {"official": "official_document_read", "verified": "two_independent_sources", "unresolved": "kept_unconfirmed"}


def apply_fare_changes(T, cities, macro, series, past_ppp, events, panel, sources, log):
    """Moves a published city to a new tariff: main fare, history, and every side-table amount of the same tariff.

    The panel keeps the fare in force on its reference day. Returns the changed cities."""
    given = read_json(INPUT / FARE_CHANGES)
    day, city = given["checked_on"], {c["city_id"]: c for c in cities}
    for cid, change in given["cities"].items():
        c, start = city[cid], change["valid_from"]
        main = next(a for a in change["amounts"] if a.get("main"))
        own = {table: [r for r in T[table] if r["city_id"] == cid] for table in
               (*AMOUNT_COLUMNS, "affordability", "scenarios", "scenario_audit", "history")}
        last = max((e for e in events[cid] if e["rider"] == "Tam"), key=lambda e: e["effective_date"])
        if not num(c["fare_local"]) == num(last["fare_local"]) == main["old"] or not last["effective_date"] < start <= day:
            raise ValueError(f"{cid}: recorded fare {c['fare_local']} does not lead to the new tariff")
        if num(c["other_fare_local"]) is not None or own["scenarios"][0]["method"] != "Düz çarpım":
            raise ValueError(f"{cid}: second fare or modelled scenario needs its own update")

        c.update(fare_local=float(main["new"]), valid_from=start, date_evidence="institution", checked_on=day,
                 fare_url=change["fare_url"], date_url=change["date_url"])
        c["source_id"] = sources.id(c["fare_url"], day)
        derive_city(c, macro[c["iso3"]])
        a = own["affordability"][0]
        wage = (num(a["effective_min_wage_local"]), a["min_wage_geo_scope"], a["min_wage_basis"], a["source_url_min_wage"], WORK_HOURS_PER_MONTH)
        a.update(derive_affordability(c, series[c["iso3"]], wage, past_ppp.get(c["iso3"])))

        new, page = {x["old"]: float(x["new"]) for x in change["amounts"]}, {x["old"]: x["url"] for x in change["amounts"]}
        sources.id(c["date_url"], day)
        for table, columns in AMOUNT_COLUMNS.items():
            for row in own[table]:
                for k, v in row.items():
                    if k in columns and num(v) in new:
                        row[k] = text(new[num(v)])
                        if table in ("fares", "rules"):
                            row.update(source_url=page[num(v)], source_id=sources.id(page[num(v)], day))
                    elif isinstance(v, str) and not k.endswith("_url"):
                        for old_text, new_text in change["texts"].items():
                            row[k] = row[k].replace(old_text, new_text)
                if table == "fares" and text(row["primary_product"]) == "1":
                    row["valid_from"] = start

        event = {**last, "_i": None, "effective_date": start, "fare_local": text(c["fare_local"]), "prev_fare_local": last["fare_local"],
                 "change_ratio": round(main["new"] / main["old"] - 1, 6), "is_consecutive_verified": "1",
                 "source_tier": c["source_tier"], "source_url": c["date_url"], "note": "Yürürlükteki tarife"}
        T["history_events"].insert(next(i for i, e in enumerate(T["history_events"]) if e is last) + 1, event)
        events[cid].append(event)
        pair = derive_pair(c, events[cid])
        if own["history"]:
            own["history"][0].update(pair)
        else:
            T["history"].append(pair)
        for i, p in enumerate(panel):
            if p["city_id"] == cid:
                fresh = derive_panel(c, events[cid], p["missing_reason"] or NO_ARCHIVE)[int(p["year"]) - PANEL_YEARS[0]]
                panel[i] = {**fresh, "_i": p.get("_i")}

        own["scenarios"][0]["gross_44_local"] = c["gross_44_local"]
        audit = own["scenario_audit"][0]
        lowest = new.get(num(audit["lowest_tam_pass_local"]), num(audit["lowest_tam_pass_local"]))
        audit.update(gross_44_local=c["gross_44_local"], first_month_44_local=round(c["gross_44_local"] + num(audit["card_acquisition_local"]), 2))
        if lowest:
            audit.update(lowest_tam_pass_local=lowest, breakeven_rides=math.ceil(lowest / main["new"]), first_savings_ride=math.floor(lowest / main["new"]) + 1)
        for x in change["amounts"]:
            log.append({
                "city_id": cid, "field": "fare_local" if x is main else f"amount_local ({x['product']})", "old_value": text(x["old"]),
                "new_value": f"{float(x['new'])} {c['currency']}", "issue": "v3.1_tarife_değişikliği", "evidence_url": x["url"],
                "decision": f"new_tariff_from_{start}", "status": "verified", "checked_on": day, "worker": "v3.1-kaynak-kontrolü", "note": change["note"],
            })
    return set(given["cities"])


def add_regional_wages(T, cities, series, past_ppp, sources, log):
    """Minimum wages set below the national level, for cities whose economy has no single statutory rate."""
    afford = {r["city_id"]: r for r in T["affordability"]}
    files = [REGIONAL_WAGES] + ([V3_2_REGIONAL_WAGES] if (INPUT / V3_2_REGIONAL_WAGES).exists() else [])
    for fname in files:
        given = read_json(INPUT / fname)
        for c in cities:
            w = given["cities"].get(c["city_id"])
            if not w:
                continue
            a = afford[c["city_id"]]
            if num(a["effective_min_wage_local"]) or w["scope"] not in WAGE_MEASURE:
                raise ValueError(f"{c['city_id']}: minimum wage already recorded or unknown scope {w['scope']}")
            amount = w["monthly"] if "monthly" in w else round(w["hourly"] * WORK_HOURS_PER_MONTH, 2)
            sources.id(w["url"], given["checked_on"])
            wage = (amount, w["scope"], w["basis"], w["url"], WORK_HOURS_PER_MONTH)
            a.update(derive_affordability(c, series[c["iso3"]], wage, past_ppp.get(c["iso3"])))
            log.append({
                "city_id": c["city_id"], "field": "effective_min_wage_local", "old_value": "", "new_value": f"{amount} {c['currency']}",
                "issue": "v3.1_bölgesel_asgari_ücret" if fname == REGIONAL_WAGES else "v3.2_bölgesel_asgari_ücret",
                "evidence_url": w["url"], "decision": w["basis"], "status": "verified",
                "checked_on": given["checked_on"], "worker": "v3.1-kaynak-kontrolü" if fname == REGIONAL_WAGES else "v3.2-kaynak-kontrolü",
                "note": w["note"],
            })


def add_second_fares(T, cities, sources, log):
    """Fare of a second rider class for the main product, or the reason why none is recorded."""
    given = read_json(INPUT / SECOND_FARES)
    day, city = given["checked_on"], {c["city_id"]: c for c in cities}
    for cid, reason in given["reasons"].items():
        if city[cid]["missing_other_fare_reason"] == "documented" or reason["code"] not in NO_SECOND_FARE:
            raise ValueError(f"{cid}: second fare already recorded or unknown reason {reason['code']}")
        city[cid]["missing_other_fare_reason"] = reason["code"]
    for cid, f in given["fares"].items():
        c, fare = city[cid], num(city[cid]["fare_local"])
        if num(c["other_fare_local"]) is not None or not RIDER_CLASS.search(f["group"]) or not 0 < f["amount"] < fare:
            raise ValueError(f"{cid}: second fare {f['amount']} cannot be added")
        source = sources.id(f["url"], day)
        c.update(other_group=f["group"], other_fare_local=float(f["amount"]), other_fare_url=f["url"],
                 discount_ratio=round(1 - f["amount"] / fare, 6), missing_other_fare_reason="documented")
        at = next(i for i, r in enumerate(T["fares"]) if r["city_id"] == cid and r["primary_product"] in (1, "1") and r["rider"] == "Tam")
        T["fares"].insert(at + 1, {**T["fares"][at], "_i": None, "rider": f["group"], "amount_local": c["other_fare_local"],
                                  "source_id": source, "source_url": f["url"], "amount_type": "derived" if f.get("derived") else "listed"})
        log.append({
            "city_id": cid, "field": "other_fare_local", "old_value": "", "new_value": f"{c['other_fare_local']} {c['currency']}",
            "issue": "v3.1_ikinci_ücret", "evidence_url": f["url"], "decision": "official_rule_applied" if f.get("derived") else "same_product_fare_read",
            "status": "verified", "checked_on": day, "worker": "v3.1-kaynak-kontrolü", "note": f["note"],
        })
        for row in T["rider_profiles"]:  # entitlement rows that describe the same single ride
            new = f.get("profiles", {}).get(row["rider_class"]) if row["city_id"] == cid else None
            if not new:
                continue
            old = {"rider_fare_local": row["rider_fare_local"], "eligibility_rule": row["eligibility_rule"]}
            row.update(rider_fare_local=text(float(new["fare"])), discount_ratio=round(1 - new["fare"] / fare, 6),
                       eligibility_rule=new.get("rule", row["eligibility_rule"]))
            for field, before in old.items():
                if before and before != row[field]:
                    log.append({
                        "city_id": cid, "field": f"{field} ({row['rider_class']})", "old_value": before, "new_value": row[field],
                        "issue": "v3.1_yolcu_hakkı_düzeltmesi", "evidence_url": f["url"], "decision": "same_product_fare_read",
                        "status": "verified", "checked_on": day, "worker": "v3.1-kaynak-kontrolü", "note": f["note"],
                    })


def add_amount_checks(T, cities, panel, sources, log):
    """Result of looking for an official document or a second independent source of each open amount. No amount changes here."""
    city = {c["city_id"]: c for c in cities}
    for fname, upg_issue, check_issue, worker in (
        (AMOUNT_CHECKS, "v3.1_kaynak_yükseltme", "v3.1_tutar_teyidi", "v3.1-kaynak-kontrolü"),
        (V3_2_SOURCE_UPGRADES, "v3.2_kaynak_yükseltme", "v3.2_kaynak_yükseltme", "v3.2-kaynak-yükseltme"),
    ):
        path = INPUT / fname
        if not path.exists():
            continue
        given = read_json(path)
        day = given["checked_on"]
        for cid, check in given["cities"].items():
            c, decision = city[cid], AMOUNT_DECISION[check["result"]]
            if check["result"] == "verified" and len(check["sources"]) < 2 or (check["result"] == "official") != ("source_tier" in check):
                raise ValueError(f"{cid}: a confirmed amount needs two sources or an official document with its tier")
            for url in check["sources"]:
                sources.id(url, day)
            if "fare_url" in check:  # a page that shows the same amounts and their start better than the recorded one
                old, new, tier = c["fare_url"], check["fare_url"], check.get("source_tier", c["source_tier"])
                moved = {"source_url": new, "source_id": sources.id(new, day), "source_tier": tier}
                for row in (*T["fares"], *T["transit_modes"], *T["history_events"], *panel):
                    if row["city_id"] == cid and row["source_url"] == old:
                        row.update({k: v for k, v in moved.items() if k in row})
                if tier != c["source_tier"]:
                    log.append({
                        "city_id": cid, "field": "source_tier, fare_url", "old_value": c["source_tier"], "new_value": tier, "issue": upg_issue,
                        "evidence_url": new, "decision": decision, "status": "verified", "checked_on": day, "worker": worker,
                        "note": check["note"],
                    })
                c.update({k: new for k in ("fare_url", "other_fare_url") if c[k] == old}, source_id=moved["source_id"], source_tier=tier)
                if c["valid_from"]:
                    c["date_url"] = new
                c["review_state"] = review_state(c)
            for columns, decided in ((check.get("verified_fields"), AMOUNT_DECISION["verified"]), (check["fields"], decision)):
                if columns:
                    value = " / ".join(text(c[k]) for k in columns)
                    log.append({
                        "city_id": cid, "field": ", ".join(columns), "old_value": value, "new_value": f"{value} {c['currency']}", "issue": check_issue,
                        "evidence_url": check["sources"][0], "decision": decided,
                        "status": "checked_unresolved" if decided == AMOUNT_DECISION["unresolved"] else "verified", "checked_on": day, "worker": worker,
                        "note": check["note"],
                    })


# ---------------------------------------------------------------- new city records

def load_new_cities():
    """Batch records with the final verification layer applied on top."""
    records = {}
    for i in range(1, 7):
        for c in read_json(INPUT / f"v3_0_batch_{i}.json"):
            records[c["city_id"]] = c
    final = {}
    for path in sorted((INPUT / "v3_0_final").glob("paket_*.json")):
        for e in read_json(path):
            final[e["city_id"]] = e
    replaced = INPUT / "v3_0_final" / "yedek.json"
    if replaced.exists():
        for e in read_json(replaced):
            records[e["kayit"]["city_id"]] = e["kayit"]
            final[e["kayit"]["city_id"]] = e["dogrulama"]
    for cid in [k for k, e in final.items() if e["kanit_turu"] == "teyit_yok"]:  # a fare nobody could confirm is not published
        del records[cid], final[cid]
    checked = read_json(INPUT / "v3_0_history_checked.json")["olaylar"]
    for cid, e in final.items():
        r = records[cid]
        e["ilk_tutar"] = r["fare_local"]
        patch = e.get("yama") or {}
        r.update(patch)
        r["previous_fare"] = e.get("onceki_ucret")
        if "history_events" not in patch:  # amounts that the cited source does not show are left out
            r["history_events"] = [x for x in r["history_events"] or [] if [cid, x["effective_date"]] in checked]
        if e["kanit_turu"] == "iki_kaynak":
            r["source_tier"] = "C"
            if r["fare_url"] not in e["acilan_adresler"]:
                r["fare_url"] = e["acilan_adresler"][0]
        for m in r["transit_modes"]:
            if m["mode"] == r["mode"] and num(m["adult_fare_local"]) == num(e["ilk_tutar"]):
                m.update(adult_fare_local=r["fare_local"], source_url=r["fare_url"])
            elif m["mode"] != r["mode"] and num(m["adult_fare_local"]) not in (None, num(r["fare_local"])):
                m.update(adult_fare_local=None, note="Bu türün ayrı ücreti doğrulanmadı.")
        if e.get("ikinci_ucret") == "gorulmedi":
            records[cid].update(NO_SECOND_CLASS)
    for r in records.values():  # a cheaper card or another line is a product, not a rider class
        if r["other_group"] and not RIDER_CLASS.search(r["other_group"]):
            r.update(NO_SECOND_CLASS)
    extra = {}
    for path in sorted((INPUT / "v3_0_final").glob("ek_*.json")):
        for e in read_json(path):
            if e["city_id"] in records:
                extra[e["city_id"]] = e
    dead = set(read_json(INPUT / "v3_0_dead_links.json"))
    for r in records.values():
        for row in r["transit_modes"] + [r["infrastructure"]]:
            if row["source_url"] in dead:
                row["source_url"] = r["fare_url"]
    for cid, e in extra.items():
        apply_side_table_check(records[cid], e)
        final[cid]["yan_tablo"] = True
    for fname, release in ((NEW_CITIES, "3.1"), (V3_2_NEW_CITIES, "3.2")):
        path = INPUT / fname
        if not path.exists():
            continue
        for e in read_json(path):  # checked row by row while they were entered, so no layer is applied on top
            cid = e["kayit"]["city_id"]
            if cid in records or e["dogrulama"]["kanit_turu"] not in ("resmi_sayfa", "iki_kaynak", "resmi_haber"):
                raise ValueError(f"{cid}: city number already in use or fare not confirmed")
            records[cid], final[cid] = e["kayit"], {**e["dogrulama"], "release": release}
    return [records[k] for k in sorted(records, key=lambda k: int(k[1:]))], final


def apply_side_table_check(record, check):
    """Keeps side-table rows confirmed on an official page; a wrong amount is corrected, the rest is dropped."""
    for table in ("rules", "rider_profiles", "payment_channels", "special_services"):
        kept = []
        for i, row in enumerate(record[table] or []):
            result = (check.get(table) or {}).get(str(i))
            if not result or result["durum"] not in ("dogru", "duzeltme"):
                continue
            kept.append({**row, **(result.get("yama") or {}), "source_url": result["adres"]})
        record[table] = kept + (check.get("yeni") or {}).get(table, [])
    distance = check.get("distance")
    if not distance or distance["durum"] not in ("dogru", "duzeltme"):
        record["distance"] = None
    elif record["distance"]:
        record["distance"] = {**record["distance"], **(distance.get("yama") or {}), "source_url": distance["adres"]}


def normalise_events(record):
    events, seen = [], set()
    for e in record["history_events"] or []:
        if not e.get("effective_date") or num(e.get("fare_local")) is None:
            continue
        e = {**e, "mode": e.get("mode") or record["mode"], "rider": e.get("rider") or "Tam",
             "is_consecutive_verified": flag(e.get("is_consecutive_verified")) or "0"}
        key = (e["mode"], e["rider"], e["effective_date"])
        if key not in seen:
            seen.add(key)
            events.append(e)
    if record["valid_from"]:
        events = [e for e in events if e["rider"] != "Tam" or e["effective_date"] < record["valid_from"]]
        events.append({"effective_date": record["valid_from"], "fare_local": record["fare_local"], "mode": record["mode"], "rider": "Tam",
                       "is_consecutive_verified": next((flag(e.get("is_consecutive_verified")) for e in record["history_events"] or []
                                                        if e.get("effective_date") == record["valid_from"]), "0") or "0",
                       "source_tier": record["source_tier"], "source_url": record["date_url"] or record["fare_url"], "note": "Yürürlükteki tarife"})
    events.sort(key=lambda e: (e["mode"], e["rider"], e["effective_date"]))
    previous = {}
    for e in events:
        key = (e["mode"], e["rider"])
        before = previous.get(key)
        if before is None and e["effective_date"] == record["valid_from"] and record.get("previous_fare"):
            before = record["previous_fare"]
            e["is_consecutive_verified"] = "1"
        e["prev_fare_local"] = before
        e["change_ratio"] = round(num(e["fare_local"]) / before - 1, 6) if before else None
        previous[key] = num(e["fare_local"])
    return events


def use_urban_area(r, urban):
    """Population of the UN urban area, as for the cities of v2.2. The municipal figures move to the note."""
    g = r["geography_harmonized"]
    own = ""
    if r["population"]:
        own = f" İdari sınır: {g['aligned_boundary_name']}: {r['population']} kişi, {r['area_km2']} km² ({r['population_year']}, {r['population_source']})."
    if urban:
        r.update(population=urban["population"], area_km2=urban["area_km2"], population_year=2026, population_url=urban["url"], geography="UN urban area")
        g.update(aligned_population=urban["population"], aligned_area_km2=urban["area_km2"], aligned_year=2026, source_url=urban["url"],
                 note=f"BM kentsel alanı ({urban['name']}).{own}")
    else:
        r["geography"] = "Administrative city"
        g.update(source_url=r["population_url"], note=f"BM kentsel alan tablosunda ayrı yer almaz.{own}")


def new_city_row(r, checked_on):
    density = int(r["population"]) / float(r["area_km2"]) if r.get("area_km2") else None
    if r["fare_local"] is None:
        raise ValueError(f"{r['city_id']}: no fare")
    return {
        "city_id": r["city_id"], "city": r["city"], "country": r["country"], "iso3": r["iso3"], "currency": r["currency"],
        "fare_local": float(r["fare_local"]), "other_group": r["other_group"] if r["other_fare_local"] is not None else "",
        "other_fare_local": r["other_fare_local"], "product_scope": r["product_scope"], "mode": r["mode"], "payment": r["payment"],
        "basis": r["basis"], "limited_scope": r["narrow_scope"], "period_warning": r["period_warning"], "source_tier": r["source_tier"],
        "valid_from": r["valid_from"] or "", "valid_to_exclusive": r["valid_to_exclusive"] or "",
        "date_evidence": r["date_evidence"] if r["valid_from"] else "", "checked_on": checked_on, "fare_url": r["fare_url"],
        "date_url": (r["date_url"] or r["fare_url"]) if r["valid_from"] else "",
        "other_fare_url": (r["other_fare_url"] or r["fare_url"]) if r["other_fare_local"] is not None else "", "amount_type": "listed",
        "population": r["population"], "area_km2": r["area_km2"], "density_km2": (round(density) if density >= 100 else round(density, 1)) if density is not None else None,
        "population_year": r["population_year"], "geography": r["geography"],
        "population_url": r["population_url"],
    }


def geography_row(c, r):
    g = r["geography_harmonized"]
    people, area = num(g.get("aligned_population")), num(g.get("aligned_area_km2"))
    service = num(g.get("transit_service_area_pop"))
    urban = c["geography"] == "UN urban area"
    status = "metro_region_broader" if service and service > 1.2 * people else "aligned_urban_area" if urban else "administrative_boundary"
    return {
        "city_id": c["city_id"], "city": c["city"], "country": c["country"], "iso3": c["iso3"], "primary_geography_type": c["geography"],
        "primary_population": c["population"], "primary_area_km2": float(c["area_km2"]) if c.get("area_km2") not in (None, "") else None,
        "primary_density_km2": float(c["density_km2"]) if c.get("density_km2") not in (None, "") else None,
        "primary_year": c["population_year"], "aligned_boundary_type": "un_urban_area" if urban else "municipality",
        "aligned_boundary_name": g["aligned_boundary_name"], "aligned_population": int(people) if people else None, "aligned_area_km2": area,
        "aligned_density_km2": round(people / area, 1) if people and area else None, "aligned_year": g.get("aligned_year") or c["population_year"],
        "transit_service_area_name": g["transit_service_area_name"], "transit_service_area_pop": int(service) if service else None,
        "boundary_alignment_status": status, "source_url": g.get("source_url") or c["population_url"], "note": g.get("note") or "",
    }


def infrastructure_row(c, r):
    f = r["infrastructure"]
    rail, riders, served = num(f["rail_network_km"]), num(f["annual_ridership"]), num(f["service_area_pop_for_ridership"])
    subsidy = num(f["operating_subsidy_local"])
    same_year = f.get("subsidy_year") and str(f.get("subsidy_year")) == str(f["ridership_year"])
    copy = ("rail_network_km", "metro_km", "tram_km", "bus_routes_count", "active_stops_stations_count", "pt_modal_share_pct", "operator_type")
    return {
        **{k: c[k] for k in ("city_id", "city", "country", "iso3", "currency")}, **{k: f[k] for k in copy},
        "rail_length_basis": (f.get("rail_length_basis") or "route_km") if rail else "not_published" if f.get("rail_length_basis") == "not_published" else "no_service",
        "transfer_hubs_count": f.get("transfer_hubs_count"), "infra_service_year": f.get("infra_service_year") or f["ridership_year"],
        "annual_ridership": int(riders) if riders else None, "ridership_year": f["ridership_year"] if riders else "",
        "ridership_type": (f.get("ridership_type") or "not_specified") if riders else "not_published",
        "service_area_pop_for_ridership": int(served) if served else None, "trips_per_capita_year": ratio(riders, served, 2) if riders else None,
        "modal_share_year": f["modal_share_year"] if f["pt_modal_share_pct"] is not None else "",
        "modal_share_scope": f.get("modal_share_scope") or "", "operating_subsidy_local": subsidy,
        "capital_subsidy_local": f["capital_subsidy_local"], "subsidy_year": f.get("subsidy_year"),
        "subsidy_currency": (f["subsidy_currency"] or c["currency"]) if subsidy or num(f["capital_subsidy_local"]) else "",
        "subsidy_per_trip_local": round(subsidy / riders, 2) if subsidy and riders and same_year else None,
        "data_status": f.get("data_status") or "partial_official", "source_url": f["source_url"], "note": f.get("note") or "",
    }


# ---------------------------------------------------------------- build

class Sources:
    """Keeps the published S-numbers and gives new addresses the next ones."""

    def __init__(self, rows):
        self.rows = [dict(r) for r in rows]
        self.ids = {r["source_url"]: r["source_id"] for r in rows}
        self.next = 1 + max(int(r["source_id"][1:]) for r in rows)

    def id(self, url, checked_on):
        if not url:
            return ""
        if url not in self.ids:
            if not url.startswith("http") or "vertexaisearch" in url:
                raise ValueError(f"not a source address: {url}")
            self.ids[url] = f"S{self.next:03d}"
            self.rows.append({"source_id": self.ids[url], "domain": urlparse(url).netloc, "checked_on": checked_on, "source_url": url})
            self.next += 1
        return self.ids[url]


def replace_redirects(T):
    """Search redirects recorded in v2.2 become the page they led to; an expired one leaves the cell empty."""
    target = read_json(INPUT / RESOLVED_LINKS)
    expired = []
    for table, rows in T.items():
        if table == "source_index":
            continue
        for row in rows:
            for k, v in row.items():
                if isinstance(v, str) and REDIRECT.search(v):
                    row[k] = REDIRECT.sub(lambda m: target[m[0]], v).strip()
                    if not row[k]:
                        expired.append((table, row.get("city_id", ""), k))
    return expired


def clean_source_index(rows):
    """Runs after all S-numbers are given, so published numbers do not move when a redirect row drops out."""
    target = read_json(INPUT / RESOLVED_LINKS)
    kept, seen = [], {r["source_url"] for r in rows if not REDIRECT.match(r["source_url"])}
    for row in rows:
        if REDIRECT.match(row["source_url"]):
            url = target[row["source_url"]]
            if not url or url in seen:
                continue
            seen.add(url)
            row = {**row, "source_url": url, "domain": urlparse(url).netloc}
        kept.append(row)
    return kept


def existing_patches():
    patches = {}
    for name in ("global_upgrades", "tr_part1", "tr_part2"):
        patches.update(read_json(INPUT / f"v3_0_existing_{name}.json"))
    own = INPUT / "v3_0_final" / "mevcut.json"
    if own.exists():
        for cid, p in read_json(own).items():
            patches[cid] = {**patches.get(cid, {}), **p}
    return patches


def changed_fields(row, patch):
    out = {}
    for k in ("fare_local", "other_fare_local", "other_group", "product_scope", "source_tier", "date_evidence", "valid_from",
              "valid_to_exclusive", "period_warning", "fare_url", "date_url", "other_fare_url"):
        if k not in patch:
            continue
        a, b = row[k], patch[k]
        same = num(a) == num(b) if k.endswith("fare_local") else text(a) == text(b)
        if not same:
            out[k] = (a, b)
    return out


def register_economy(sources, m):
    for k in ("cpi_source_url", "fx_source_url", "hh_ppp_source_url", "earnings_source_url", "hh_source_url", "wage_url"):
        sources.id(text(m.get(k)), m["fx_date"])


def build():
    T = {}
    fields = {}
    for path in sorted(BASE.glob("*.csv")):
        fields[path.stem], T[path.stem] = read_table(path.stem)
        for i, row in enumerate(T[path.stem]):
            row["_i"] = i  # v2.2 position, lets the workbook keep untouched cells
    expired = replace_redirects(T)
    cities = T.pop("cities_161")
    fields["cities"] = fields.pop("cities_161")
    macro = {r["iso3"]: r for r in T["macro"]}
    series = {r["iso3"]: r for r in T["macro_economic_series"]}
    sources = Sources(T["source_index"])

    new_economies = {**read_json(INPUT / NEW_ECONOMIES), **read_json(INPUT / V3_2_NEW_ECONOMIES)}
    for iso, m in {**read_json(INPUT / "v3_0_macro_new.json"), **new_economies}.items():
        row = {"iso3": iso, **m, "gdp_ppp_2026": m["ppp_2026"], "hist_ppp_years_count": 0, "hist_ppp_source_url": ""}
        macro[iso] = {k: text(row.get(k)) for k in fields["macro"]}
        series[iso] = {k: text(row.get(k)) for k in fields["macro_economic_series"]}
        if iso not in new_economies:
            register_economy(sources, m)
    T["macro"], T["macro_economic_series"] = list(macro.values()), list(series.values())

    events = defaultdict(list)
    for e in T["history_events"]:
        events[e["city_id"]].append(e)
    reasons = {p["city_id"]: p["missing_reason"] for p in T["tariff_panel_2015_2026"] if p["missing_reason"]}
    log = T["verification_log"]

    # Existing cities: only rows with a real change are recalculated.
    past_ppp = historical_ppp()
    patches = existing_patches()
    position = {c["city_id"]: i for i, c in enumerate(cities)}
    afford = {r["city_id"]: r for r in T["affordability"]}
    touched, update = set(LEFT_BEHIND), {cid: ({}, "2026-12-12") for cid in LEFT_BEHIND}
    for cid, p in patches.items():
        c = cities[position[cid]]
        diff = changed_fields(c, p)
        log.append({
            "city_id": cid, "field": ", ".join(diff) or "fare_local, valid_from, fare_url",
            "old_value": " | ".join(f"{k}={a}" for k, (a, _) in diff.items()) or c["fare_local"],
            "new_value": " | ".join(f"{k}={text(b)}" for k, (_, b) in diff.items()) or text(p["fare_local"]),
            "issue": "v3.0_yeniden_kontrol", "evidence_url": p["fare_url"], "decision": p["verification_result"],
            "status": "checked_unresolved" if p["verification_result"] == "checked_unresolved" else "verified",
            "checked_on": p["checked_on"], "worker": "v3.0-yeniden-kontrol", "note": p["note"],
        })
        c["checked_on"] = p["checked_on"]
        if diff:
            touched.add(cid)
            update[cid] = (diff, p["checked_on"])

    for cid, (diff, checked) in update.items():
        c = cities[position[cid]]
        before = num(c["fare_local"])
        c.update({k: b for k, (_, b) in diff.items()})
        c["source_id"] = sources.id(c["fare_url"], checked)
        derive_city(c, macro[c["iso3"]])
        a = afford[cid]
        wage = (num(a["effective_min_wage_local"]), a["min_wage_geo_scope"], a["min_wage_basis"], a["source_url_min_wage"],
                WORK_HOURS_PER_MONTH)
        if before != num(c["fare_local"]):
            raise ValueError(f"{cid}: main fare changed, update the subnational wage and history handling first")
        fresh = derive_affordability(c, series[c["iso3"]], wage, past_ppp.get(c["iso3"]))
        for k in ("valid_from", "real_fare_2026_equiv_note", "fare_hist_year_ppp", "hist_ppp_year_used"):
            a[k] = fresh[k]
        if "other_fare_local" in diff:  # the rider entitlement shows the same reduced fare as the main table
            old_other = num(diff["other_fare_local"][0])
            for row in T["rider_profiles"]:
                if row["city_id"] == cid and num(row["rider_fare_local"]) == old_other:
                    row["rider_fare_local"] = text(c["other_fare_local"])
        if "valid_from" in diff and not c["valid_from"]:  # a start date that could not be confirmed leaves the history too
            events[cid][:] = [e for e in events[cid] if e["effective_date"] != diff["valid_from"][0]]
            T["history_events"] = [e for e in T["history_events"] if e["city_id"] != cid or e["effective_date"] != diff["valid_from"][0]]
        # The current tariff in the history table follows the corrected date and source.
        last = max((e for e in events[cid] if e["rider"] == "Tam"), key=lambda e: e["effective_date"], default=None)
        if last and c["valid_from"] and num(last["fare_local"]) == num(c["fare_local"]) and ("valid_from" in diff or last["effective_date"] == c["valid_from"]):
            last.update(effective_date=c["valid_from"], source_tier=c["source_tier"], source_url=c["fare_url"])
        for row in T["fares"]:
            if row["city_id"] == cid and row["primary_product"] == "1":
                adult = row["rider"] == "Tam"
                row.update(valid_from=c["valid_from"], source_tier=c["source_tier"], scope=c["product_scope"])
                row["source_url"] = c["fare_url"] if adult else c["other_fare_url"]
                row["source_id"] = sources.id(row["source_url"], checked)
                if not adult:
                    row.update(rider=c["other_group"], amount_local=c["other_fare_local"])
        if c["other_fare_local"] not in (None, "") and not any(
                r["city_id"] == cid and r["primary_product"] == "1" and r["rider"] != "Tam" for r in T["fares"]):
            at = next(i for i, r in enumerate(T["fares"]) if r["city_id"] == cid)
            T["fares"].insert(at + 1, {**T["fares"][at], "_i": None, "rider": c["other_group"], "amount_local": c["other_fare_local"],
                                      "source_url": c["other_fare_url"], "source_id": sources.id(c["other_fare_url"], checked)})

    # New cities.
    records, final = load_new_cities()
    audit = T["second_reviewer_audit"]
    names = read_json(INPUT / "v3_0_city_names.json")
    urban_areas = {**read_json(INPUT / "v3_0_urban_area.json"), **read_json(INPUT / NEW_URBAN_AREAS)}
    if (INPUT / V3_2_URBAN_AREAS).exists():
        urban_areas.update(read_json(INPUT / V3_2_URBAN_AREAS))
    metadata = [{"city_id": c["city_id"], "name_tr": c["city"], "country_tr": c["country"], **names[c["city_id"]]} for c in cities]
    panel = [p for p in T["tariff_panel_2015_2026"] if p["city_id"] not in touched]
    for old in T["tariff_panel_2015_2026"]:
        if old["city_id"] in touched:
            row = derive_panel(cities[position[old["city_id"]]], events[old["city_id"]], reasons.get(old["city_id"], NO_ARCHIVE))
            panel.append({**row[int(old["year"]) - 2015], "_i": old["_i"]})
    for r in records:
        cid, iso = r["city_id"], r["iso3"]
        checked = (final.get(cid) or {}).get("tarih") or "2026-12-13"
        use_urban_area(r, urban_areas.get(cid))
        c = derive_city(new_city_row(r, checked), macro[iso])
        if (final.get(cid) or {}).get("release") == "3.2" and c["other_fare_local"] is None:
            if num(c["fare_local"]) == 0:
                c["missing_other_fare_reason"] = "fare_free"
            elif c["source_tier"] == "C":
                c["missing_other_fare_reason"] = "fare_page_not_readable"
            else:
                c["missing_other_fare_reason"] = "not_on_fare_page"
        c["source_id"] = sources.id(c["fare_url"], checked)
        for k in ("date_url", "other_fare_url", "population_url"):
            sources.id(c[k], checked)
        cities.append(c)
        head = {"city_id": cid, "city": c["city"], "currency": c["currency"]}
        T["affordability"].append(derive_affordability(c, series[iso], hist=past_ppp.get(iso)))
        T["demographics"].append({"city_id": cid, "city": c["city"], "area_name": r["geography_harmonized"]["aligned_boundary_name"],
                                  **{k: c[k] for k in ("population", "area_km2", "density_km2")}, "reference_year": c["population_year"],
                                  "area_type": "Kentsel alan" if c["geography"] == "UN urban area" else "İdari kent sınırı", "source_url": c["population_url"]})
        T["fares"].append({**head, "product_id": f"{cid}-01", "rider": "Tam", "amount_local": c["fare_local"], "scope": c["product_scope"],
                           "valid_from": c["valid_from"], "primary_product": 1, "source_tier": c["source_tier"], "source_id": c["source_id"],
                           "source_url": c["fare_url"], "amount_type": "listed"})
        if c["other_fare_local"] is not None:
            T["fares"].append({**T["fares"][-1], "rider": c["other_group"], "amount_local": c["other_fare_local"],
                               "source_id": sources.id(c["other_fare_url"], checked), "source_url": c["other_fare_url"]})
        own_events = [{**e, **head, "iso3": iso} for e in normalise_events(r)]
        T["history_events"] += own_events
        events[cid] = own_events
        panel += derive_panel(c, own_events)
        pair = derive_pair(c, own_events)
        if pair:
            T["history"].append(pair)
        rules = [{**x, **head, "source_id": sources.id(x["source_url"], checked)} for x in r["rules"] or []]
        T["rules"] += rules
        scenario, scenario_audit = derive_scenario(c, rules)
        T["scenarios"].append(scenario)
        T["scenario_audit"].append(scenario_audit)
        for x in r["transit_modes"]:
            available = code("status", x["status"]) == "available"
            code("mode", x["mode"])
            T["transit_modes"].append({**x, **head, "country": c["country"],
                                       "integrated_fare": flag(x["integrated_fare"]) if available else "",
                                       "transfer_right": flag(x["transfer_right"]) if available else ""})
        for x in r["rider_profiles"] or []:
            code("rider_class", x["rider_class"])
            fare = num(x["rider_fare_local"])
            T["rider_profiles"].append({**x, **head, "adult_fare_local": c["fare_local"], "is_free": flag(x["is_free"]) or "0",
                                        "discount_ratio": round(1 - fare / c["fare_local"], 6) if fare is not None and c["fare_local"] else None})
        for x in r["payment_channels"] or []:
            code("channel", x["channel"])
            T["payment_channels"].append({**x, **head})
        for x in r["special_services"] or []:
            code("service_type", x["service_type"])
            T["special_services"].append({**x, **head})
        if r["distance"]:
            d = r["distance"]
            T["distance"].append({**d, **head, "pricing_model": PRICING[d["pricing_model"]], "source_tier": d.get("source_tier") or c["source_tier"]})
        T["geography_harmonized"].append(geography_row(c, r))
        T["transit_infrastructure"].append(infrastructure_row(c, r))
        for table in ("rules", "rider_profiles", "payment_channels", "special_services", "transit_modes", "history_events"):
            for x in r[table] or []:
                sources.id(text(x.get("source_url")), checked)
        for x in (r["infrastructure"], r["geography_harmonized"], r["distance"] or {}):
            sources.id(text(x.get("source_url")), checked)
        if cid in final:
            add_evidence(c, r, final[cid], checked, log, audit)
        metadata.append({"city_id": cid, "name_tr": r["city"], "country_tr": r["country"], "name_en": r["en_name"], "country_en": r["country_en"],
                         "search_aliases": " ".join(r["search_aliases"]), "longitude": r["lon"], "latitude": r["lat"]})

    # After the new cities, so that the published S-numbers do not move.
    for m in new_economies.values():
        register_economy(sources, m)
    touched |= apply_fare_changes(T, cities, macro, series, past_ppp, events, panel, sources, log)
    add_regional_wages(T, cities, series, past_ppp, sources, log)
    add_second_fares(T, cities, sources, log)
    add_amount_checks(T, cities, panel, sources, log)
    T["cities"] = cities
    order = {c["city_id"]: i for i, c in enumerate(cities)}
    T["tariff_panel_2015_2026"] = sorted(panel, key=lambda p: (order[p["city_id"]], int(p["year"])))
    T["history_coverage_matrix"] = derive_coverage(T["tariff_panel_2015_2026"], cities)
    T["dated_institutional"] = [c for c in cities if c["review_state"] == "dated"]
    T["review_queue"] = [c for c in cities if c["review_state"] != "dated"]
    T["source_index"] = clean_source_index(sources.rows)
    T["city_metadata"] = metadata
    fields["city_metadata"] = list(metadata[0])
    present = {c["iso3"] for c in cities}
    T["macro"] = [m for m in T["macro"] if m["iso3"] in present]
    T["macro_economic_series"] = [m for m in T["macro_economic_series"] if m["iso3"] in present]
    afford = {r["city_id"]: r for r in T["affordability"]}
    schema = read_json(INPUT / "v3_1_coverage_schema.json")
    T["open_checks"] = derive_open_checks(log, cities)
    T["city_coverage"] = derive_city_coverage(cities, afford, T["tariff_panel_2015_2026"], T["open_checks"])
    T["summary_statistics"] = derive_summary(cities, afford, series)
    for sheet in schema["sheets"]:
        fields[sheet["table"]] = [field for _, field in sheet["columns"]]
    for table, column, at in (("dictionary", "definition", 1), ("dictionary_en", "definition_en", 2)):
        known = {row["field"]: row for row in T[table]}
        for k, spec in schema["fields"].items():
            if k in known:
                known[k][column] = spec[at]
            else:
                T[table].append({"field": k, column: spec[at]})
    notes, replacements, added = release_texts(cities, T["macro"], T["city_coverage"], T["open_checks"])
    for row in T["methodology"]:
        if row["topic"] in notes:
            row["note"] = notes[row["topic"]][0]
    T["methodology"] += [{"id": f"{len(T['methodology']) + i:02d}", "topic": t, "note": n} for i, (t, n) in enumerate(added, 1)]
    for table in ("attribution", "open_subset_manifest", "dictionary", "dictionary_en"):
        for row in T[table]:
            for k in fields[table]:
                for old, new in replacements:
                    row[k] = row[k].replace(old, new)
    english = {**read_json(INPUT / "v3_0_translations_en.json"), **read_json(INPUT / SECOND_FARES)["texts_en"], **read_json(INPUT / NEW_TRANSLATIONS)}
    if (INPUT / V3_2_TRANSLATIONS).exists():
        english.update(read_json(INPUT / V3_2_TRANSLATIONS))
    T["translations_en"] = [{"text": k, "text_en": v} for k, v in english.items()]
    fields["translations_en"] = ["text", "text_en"]
    return fields, T, {"notes": notes, "replacements": replacements, "added_notes": added, "schema": schema, "expired": expired, "touched": sorted(touched), "final": final, "records": records}


def add_evidence(c, r, e, checked, log, audit):
    """One log line and one independent-review line per new city."""
    patch, release = e.get("yama") or {}, e.get("release", "3.0")
    log.append({
        "city_id": c["city_id"], "field": ", ".join(patch) or "fare_local", "old_value": "", "new_value": f"{c['fare_local']} {c['currency']}",
        "issue": f"v{release}_yeni_şehir", "evidence_url": (e.get("acilan_adresler") or [c["fare_url"]])[0],
        "decision": "official_page_read" if e["kanit_turu"] == "resmi_sayfa" else "two_independent_sources",
        "status": "verified", "checked_on": checked, "worker": f"v{release}-kaynak-kontrolü", "note": e.get("not") or "",
    })
    first = num(e.get("ilk_tutar"))
    agreement = "disagree" if first is not None and first != num(c["fare_local"]) else "minor_diff" if patch else "agree"
    audit.append({
        "audit_id": f"AUD-{len(audit) + 1:02d}", "city_id": c["city_id"], "city": c["city"], "table_name": "cities.csv",
        "field_audited": "fare_local, valid_from, fare_url", "stratum": "v3_new_city",
        "primary_value": f"{text(first if first is not None else c['fare_local'])} {c['currency']}", "independent_value": f"{c['fare_local']} {c['currency']}",
        "agreement": agreement, "discrepancy_reason": ", ".join(patch), "adjudicated_value": f"{c['fare_local']} {c['currency']}",
        "apply_fix_in_v2": "", "cohens_kappa": "", "adjudication_url": c["fare_url"], "reviewer_note": e.get("alinti") or "",
    })


# ---------------------------------------------------------------- regression check on v2.2

def check():
    """Recomputes every derived column of the v2.2 cities and lists differences."""
    _, cities = read_table("cities_161")
    macro = {r["iso3"]: r for r in read_table("macro")[1]}
    series = {r["iso3"]: r for r in read_table("macro_economic_series")[1]}
    afford = {r["city_id"]: r for r in read_table("affordability")[1]}
    events = defaultdict(list)
    for e in read_table("history_events")[1]:
        events[e["city_id"]].append(e)
    panel = read_table("tariff_panel_2015_2026")[1]
    past_ppp = historical_ppp()
    differences = Counter()
    examples = {}

    def compare(table, key, old, new):
        for k, v in new.items():
            a, b = text(old.get(k)), text(v)
            if a != b:
                try:
                    same = abs(float(a) - float(b)) < 1e-6
                except ValueError:
                    same = False
                if not same:
                    differences[table, k] += 1
                    examples.setdefault((table, k), (key, a, b))

    fresh_panel = []
    for c in cities:
        cid = c["city_id"]
        compare("cities", cid, c, derive_city(dict(c), macro[c["iso3"]]))
        a = afford[cid]
        wage = None
        if a["min_wage_geo_scope"] == "city_or_subnational":
            wage = (num(a["effective_min_wage_local"]), a["min_wage_geo_scope"], a["min_wage_basis"], a["source_url_min_wage"], WORK_HOURS_PER_MONTH)
        compare("affordability", cid, a, derive_affordability(c, series[c["iso3"]], wage, past_ppp.get(c["iso3"])))
        fresh_panel += derive_panel(c, events[cid], next((p["missing_reason"] for p in panel if p["city_id"] == cid and p["missing_reason"]), ""))
    for old, new in zip(panel, fresh_panel):
        compare("panel", f"{old['city_id']} {old['year']}", old, new)
    for old, new in zip(read_table("history_coverage_matrix")[1], derive_coverage(panel, cities)):
        compare("coverage", old["year"], old, new)
    for key, n in sorted(differences.items()):
        print(f"{key[0]}.{key[1]}: {n} differences, e.g. {examples[key]}")
    print("checked", len(cities), "cities;", sum(differences.values()), "differences")


def main():
    if "--check" in sys.argv:
        return check()
    fields, tables, info = build()
    missing = [r["city_id"] for r in info["records"] if r["city_id"] not in info["final"]]
    unproven = [k for k, e in info["final"].items() if e["kanit_turu"] == "teyit_yok" or not e.get("ikinci_ucret") or (e.get("release") != "3.2" and not e.get("yan_tablo"))]
    if (missing or unproven) and "--draft" not in sys.argv:
        sys.exit(f"Not built. Without final verification: {missing}; not confirmed: {unproven}")
    for old in OUT.glob("cities_161.csv"):
        old.unlink()
    for name, rows in tables.items():
        write_table(name, fields[name], rows)
    print(len(tables["cities"]), "cities,", len(tables["macro"]), "economies,", len(info["touched"]), "existing rows updated,", len(info["expired"]), "cells with an expired link")


if __name__ == "__main__":
    main()
