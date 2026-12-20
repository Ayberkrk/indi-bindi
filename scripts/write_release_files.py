"""Writes the release files that sit next to data/: root copies, the fare check log and both READMEs.

    python3 scripts/write_release_files.py

Run after build_gtfa.py. Every number in the READMEs is counted from data/*.csv.
"""
import csv
import json
from collections import Counter

import build_gtfa as gtfa

ROOT, DATA, INPUT = gtfa.ROOT, gtfa.ROOT / "data", gtfa.INPUT
DAY = "2026-12-13"
CHECK = gtfa.REPO / "veri" / "tarife_kontrolleri.csv"
EARLIER = INPUT / "kontrol_v2_2"  # v2.2 checks of 12 December 2026, kept as published
FIELDS = ["checked_on", "release", "city_id", "city", "field", "result", "currency", "old_value", "new_value", "reference_year",
          "product_scope", "tier_before", "tier_after", "review_state", "valid_from", "source_url", "evidence_or_lead",
          "original_url", "note_tr"]
SHEETS = 29  # checked against the workbook by verify_gtfa.py
RESULT = {"dogru": "amount_match", "duzeltme": "corrected", "teyit_yok": "removed_unconfirmed"}


def table(name):
    with open(DATA / f"{name}.csv", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, fields, rows):
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fields, quoting=csv.QUOTE_ALL)
        w.writeheader()
        w.writerows(rows)


def plain(text):
    return (text or "").replace("—", ",").replace("–", "-")


def root_copies(cities):
    dated = (DATA / "dated_institutional.csv").read_bytes()
    for pattern in ("Ulasim_[0-9]*.csv", "Ulasim_Tarihli_*.csv"):
        for old in ROOT.glob(pattern):
            old.unlink()
    (ROOT / f"Ulasim_{len(cities)}.csv").write_bytes((DATA / "cities.csv").read_bytes())
    (ROOT / f"Ulasim_Tarihli_{len(table('dated_institutional'))}.csv").write_bytes(dated)


def check_log(cities):
    batch = {}
    for i in range(1, 7):
        for c in gtfa.read_json(INPUT / f"v3_0_batch_{i}.json"):
            batch[c["city_id"]] = c
    for e in gtfa.read_json(INPUT / "v3_0_final" / "yedek.json"):
        batch[e["kayit"]["city_id"]] = e["kayit"]
    final = {}
    for path in sorted((INPUT / "v3_0_final").glob("paket_*.json")):
        for e in gtfa.read_json(path):
            final[e["city_id"]] = e
    for e in gtfa.read_json(INPUT / "v3_0_final" / "yedek.json"):
        final[e["kayit"]["city_id"]] = e["dogrulama"]
    now = {c["city_id"]: c for c in cities}
    rows = earlier_checks()
    for cid in sorted(final, key=lambda k: int(k[1:])):
        e, b, c = final[cid], batch[cid], now.get(cid, {})
        rows.append({
            "checked_on": DAY, "release": "3.0", "city_id": cid, "city": b["city"], "field": "fare_local",
            "result": RESULT[e["sonuc"]], "currency": b["currency"], "old_value": b["fare_local"], "new_value": c.get("fare_local", ""),
            "reference_year": "2026", "product_scope": c.get("product_scope", b["product_scope"]), "tier_before": b["source_tier"],
            "tier_after": c.get("source_tier", ""), "review_state": c.get("review_state", ""), "valid_from": c.get("valid_from", ""),
            "source_url": c.get("fare_url", ""), "evidence_or_lead": " | ".join(e.get("acilan_adresler") or []),
            "original_url": b["fare_url"], "note_tr": plain(e.get("not")),
        })
    rows += later_checks(now)
    write_csv(CHECK, FIELDS, rows)
    return Counter(r["result"] for r in rows if r["release"] == "3.0")


def later_checks(now):
    """Checks of v3.1: what the log of build_gtfa adds, and the cities where no second fare was found."""
    fields = {"other_fare_local": "verified", "effective_min_wage_local": "verified"}
    rows = []

    def add(c, field, result, old, new, url, note, day, release="3.1"):
        rows.append({
            "checked_on": day, "release": release, "city_id": c["city_id"], "city": c["city"], "field": field, "result": result,
            "currency": c["currency"], "old_value": old, "new_value": new, "reference_year": "2026", "product_scope": c["product_scope"],
            "tier_before": c["source_tier"], "tier_after": c["source_tier"], "review_state": c["review_state"], "valid_from": c["valid_from"],
            "source_url": url, "evidence_or_lead": url, "original_url": c["fare_url"], "note_tr": plain(note),
        })

    for r in table("verification_log"):
        if r["issue"].startswith(("v3.1", "v3.2")):
            c = now[r["city_id"]]
            release = r["issue"][1:4]
            if r["issue"] == "v3.1_tutar_teyidi":
                result = "amount_match" if r["status"] == "verified" else "unresolved"
            else:
                result = {"v3.1_tarife_değişikliği": "tariff_change", "v3.1_kaynak_yükseltme": "source_upgraded",
                          "v3.2_kaynak_yükseltme": "source_upgraded",
                          "v3.1_yeni_şehir": "new_city", "v3.2_yeni_şehir": "new_city"}.get(
                    r["issue"], fields.get(r["field"], "corrected"))
            add(c, r["field"], result, r["old_value"], r["new_value"].removesuffix(" " + c["currency"]),
                r["evidence_url"], r["note"], r["checked_on"], release=release)
    given = gtfa.read_json(INPUT / gtfa.SECOND_FARES)
    for cid, reason in given["reasons"].items():
        add(now[cid], "other_fare_local", reason["code"], "", "", now[cid]["fare_url"], reason.get("note"), given["checked_on"])
    return rows


def earlier_checks():
    """The v2.2 source check and field corrections, in the shared layout."""
    def read(name):
        with open(EARLIER / name, encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    rows = [{
        "checked_on": r["checked_on"], "release": "2.2", "city_id": r["city_id"], "city": r["city"], "field": "fare_local",
        "result": r["result"], "currency": r["currency"], "old_value": r["fare_local"], "new_value": r["fare_local"],
        "reference_year": "2026", "product_scope": r["product_scope"], "tier_before": r["tier_before"], "tier_after": r["tier_after"],
        "review_state": r["review_state"], "valid_from": r["valid_from"], "source_url": r["fare_url"],
        "evidence_or_lead": r["evidence_or_lead"], "original_url": r["original_url"], "note_tr": plain(r["note_tr"]),
    } for r in read("tarife_kontrol_2026-12-12.csv")]
    rows += [{
        "checked_on": "2026-12-12", "release": "2.2", "city_id": r["city_id"], "city": r["city"], "field": r["field"],
        "result": r["review_status"], "currency": r["currency"], "old_value": r["old_value"], "new_value": r["documented_value"],
        "reference_year": r["reference_year"], "source_url": r["source_url"], "evidence_or_lead": r["additional_source_url"],
        "note_tr": plain(r["note_tr"]),
    } for r in read("tarife_duzeltmeleri_2026-12-12.csv")]
    return rows


def pct(a, b, tr=True):
    s = f"{100 * a / b:.1f}"
    return f"**{a}/{b} (%{s.replace('.', ',')})**" if tr else f"**{a}/{b} ({s}%)**"


def tr(v):
    return f"{v:.2f}".replace(".", ",")


def counts(cities):
    infra = table("transit_infrastructure")
    panel, coverage = table("tariff_panel_2015_2026"), table("city_coverage")
    observed = lambda y: len({p["city_id"] for p in panel if p["year"] == y and p["observation_type"] == "observed_valid_on_ref_date"})
    queue = Counter(c["review_state"] for c in table("review_queue"))
    n = len(cities)
    return {
        "n": n, "world": n - 81, "eco": len(table("macro")), "cols": len(cities[0]),
        "mode": sum(1 for c in cities if c["mode"]), "dated_from": sum(1 for c in cities if c["valid_from"]),
        "ab": sum(1 for c in cities if c["source_tier"] in ("A", "B")), "wage": sum(1 for a in table("affordability") if a["effective_min_wage_local"]),
        "local_wage": sum(1 for r in table("city_coverage") if r["income_measure"] in ("min_wage_subnational", "min_wage_sectoral")),
        "second": sum(1 for c in cities if c["other_fare_local"]),
        "dated": len(table("dated_institutional")), "queue": sum(queue.values()), "q": queue,
        "fares": len({f["product_id"] for f in table("fares")}), "amounts": len(table("fares")), "rules": len(table("rules")),
        "tests": len(table("rule_boundary_tests")), "distance": len(table("distance")), "flat": len(table("flat_fare_justifications")),
        "modes": len(table("transit_modes")), "riders": len(table("rider_profiles")), "pay": len(table("payment_channels")),
        "special": len(table("special_services")), "rule44": sum(1 for s in table("scenarios") if s["method"] != "Düz çarpım"),
        "hist": len(table("history_events")), "hist_cities": len({h["city_id"] for h in table("history_events")}),
        "panel": len(panel), "p2015": observed("2015"), "p2026": observed("2026"),
        "rail": sum(1 for r in infra if gtfa.num(r["rail_network_km"]) not in (None, 0)),
        "riders_n": sum(1 for r in infra if r["annual_ridership"]), "share": sum(1 for r in infra if r["pt_modal_share_pct"]),
        "subsidy": sum(1 for r in infra if r["operating_subsidy_local"]), "log": len(table("verification_log")),
        "audit": len(table("second_reviewer_audit")), "sheets": SHEETS,
        "balanced": sum(r["balanced_panel"] == "1" for r in coverage), "free": [c["city"] for c in cities if gtfa.num(c["fare_local"]) == 0],
        "open": sum(r["check_state"] == "open" for r in table("open_checks")), "open_cities": sum(r["open_check_topics"] != "0" for r in coverage),
        "ppp": {r["city_group"]: float(r["median"]) for r in table("summary_statistics") if r["metric"] == "fare_ppp"}, "sources": len(table("source_index")),
    }


def readme_tr(k, check):
    q = k["q"]
    return f"""# Global Transit Fare Atlas (GTFA) | sürüm {gtfa.VERSION}

Kesit günü 12 Aralık 2026 • 81 Türkiye ili, {k['world']} uluslararası şehir, {k['eco']} ekonomi. Seçim küresel nüfusu temsil etmez. Veri bir araştırma kesitidir. Bilet satın almadan önce işletmedeki son fiyatı doğrulayın.

## Nereden başlanır?

{k['sheets']} sayfalık Excel çalışma kitabı `Global Transit Fare Atlas (GTFA).xlsx` (yayımlanan kopyası `indi-bindi/veri/Global_Transit_Fare_Atlas_GTFA.xlsx`) tüm tabloları ve sözlüğü içerir. Aynı içerikteki İngilizce sürüm `Global Transit Fare Atlas (GTFA) EN.xlsx` ; iki sürümün her sayfası CSV olarak `indi-bindi/veri/csv/tr/` ve `indi-bindi/veri/csv/en/` klasörlerindedir; serbest metin notları orada Türkçe kalır ve sütun adları `_tr` ile biter. Aynı veri İndi Bindi sitesinde şehir şehir incelenebilir: https://ayberkrk.github.io/indi-bindi/

| Dosya / Grup | İçerik |
|---|---|
| `data/cities.csv` | {k['n']} şehrin seçili ana ürünü (`{k['cols']}` sütun; `{k['mode']}/{k['n']}` mod tanımlı, `{k['dated_from']}/{k['n']}` yürürlük tarihi dolu). Kök kopya `Ulasim_{k['n']}.csv`. |
| `data/city_metadata.csv`, `translations_en.csv` | Türkçe ve İngilizce adlar, arama adları, koordinatlar ve v3.0, v3.1 ve v3.2 ile eklenen metinlerin İngilizcesi. |
| `data/dated_institutional.csv` | Ana fiyatı ve yürürlük başlangıcı kurumsal kaynağa dayanan, dönem uyarısı olmayan **{k['dated']}** satır, kök kopya `Ulasim_Tarihli_{k['dated']}.csv`. |
| `data/review_queue.csv` | **{k['queue']}** satır: {q['secondary']} ikincil (`secondary`), {q['date_secondary']} haber tarihli (`date_secondary`), {q['undated']} tarihsiz (`undated`) ve {q['period']} dönemsel (`period`). |
| `data/verification_log.csv` & `data/second_reviewer_audit.csv` | Doğrulama günlüğü (`{k['log']}` kayıt) ve ikinci inceleyici denetimi (`{k['audit']}` kayıt). |
| `data/fares.csv`, `rules.csv`, `distance.csv`, `flat_fare_justifications.csv`, `rule_boundary_tests.csv` | `{k['fares']}` ürün / `{k['amounts']}` tutar, `{k['rules']}` kural (`{k['tests']}` sınır testi), `{k['distance']}` mesafe/bölge 5 ve 10 km hesap izi ve `{k['flat']}` sabit tarife gerekçesi. |
| `data/transit_modes.csv`, `rider_profiles.csv`, `payment_channels.csv`, `special_services.csv` | `{k['modes']}` ({k['n']}×4) mod matrisi, `{k['riders']}` yolcu hakkı profili (4736 sayılı Kanun dahil), `{k['pay']}` ödeme kanalı ve kart maliyeti, `{k['special']}` özel tarife. |
| `data/scenarios.csv` & `data/scenario_audit.csv` | Tüm şehirlerde 44 biniş senaryosu (`{k['rule44']}` ek kurallı) ve abonman başabaş denetimi. |
| `data/macro.csv`, `macro_economic_series.csv`, `affordability.csv` | {k['eco']} ekonomi için TÜFE, Aralık 2026 döviz kuru (`LCU/USD`), SGP, asgari ücret, kazanç ve hane geliri; şehir ödenebilirlik oranları. |
| `data/history_events.csv`, `history.csv`, `tariff_panel_2015_2026.csv`, `history_coverage_matrix.csv` | `{k['hist']}` tarihsel ücret olayı (`{k['hist_cities']}` şehir), `{k['panel']}` satırlık 2015-2026 yıllık panel ve kapsam matrisi. |
| `data/geography_harmonized.csv` & `data/transit_infrastructure.csv` | Sınır uyumu; raylı ağ (`{k['rail']}` şehir), yıllık yolcu (`{k['riders_n']}`), toplu taşıma payı (`{k['share']}`) ve işletme sübvansiyonu (`{k['subsidy']}`). |
| `data/city_coverage.csv`, `summary_statistics.csv`, `open_checks.csv` | Şehir başına veri kapsamı; Türkiye, dünya ve eşit ağırlıklı ekonomiler için ayrı özetler; hâlâ açık olan `{k['open']}` kontrol konusu (`{k['open_cities']}` şehir). |
| `data/source_index.csv`, `attribution.csv`, `open_subset_manifest.csv`, `dictionary.csv`, `dictionary_en.csv` | `{k['sources']}` kaynak adresi, yeniden kullanım koşulları, açık dağıtım manifestosu ve Türkçe/İngilizce sözlükler. |
| `indi-bindi/veri/tarife_kontrolleri.csv` | Bütün kaynak kontrolleri ve düzeltmeler tek dosyada. v3.0 son doğrulaması: {sum(check.values())} yeni şehir ({check['amount_match']} tutar eşleşti, {check['corrected']} düzeltildi, {check['removed_unconfirmed']} teyit edilemediği için çıkarıldı). |

## Kanıt, birimler ve sınırlar

CSV dosyaları UTF-8 BOM, virgül ayracı, ondalık nokta ve `YYYY-AA-GG` tarih biçimini kullanır. Boş hücre sıfır değildir; eksik nedenleri ayrı sütunlarda kodlanır. `cities.csv` ile `fares.csv` birincil (`primary_product=1`) satırlarını toplayarak aynı fiyatı iki kez saymayın. Lüksemburg ve Belgrad'da toplu taşıma ücretsizdir (`fare_local = 0`).

- **Kurumsal kapsam:** A+B kurumsal ana kaynak oranı {pct(k['ab'], k['n'])}, yürürlük tarihi dolu oranı {pct(k['dated_from'], k['n'])}, ulaşım modu tanımlılığı {pct(k['mode'], k['n'])} düzeyindedir. Resmî sayfası otomatik erişime kapalı şehirlerde ücret iki bağımsız güncel kaynakla teyit edilmiş ve `C` kademesiyle işaretlenmiştir.
- **Örneklem:** Şehirler rastgele seçilmemiştir ve 81'i Türkiye'dedir. Ortanca ücret satın alma gücüyle Türkiye'de {tr(k['ppp']['turkiye'])}, dünya şehirlerinde {tr(k['ppp']['world'])}, ekonomiler eşit ağırlıklıyken {tr(k['ppp']['economies_equal'])} dolardır. Özetlere ücretsiz şehirler girmez; hiçbir değer dünya ortalaması değildir.
- **İkinci yolcu ücreti:** {pct(k['second'], k['n'])}. Ücreti olmayan her şehirde `missing_other_fare_reason` nedeni yazar; `not_on_fare_page` ve `fare_page_not_readable` indirim olmadığı anlamına gelmez.
- **Ekonomik yorum:** Asgari ücret kapsamı {pct(k['wage'], k['n'])}; {k['local_wage']} şehirde ulusal tutar yerine bölgesel veya sektörel tutar kullanılır (`min_wage_geo_scope`). Türkiye net, diğer seriler çoğunlukla brüttür; net ve brüt oranları doğrudan sıralamayın.
- **Panel:** `tariff_panel_2015_2026.csv` içinde yalnızca `observed_valid_on_ref_date` satırları doğrudan gözlenmiş kabul edilir (2015: {k['p2015']} şehir, 2026: {k['p2026']} şehir). Zaman serisi için on iki yılı dolu {k['balanced']} şehir (`balanced_panel = 1`) kullanılmalıdır; boş yıllar tahminle doldurulmaz. Yeni şehirlerin eski yıl ücretlerinden yalnız kaynağında okunanlar yayımlanır.

## Arşiv

Önceki sürümler ile eski derleme ve makine öğrenmesi kodları proje dışında, `GTFA_Eski_Surumler` arşivinde korunur. Derleme `Arsiv_v2_2/data/` tablolarından başladığı için yalnız o klasör burada kalır. v{gtfa.VERSION} derlemesi `scripts/` altındaki betiklerle tekrarlanır. Lisans ve kaynak koşulları için `LICENSE` ve `data/attribution.csv` dosyalarına bakın.
"""


def readme_en(k, check):
    q = k["q"]
    return f"""# Global Transit Fare Atlas (GTFA) | version {gtfa.VERSION}

Cross-section date 12 December 2026 • 81 provinces of Türkiye, {k['world']} international cities, {k['eco']} economies. The selection does not represent the world population. The data is a research snapshot; confirm the current fare with the operator before buying a ticket.

## Where to start

The {k['sheets']}-sheet workbook `Global Transit Fare Atlas (GTFA).xlsx` (published copy `indi-bindi/veri/Global_Transit_Fare_Atlas_GTFA.xlsx`) holds every table and the data dictionary. An English edition with the same content is `Global Transit Fare Atlas (GTFA) EN.xlsx` (published copy `indi-bindi/veri/Global_Transit_Fare_Atlas_GTFA_EN.xlsx`), and every sheet of both editions is also published as CSV in `indi-bindi/veri/csv/tr/` and `indi-bindi/veri/csv/en/`. Free-text notes stay in Turkish there, in columns ending in `_tr`. The same data can be explored city by city on the İndi Bindi site: https://ayberkrk.github.io/indi-bindi/?lang=en

| File / group | Contents |
|---|---|
| `data/cities.csv` | Selected main product for {k['n']} cities (`{k['cols']}` columns; mode defined for `{k['mode']}/{k['n']}`, effective date for `{k['dated_from']}/{k['n']}`). Root copy `Ulasim_{k['n']}.csv`. |
| `data/city_metadata.csv`, `translations_en.csv` | Turkish and English names, search aliases, coordinates and English texts added in v3.0, v3.1 and v3.2. |
| `data/dated_institutional.csv` | **{k['dated']}** rows whose main fare and start date rest on an institutional source with no period warning; root copy `Ulasim_Tarihli_{k['dated']}.csv`. |
| `data/review_queue.csv` | **{k['queue']}** rows: {q['secondary']} `secondary`, {q['date_secondary']} `date_secondary`, {q['undated']} `undated` and {q['period']} `period`. |
| `data/verification_log.csv` & `data/second_reviewer_audit.csv` | Verification log (`{k['log']}` records) and second reviewer audit (`{k['audit']}` records). |
| `data/fares.csv`, `rules.csv`, `distance.csv`, `flat_fare_justifications.csv`, `rule_boundary_tests.csv` | `{k['fares']}` products / `{k['amounts']}` amounts, `{k['rules']}` rules (`{k['tests']}` boundary tests), `{k['distance']}` distance or zone traces at 5 and 10 km and `{k['flat']}` flat fare justifications. |
| `data/transit_modes.csv`, `rider_profiles.csv`, `payment_channels.csv`, `special_services.csv` | `{k['modes']}` ({k['n']}×4) mode matrix, `{k['riders']}` rider entitlement profiles, `{k['pay']}` payment channels and card costs, `{k['special']}` special fares. |
| `data/scenarios.csv` & `data/scenario_audit.csv` | 44-ride scenario for every city (`{k['rule44']}` with extra rules) and pass break-even audit. |
| `data/macro.csv`, `macro_economic_series.csv`, `affordability.csv` | CPI, December 2026 exchange rates (`LCU/USD`), PPP, minimum wage, earnings and household income for {k['eco']} economies; city affordability ratios. |
| `data/history_events.csv`, `history.csv`, `tariff_panel_2015_2026.csv`, `history_coverage_matrix.csv` | `{k['hist']}` historical fare events (`{k['hist_cities']}` cities), a `{k['panel']}`-row annual panel for 2015-2026 and its coverage matrix. |
| `data/geography_harmonized.csv` & `data/transit_infrastructure.csv` | Boundary alignment; rail network (`{k['rail']}` cities), annual ridership (`{k['riders_n']}`), public transport share (`{k['share']}`) and operating subsidy (`{k['subsidy']}`). |
| `data/city_coverage.csv`, `summary_statistics.csv`, `open_checks.csv` | Data coverage per city; separate summaries for Türkiye, the world and equally weighted economies; `{k['open']}` check topics still open (`{k['open_cities']}` cities). |
| `data/source_index.csv`, `attribution.csv`, `open_subset_manifest.csv`, `dictionary.csv`, `dictionary_en.csv` | `{k['sources']}` source addresses, reuse terms, open subset manifest and Turkish/English dictionaries. |
| `indi-bindi/veri/tarife_kontrolleri.csv` | Every source check and correction in one file. Final v3.0 check: {sum(check.values())} new cities ({check['amount_match']} amounts matched, {check['corrected']} corrected, {check['removed_unconfirmed']} removed because the fare could not be confirmed). |

## Evidence, units and limits

CSV files use UTF-8 with BOM, comma separators, decimal points and `YYYY-MM-DD` dates. An empty cell is not zero; reasons for missing values are coded in separate columns. Do not add `cities.csv` to the primary (`primary_product=1`) rows of `fares.csv`, or the same fare is counted twice. Public transport is free in Luxembourg and Belgrade (`fare_local = 0`).

- **Institutional coverage:** main source in tiers A or B for {pct(k['ab'], k['n'], False)}, effective date for {pct(k['dated_from'], k['n'], False)}, mode defined for {pct(k['mode'], k['n'], False)}. Where the official page blocks automated access, the fare was confirmed by two independent current sources and marked as tier `C`.
- **Sample:** the cities were not chosen at random and 81 of them are in Türkiye. The median fare at purchasing power parity is {k['ppp']['turkiye']:.2f} dollars in Türkiye, {k['ppp']['world']:.2f} in world cities and {k['ppp']['economies_equal']:.2f} with economies weighted equally. Free cities are left out of the summaries, and no figure is a world average.
- **Second rider fare:** {pct(k['second'], k['n'], False)}. Every city without one has a reason in `missing_other_fare_reason`; `not_on_fare_page` and `fare_page_not_readable` do not mean that no discount exists.
- **Economic reading:** minimum wage coverage is {pct(k['wage'], k['n'], False)}; {k['local_wage']} cities use a regional or sectoral rate instead of a national one (`min_wage_geo_scope`). Türkiye is net, most other series are gross; do not rank net and gross ratios directly.
- **Panel:** only `observed_valid_on_ref_date` rows in `tariff_panel_2015_2026.csv` count as directly observed (2015: {k['p2015']} cities, 2026: {k['p2026']} cities). For time series use the {k['balanced']} cities with all twelve years (`balanced_panel = 1`); gaps are not imputed. Past fares of new cities are published only when read in their source.

## Archive

Earlier releases and the old build and machine learning code are kept outside the project, in the `GTFA_Eski_Surumler` archive. Only `Arsiv_v2_2/` stays here, because the build starts from its tables. The v{gtfa.VERSION} build is reproduced with the scripts in `scripts/`. See `LICENSE` and `data/attribution.csv` for licence and source terms.
"""


def main():
    cities = table("cities")
    check = check_log(cities)
    k = counts(cities)
    if gtfa.REPO != ROOT:  # the repository has its own README and no root copies
        root_copies(cities)
        (ROOT / "README.md").write_text(readme_tr(k, check), encoding="utf-8")
        (ROOT / "README_EN.md").write_text(readme_en(k, check), encoding="utf-8")
    print(json.dumps({**{x: y for x, y in k.items() if x != "q"}, "check": check}, ensure_ascii=False))


if __name__ == "__main__":
    main()
