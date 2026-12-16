"""data/*.csv dosyalarından sitenin kullandığı src/veri.json dosyasını üretir.

src/kaynak.json kaynaklar sayfasının, src/ceviri.json İngilizce sürümün verisidir.
Kullanım: python3 araclar/veri_hazirla.py
"""
import collections
import csv
import json
import os

DEPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
KOK = os.path.join(DEPO, "..")
if not os.path.isfile(os.path.join(KOK, "data", "cities.csv")):  # depo tek başına indirilmişse kendi data/ klasörü
    KOK = DEPO
CIKTI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "veri.json")


def oku(ad):
    with open(os.path.join(KOK, "data", ad + ".csv"), encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def sayi(v, hane=4):
    if v in ("", None):
        return None
    v = round(float(v), hane)
    return int(v) if v == int(v) else v


def link(u):
    return u if u.startswith("http") else None


def yil_once(olaylar, simdi, kesim):
    """Bir yıl önceki ücret. Arada kayıp zam olabilecek serilerde boş döner."""
    tam = sorted((o for o in olaylar if o["rider"] == "Tam" and o["effective_date"]), key=lambda o: o["effective_date"])
    once = [o for o in tam if o["effective_date"] <= kesim]
    sonra = [o for o in tam if o["effective_date"] > kesim]
    if not once and sonra and sonra[0]["prev_fare_local"]:
        once = [{"fare_local": sonra[0]["prev_fare_local"]}]
    if not once or any(o["is_consecutive_verified"] != "1" for o in sonra):
        return None
    if float((sonra or once)[-1]["fare_local"]) != float(simdi):
        return None
    return sayi(once[-1]["fare_local"])


def grupla(satirlar):
    g = collections.defaultdict(list)
    for s in satirlar:
        g[s["city_id"]].append(s)
    return g


HIZMET = {"airport": "Havalimanı", "express": "Ekspres hat", "off_peak": "Sakin saat", "night": "Gece", "peak": "Yoğun saat",
          "weekend": "Hafta sonu"}
KANAL = {"transit_card": "Ulaşım kartı", "bank_card": "Banka kartı", "single_ticket": "Tek kullanımlık bilet", "mobile_qr": "Telefonla QR",
         "cash": "Nakit"}


def alan_kaynagi():
    return next(s["terms_url"] for s in oku("attribution") if s["category"] == "Türkiye Alan")


def kaynak_yaz(sehirler, makro, altyapi, uygun, olaylar, yolcular, kurallar, kanallar, ozel, mesafe):
    liste, ulkeler, alan = [], {}, alan_kaynagi()
    for s in sehirler:
        i, gorulen, bag = s["city_id"], set(), []

        def ekle(ad, adresler):
            yeni = [u for u in dict.fromkeys(adresler) if u and link(u) and u not in gorulen]
            gorulen.update(yeni)
            if yeni:
                bag.append([ad, yeni])

        ekle("Bilet", [s["fare_url"]])
        ekle("Geçerlilik tarihi", [s["date_url"]])
        ekle("İndirimli bilet", [s["other_fare_url"]])
        ekle("Eski fiyatlar", [o["source_url"] for o in olaylar[i]])
        ekle("Yolcu hakları", [o["source_url"] for o in yolcular[i]])
        ekle("Abonman ve aktarma", [o["source_url"] for o in kurallar[i]])
        ekle("Kart ve ödeme", [o["source_url"] for o in kanallar[i]])
        ekle("Özel hatlar", [o["source_url"] for o in ozel[i]])
        ekle("Mesafeye göre ücret", [mesafe[i]["source_url"]] if i in mesafe else [])
        ekle("Hat uzunluğu ve yolcu", [altyapi[i]["source_url"]])
        ekle("Nüfus", [s["population_url"]])
        ekle("Yüzölçümü", [alan] if i[0] == "T" else [])
        liste.append([i, s["source_tier"], s["valid_from"] or None, bag])
        if s["iso3"] not in ulkeler:
            m = makro[s["iso3"]]
            ulkeler[s["iso3"]] = ["Hong Kong" if s["iso3"] == "HKG" else s["country"], [[ad, u] for ad, u in (
                ("Döviz kuru", m["fx_source_url"]), ("Enflasyon", m["cpi_source_url"]), ("Asgari ücret", uygun[i]["source_url_min_wage"]),
                ("Ortalama kazanç", m["earnings_source_url"] if m["avg_earnings_local"] else "")) if u and link(u)]]
    yol = os.path.join(os.path.dirname(CIKTI), "kaynak.json")
    with open(yol, "w", encoding="utf-8") as f:
        json.dump({"sehirler": liste, "ulkeler": list(ulkeler.values())}, f, ensure_ascii=False, separators=(",", ":"))


def ceviri_yaz(kimlik):
    ceviri = {"sehir": {s["name_tr"]: s["name_en"] for s in kimlik if s["name_tr"] != s["name_en"]},
              "ulke": {s["country_tr"]: s["country_en"] for s in kimlik},
              "metin": {s["text"]: s["text_en"] for s in oku("translations_en")}}
    with open(os.path.join(os.path.dirname(CIKTI), "ceviri.json"), "w", encoding="utf-8") as f:
        json.dump(ceviri, f, ensure_ascii=False, separators=(",", ":"))


def main():
    sehirler = oku("cities")
    kimlik = {s["city_id"]: s for s in oku("city_metadata")}
    uygun = {s["city_id"]: s for s in oku("affordability")}
    altyapi = {s["city_id"]: s for s in oku("transit_infrastructure")}
    makro = {s["iso3"]: s for s in oku("macro_economic_series")}
    senaryo = {s["city_id"]: s for s in oku("scenarios")}
    mesafe = {s["city_id"]: s for s in oku("distance")}
    urunler, olaylar, panel = grupla(oku("fares")), grupla(oku("history_events")), grupla(oku("tariff_panel_2015_2026"))
    modlar, yolcular = grupla(oku("transit_modes")), grupla(oku("rider_profiles"))
    kurallar, kanallar, ozel = grupla(oku("rules")), grupla(oku("payment_channels")), grupla(oku("special_services"))

    tr = makro["TUR"]
    tr_kur = float(tr["fx_lcu_per_usd_2026"])
    guncel = max(s["checked_on"] for s in sehirler)
    yil_once_gun = f"{int(guncel[:4]) - 1}{guncel[4:]}"

    cikti = []
    for s in sehirler:
        i, u, a = s["city_id"], uygun[s["city_id"]], altyapi[s["city_id"]]
        # Ana ölçüt uluslararası dolardır (IMF, GSYH paritesi). Parite yoksa hanehalkı tüketim paritesi kullanılır.
        his = float(s["fare_ppp"] or u["fare_hh_ppp"])
        gecersiz_ucret = "obsolete" in u["min_wage_basis"]
        dk = None if gecersiz_ucret else sayi(u["work_min_per_trip_min_wage"], 1)
        pay = None if gecersiz_ucret else sayi(u["burden_44_min_wage_pct"], 1)

        gecmis, gorulen = [], set()
        for o in sorted(olaylar[i], key=lambda o: o["effective_date"]):
            if o["rider"] == "Tam" and o["effective_date"] and o["effective_date"] not in gorulen:
                gorulen.add(o["effective_date"])
                gecmis.append([o["effective_date"], sayi(o["fare_local"])])
        if len(gecmis) < 2:
            gecmis = []
            for p in panel[i]:
                if p["fare_local"]:
                    d = p["effective_date"] or p["ref_date"]
                    if not gecmis or gecmis[-1][1] != sayi(p["fare_local"]):
                        gecmis.append([d, sayi(p["fare_local"])])
        kayit = {
            "id": i, "ad": s["city"], "ulke": s["country"], "iso": s["iso3"], "pb": s["currency"],
            "u": sayi(s["fare_local"]), "ind": sayi(s["other_fare_local"]), "indAd": s["other_group"] or None,
            "tl": round(float(u["fare_usd_fx"]) * tr_kur, 2) if s["currency"] != "TRY" else sayi(s["fare_local"]),
            "usd": sayi(u["fare_usd_fx"], 2), "his": sayi(his), "dk": dk, "pay": pay,
            "ucretNet": 1 if u["min_wage_basis"].startswith("net") else 0,
            "asgari": None if gecersiz_ucret else sayi(u["effective_min_wage_local"]),
            # Bir yerel para biriminin TL ve uluslararası dolar karşılığı. Ücretsiz şehirlerde de tanımlıdır.
            "kur": sayi(tr_kur / float(makro[s["iso3"]]["fx_lcu_per_usd_2026"]), 6),
            "par": sayi(1 / float(makro[s["iso3"]]["gdp_ppp_2026"] or makro[s["iso3"]]["household_ppp_lcu_per_intl"]), 6),
            "kapsam": s["product_scope"], "mod": s["mode"], "kademe": s["source_tier"],
            "tarih": s["valid_from"] or None, "bitis": s["valid_to_exclusive"] or None,
            "kontrol": s["checked_on"], "link": link(s["fare_url"]),
            "nufus": sayi(s["population"]), "alan": sayi(s["area_km2"]), "yog": sayi(s["density_km2"], 0), "nufusYil": s["population_year"],
            "ray": sayi(a["rail_network_km"], 1), "metro": sayi(a["metro_km"], 1), "tram": sayi(a["tram_km"], 1),
            "yolcu": sayi(a["annual_ridership"]), "yolcuYil": a["ridership_year"] or None, "tpay": sayi(a["pt_modal_share_pct"], 1),
            "enf": sayi(u["cpi_inflation_2026_pct"], 1), "gecmis": gecmis,
            "modlar": {m["mode"]: [1 if m["status"] == "available" else 0, sayi(m["adult_fare_local"])] for m in modlar[i]},
            "yolcular": [[y["rider_class"], sayi(y["rider_fare_local"]), int(y["is_free"] or 0), y["eligibility_rule"]] for y in yolcular[i]],
            "ay44": sayi(senaryo[i]["modeled_44_local"]),
            "abonman": [], "aktarma": [], "kart": [], "ozel": [], "urun": [],
        }
        # Ekonomi bölümü. Dolar değerleri ABD fiyat düzeyine göredir.
        if s["fare_ppp"]:
            kayit["sgp"] = sayi(s["fare_ppp"], 2)
            hane = float(u["fare_hh_ppp"] or 0)
            # İki parite birbirinden iki kattan fazla ayrılıyorsa (Arjantin) tüketim serisi bayattır.
            if float(s["fare_ppp"]) and 0.5 < hane / float(s["fare_ppp"]) < 2:
                kayit["sgpHane"] = sayi(hane, 2)
            if s["gdp_pc_ppp_2026"]:
                kayit["kb"] = sayi(s["gdp_pc_ppp_2026"])
                kayit["gelir"] = sayi(float(s["fare_ppp"]) / float(s["gdp_pc_ppp_2026"]) * 36500, 2)
        m = makro[s["iso3"]]
        if u["work_min_per_trip_avg_earnings"] and m["earnings_year"] >= "2024":
            kayit["kazanc"] = [sayi(u["work_min_per_trip_avg_earnings"], 1), m["earnings_year"], int(u["earnings_net_gross"] == "net")]
        kayit["yilOnce"] = yil_once(olaylar[i], s["fare_local"], yil_once_gun)
        if i in mesafe:
            kayit["km5"], kayit["km10"] = sayi(mesafe[i]["fare_5km"]), sayi(mesafe[i]["fare_10km"])
        for k in kurallar[i]:
            satir = [k["rider"], sayi(k["amount_local"]), k["window"], k["quota"], k["condition"]]
            if k["kind"].startswith("Aktarma"):
                kayit["aktarma"].append(satir)
            else:
                kayit["abonman"].append([k["kind"]] + satir)
        for k in kanallar[i]:
            kayit["kart"].append([KANAL[k["channel"]], sayi(k["fare_local"]), sayi(k["card_fee_local"]), sayi(k["refundable_deposit_local"])])
        for o in ozel[i]:
            kayit["ozel"].append([HIZMET[o["service_type"]], o["service_name"], sayi(o["fare_local"])])
        for p in urunler[i]:
            if p["primary_product"] == "0":
                kayit["urun"].append([p["scope"], p["rider"], sayi(p["amount_local"])])
        kayit["ara"] = kimlik[i]["search_aliases"]
        if i[0] == "G":
            kayit["k"] = [round(float(kimlik[i][a]), 3) for a in ("longitude", "latitude")]
        else:
            kayit["plaka"] = i[1:]
        if s["geography"] == "Administrative city":
            kayit["idari"] = 1
        cikti.append(kayit)

    veri = {"guncel": guncel, "usdtry": tr_kur, "sehirler": cikti}
    with open(CIKTI, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, separators=(",", ":"))
    kaynak_yaz(sehirler, makro, altyapi, uygun, grupla(oku("history_events")), yolcular, kurallar, kanallar, ozel, mesafe)
    ceviri_yaz(kimlik.values())
    print(len(cikti), "şehir,", os.path.getsize(CIKTI) // 1024, "KB")


main()
