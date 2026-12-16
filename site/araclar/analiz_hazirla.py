"""data/*.csv dosyalarından analiz sayfasının verisini üretir.

src/analiz.json grafiklerin, public/tablolar/*.json sayfadaki tam tabloların kaynağıdır.
Kullanım: python3 araclar/analiz_hazirla.py
"""
import collections
import csv
import json
import os
import re

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
KOK = os.path.join(SITE, "..", "..", "data")
if not os.path.isfile(os.path.join(KOK, "cities.csv")):  # depo tek başına indirilmişse kendi data/ klasörü
    KOK = os.path.join(SITE, "..", "data")


def oku(ad):
    with open(os.path.join(KOK, ad + ".csv"), encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def sayi(v, hane=4):
    try:
        v = round(float(v), hane)
    except (TypeError, ValueError):
        return None
    return int(v) if v == int(v) else v


def metin(v):
    v = (v or "").replace(" • ", ", ").replace("•", ",")
    return re.sub(r"\s+", " ", re.sub(r"[–—]", "-", v)).strip() or None


def grupla(satirlar):
    g = collections.defaultdict(list)
    for s in satirlar:
        g[s["city_id"]].append(s)
    return g


def yaz(yol, veri):
    yol = os.path.join(SITE, yol)
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(yol)


# Tablo tanımı: ad, kaynak CSV, sütunlar. Sütun türleri: s sayı, m metin, k kod, t tarih, y yüzde, o oran, u bağlantı, e evet/hayır;
# p kapsam, d süre ve h hak kuralı İngilizcede çevrildiği için ham yazılır
TABLOLAR = [
    ("ucretler", "fares", [("rider", "k"), ("amount_local", "s"), ("currency", "m"), ("scope", "p"), ("valid_from", "t"), ("primary_product", "e"), ("source_tier", "m")]),
    ("odenebilirlik", "affordability", [("currency", "m"), ("fare_local", "s"), ("fare_usd_fx", "s"), ("fare_gdp_ppp_2026", "s"), ("fare_hh_ppp", "s"), ("burden_44_min_wage_pct", "y"), ("work_min_per_trip_min_wage", "s"), ("burden_44_avg_earnings_pct", "y"), ("work_min_per_trip_avg_earnings", "s"), ("burden_44_household_pct", "y"), ("cpi_inflation_2026_pct", "y")]),
    ("senaryo", "scenario_audit", [("currency", "m"), ("gross_44_local", "s"), ("modeled_44_local", "s"), ("savings_local", "s"), ("lowest_tam_pass_local", "s"), ("breakeven_rides", "s"), ("card_acquisition_local", "s"), ("first_month_44_local", "s"), ("rule_availability", "k")]),
    ("aylik", "scenarios", [("currency", "m"), ("gross_44_local", "s"), ("modeled_44_local", "s"), ("savings_local", "s"), ("method", "k"), ("condition", "m"), ("rule_url", "u")]),
    ("kurallar", "rules", [("kind", "k"), ("rider", "k"), ("amount_local", "s"), ("currency", "m"), ("window", "d"), ("quota", "m"), ("condition", "m"), ("source_url", "u")]),
    ("haklar", "rider_profiles", [("rider_class", "k"), ("adult_fare_local", "s"), ("rider_fare_local", "s"), ("currency", "m"), ("discount_ratio", "o"), ("is_free", "e"), ("eligibility_rule", "h"), ("residency_or_age_req", "m"), ("companion_rule", "m"), ("source_url", "u")]),
    ("modlar", "transit_modes", [("mode", "k"), ("status", "k"), ("operator", "m"), ("integrated_fare", "e"), ("transfer_right", "e"), ("adult_fare_local", "s"), ("currency", "m"), ("source_url", "u")]),
    ("altyapi", "transit_infrastructure", [("rail_network_km", "s"), ("metro_km", "s"), ("tram_km", "s"), ("bus_routes_count", "s"), ("active_stops_stations_count", "s"), ("annual_ridership", "s"), ("ridership_year", "m"), ("trips_per_capita_year", "s"), ("pt_modal_share_pct", "y"), ("modal_share_year", "m"), ("operator_type", "k"), ("subsidy_per_trip_local", "s"), ("subsidy_currency", "m"), ("source_url", "u")]),
    ("odeme", "payment_channels", [("channel", "k"), ("fare_local", "s"), ("currency", "m"), ("card_fee_local", "s"), ("refundable_deposit_local", "s"), ("initial_load_local", "s"), ("renewal_fee_local", "s"), ("first_day_extra_local", "s"), ("source_url", "u")]),
    ("ozel", "special_services", [("service_type", "k"), ("service_name", "m"), ("fare_local", "s"), ("currency", "m"), ("condition", "m"), ("source_url", "u")]),
    ("mesafe", "distance", [("mode", "k"), ("pricing_model", "k"), ("fare_5km", "s"), ("fare_10km", "s"), ("currency", "m"), ("example_5km", "m"), ("example_10km", "m"), ("calculation_trace", "m"), ("source_tier", "m"), ("source_url", "u")]),
    ("sabit", "flat_fare_justifications", [("mode", "m"), ("flat_fare_local", "s"), ("currency", "m"), ("justification", "m")]),
    ("gecmis", "history", [("currency", "m"), ("earlier_start", "t"), ("earlier_fare", "s"), ("later_start", "t"), ("later_fare", "s"), ("change_ratio", "o"), ("later_url", "u")]),
    ("olaylar", "history_events", [("mode", "k"), ("effective_date", "t"), ("prev_fare_local", "s"), ("fare_local", "s"), ("currency", "m"), ("change_ratio", "o"), ("is_consecutive_verified", "e"), ("source_tier", "m"), ("source_url", "u")]),
    ("nufus", "geography_harmonized", [("primary_population", "s"), ("primary_area_km2", "s"), ("primary_density_km2", "s"), ("primary_year", "m"), ("aligned_boundary_name", "m"), ("aligned_population", "s"), ("aligned_area_km2", "s"), ("aligned_density_km2", "s"), ("transit_service_area_name", "m"), ("transit_service_area_pop", "s")]),
    ("durum", "cities", [("source_tier", "m"), ("review_state", "k"), ("date_evidence", "k"), ("valid_from", "t"), ("valid_to_exclusive", "t"), ("basis", "k"), ("payment", "m"), ("fare_url", "u")]),
    ("testler", "rule_boundary_tests", [("rule_category", "k"), ("limit_value", "m"), ("test_before_limit", "m"), ("test_after_limit", "m")]),
    ("dogrulama", "verification_log", [("field", "m"), ("old_value", "m"), ("new_value", "m"), ("status", "k"), ("decision", "m"), ("evidence_url", "u")]),
    ("ikinci", "second_reviewer_audit", [("field_audited", "m"), ("primary_value", "m"), ("independent_value", "m"), ("agreement", "k"), ("adjudicated_value", "m"), ("discrepancy_reason", "m")]),
    ("kapsam", "history_coverage_matrix", [("year", "m"), ("cities_observed", "tam"), ("cities_carried_forward", "tam"), ("cities_missing", "tam"), ("economies_observed", "tam"), ("tr_observed", "tam"), ("global_observed", "tam"), ("observed_share_pct", "y"), ("mean_pop_observed", "tam"), ("mean_pop_missing", "tam"), ("survivorship_pop_ratio", "s")]),
    ("sehirkapsam", "city_coverage", [("iso3", "m"), ("is_fare_free", "e"), ("has_second_fare", "e"), ("missing_other_fare_reason", "k"), ("income_measure", "k"), ("panel_years_observed", "tam"), ("panel_years_carried", "tam"), ("panel_years_missing", "tam"), ("panel_first_year", "m"), ("balanced_panel", "e"), ("open_check_topics", "tam")]),
    ("ozet", "summary_statistics", [("city_group", "k"), ("metric", "k"), ("cities_used", "tam"), ("economies_used", "tam"), ("free_cities_excluded", "tam"), ("cities_without_data", "tam"), ("median", "s"), ("mean", "s"), ("p25", "s"), ("p75", "s")]),
    ("acik", "open_checks", [("check_topic", "k"), ("check_state", "k"), ("unresolved_records", "tam"), ("last_checked_on", "t"), ("last_note", "m"), ("last_evidence_url", "u")]),
    ("kaynaklar", "source_index", [("source_id", "m"), ("domain", "m"), ("checked_on", "t"), ("source_url", "u")]),
    ("dagitim", "open_subset_manifest", [("artifact_or_source", "m"), ("category", "m"), ("license_or_terms", "m"), ("redistributable_in_open_mirror", "k"), ("coverage_impact_note", "m")]),
    ("ekkanit", "extra_evidence", [("note", "m"), ("source_url", "u")]),
    ("atif", "attribution", [("category", "m"), ("source", "m"), ("citation_text", "m"), ("note", "m"), ("terms_url", "u")]),
    ("yontem", "methodology", [("topic", "m"), ("note", "m")]),
]


def hucre(s, alan, tur):
    v = s.get(alan)
    if tur in ("s", "y", "o", "tam"):
        return sayi(v)
    if tur == "e":
        return {"1": 1, "0": 0}.get(v)
    if tur == "u":
        return v if v and v.startswith("http") else None
    if tur in "pdh":
        return v or None
    return metin(v)


def tablolar():
    ozet = {}
    for ad, dosya, sutun in TABLOLAR:
        satirlar = oku(dosya)
        sehirli = "city_id" in satirlar[0]
        for a, _ in sutun:
            assert a in satirlar[0], (dosya, a)
        d = [([s["city_id"]] if sehirli else []) + [hucre(s, a, t) for a, t in sutun] for s in satirlar]
        boyut = yaz(f"public/tablolar/{ad}.json", {"sehir": int(sehirli), "sutun": [[a, t] for a, t in sutun], "satir": d})
        ozet[ad] = [len(d), boyut // 1024]
    panel = grupla(oku("tariff_panel_2015_2026"))
    yillar = [str(y) for y in range(2015, 2027)]
    d = []
    for i, p in panel.items():
        y = {s["year"]: sayi(s["fare_local"]) for s in p}
        d.append([i, p[0]["currency"]] + [y[k] for k in yillar])
    yaz("public/tablolar/panel.json", {"sehir": 1, "sutun": [["currency", "m"]] + [[y, "s"] for y in yillar], "satir": d})
    ozet["panel"] = [len(d), 0]
    makro = {s["iso3"]: s for s in oku("macro")}
    alan = [("currency", "m"), ("fx_lcu_per_usd_2026", "s"), ("gdp_ppp_2026", "s"), ("household_ppp_lcu_per_intl", "s"), ("gdp_pc_ppp_2026", "s"), ("cpi_inflation_2025_pct", "y"), ("cpi_inflation_2026_pct", "y"), ("wage_local", "s"), ("wage_status", "k"), ("avg_earnings_local", "s"), ("median_earnings_local", "s"), ("earnings_year", "m"), ("household_disp_monthly_local", "s"), ("hh_year", "m")]
    d = [[s["country"]] + [hucre({**makro[s["iso3"]], **s}, a, t) for a, t in alan] for s in oku("macro_economic_series")]
    yaz("public/tablolar/ekonomi.json", {"sehir": 0, "sutun": [["country", "ulke"]] + [list(x) for x in alan], "satir": d})
    ozet["ekonomi"] = [len(d), 0]
    en = {s["field"]: s["definition_en"] for s in oku("dictionary_en")}
    d = [[s["field"], metin(s["definition"]), metin(en.get(s["field"]))] for s in oku("dictionary")]
    yaz("public/tablolar/sozluk.json", {"sehir": 0, "sutun": [["field", "m"], ["definition", "m"], ["definition_en", "m"]], "satir": d})
    ozet["sozluk"] = [len(d), 0]
    return ozet


def main():
    sehirler = oku("cities")
    uygun = {s["city_id"]: s for s in oku("affordability")}
    alt = {s["city_id"]: s for s in oku("transit_infrastructure")}
    cog = {s["city_id"]: s for s in oku("geography_harmonized")}
    sen = {s["city_id"]: s for s in oku("scenario_audit")}
    seri = {s["iso3"]: s for s in oku("macro_economic_series")}
    makro = {s["iso3"]: s for s in oku("macro")}
    panel, modlar = grupla(oku("tariff_panel_2015_2026")), grupla(oku("transit_modes"))
    haklar = grupla(oku("rider_profiles"))

    sehir = {}
    for s in sehirler:
        i, u, a, e = s["city_id"], uygun[s["city_id"]], alt[s["city_id"]], seri[s["iso3"]]
        # Eski kazanç ve gelir verileri güncel ücretle karşılaştırılmaz.
        yeni_kazanc, yeni_hane = (e["earnings_year"] or "0") >= "2024", (e["hh_year"] or "0") >= "2023"
        m = {"esas": s["basis"], "isletme": a["operator_type"],
             "yog": sayi(cog[i]["aligned_density_km2"], 0), "cekirdek": sayi(cog[i]["aligned_population"]),
             "payOrt": sayi(u["burden_44_avg_earnings_pct"], 2) if yeni_kazanc else None, "payHane": sayi(u["burden_44_household_pct"], 2) if yeni_hane else None,
             "kisi": sayi(a["trips_per_capita_year"], 1),
             "entegre": [sum(x["integrated_fare"] == "1" for x in modlar[i]), sum(x["transfer_right"] == "1" for x in modlar[i]), sum(x["status"] == "available" for x in modlar[i])],
             "hak": {h["rider_class"]: 1 if h["is_free"] == "1" else sayi(h["discount_ratio"]) for h in haklar[i]},
             "panel": [sayi(p["fare_local"]) for p in sorted(panel[i], key=lambda p: p["year"])]}
        if sen[i]["breakeven_rides"]:
            m["basabas"] = sayi(sen[i]["breakeven_rides"])
        if a["subsidy_per_trip_local"] and float(a["subsidy_per_trip_local"]) > 0:
            m["destek"] = sayi(float(a["subsidy_per_trip_local"]) / next(float(x["fx_lcu_per_usd_2026"]) for x in seri.values() if x["currency"] == a["subsidy_currency"]), 2)
        sehir[i] = {k: v for k, v in m.items() if v not in (None, {}, "")}

    ulke = {}
    for iso, e in seri.items():
        kur, sgp = float(e["fx_lcu_per_usd_2026"]), sayi(e["gdp_ppp_2026"])
        bol = lambda v: sayi(float(v) / sgp, 0) if v and sgp else None
        ulke[iso] = {"enf25": sayi(e["cpi_inflation_2025_pct"]), "enf26": sayi(e["cpi_inflation_2026_pct"]),
                     "fiyat": sayi(sgp / kur * 100, 1) if sgp else None, "kb": sayi(makro[iso]["gdp_pc_ppp_2026"]),
                     "asgari": bol(makro[iso]["wage_local"]) if "obsolete" not in makro[iso]["wage_basis"] else None, "ortalama": bol(e["avg_earnings_local"]) if (e["earnings_year"] or "0") >= "2024" else None,
                     "hane": bol(e["household_disp_monthly_local"]) if (e["hh_year"] or "0") >= "2023" else None}

    tip = collections.Counter()
    for p in (p for l in panel.values() for p in l):
        ne = {"observed_valid_on_ref_date": "gozlem", "carried_forward_derived": "tasinan"}.get(p["observation_type"], "eksik")
        tip[(p["year"], ne if ne != "gozlem" else ("tr" if p["city_id"][0] == "T" else "dunya"))] += 1
    kapsam = [[y] + [tip[(str(y), k)] for k in ("tr", "dunya", "tasinan", "eksik")] for y in range(2015, 2027)]

    acik = oku("open_checks")
    konular = list(dict.fromkeys(s["check_topic"] for s in acik))
    sehir_kapsam = oku("city_coverage")
    dog = collections.Counter(s["status"] for s in oku("verification_log"))
    kaynak = oku("source_index")
    alanlar = collections.Counter(re.sub(r"^www\.", "", s["domain"]) for s in kaynak)
    kalite = {
        "kademe": [[k, sum(s["source_tier"] == k and s["city_id"][0] == "T" for s in sehirler), sum(s["source_tier"] == k and s["city_id"][0] == "G" for s in sehirler)] for k in "ABC"],
        "tarih": dict(collections.Counter(s["review_state"] for s in sehirler)),
        "dogrulama": [dog["verified"], dog["checked_unresolved"]],
        "ikinci": [sum(s["agreement"] == k for s in oku("second_reviewer_audit")) for k in ("agree", "minor_diff", "disagree")],
        "acik": [[k] + [sum(s["check_topic"] == k and s["check_state"] == d for s in acik) for d in ("open", "closed")] for k in konular],
        "acikSehir": sum(s["open_check_topics"] != "0" for s in sehir_kapsam),
        "kaynak": [len(kaynak), sum(alanlar.values()), len(alanlar)], "alan": alanlar.most_common(12),
    }
    # Her ulaşım türü için şehir sayıları: ortak bilet, ayrı bilet, şehirdeki tek tür, hizmet yok
    tek = {i for i, m in modlar.items() if sum(x["status"] == "available" for x in m) == 1}
    mod = {}
    for k in ("bus", "metro", "tram", "ferry"):
        for bolge in "TG":
            l = [x for i, m in modlar.items() if i[0] == bolge for x in m if x["mode"] == k]
            var = [x for x in l if x["status"] == "available"]
            cok = [x["integrated_fare"] for x in var if x["city_id"] not in tek]
            assert set(cok) <= {"0", "1"}
            mod[k + bolge] = [cok.count("1"), cok.count("0"), len(var) - len(cok), len(l) - len(var)]
    grup = {s["city_group"]: s for s in oku("summary_statistics") if s["metric"] == "fare_ppp"}
    ortanca = [[k, sayi(s["median"]), sayi(s["p25"]), sayi(s["p75"]), int(s["cities_used"]), int(s["economies_used"])] for k, s in grup.items()]
    asgari = {d: [sum(s["wage_status"] == d for s in sehirler), sum(m["wage_status"] == d for m in makro.values())]
              for d in ("no_statutory_min_wage", "subnational_only")}
    tam = {"dengeli": sum(s["balanced_panel"] == "1" for s in sehir_kapsam), "gozlem": sum(s["panel_years_observed"] == "12" for s in sehir_kapsam)}
    ozet = tablolar()
    b = yaz("src/analiz.json", {"sehir": sehir, "ulke": ulke, "kapsam": kapsam, "kalite": kalite, "ortanca": ortanca, "asgari": asgari, "panel": tam, "mod": mod, "tablo": {k: v[0] for k, v in ozet.items()}})
    print(len(sehir), "şehir,", b // 1024, "KB;", ozet)


main()
