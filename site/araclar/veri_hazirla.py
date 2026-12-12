"""data/*.csv dosyalarından sitenin kullandığı src/veri.json dosyasını üretir.

Kullanım: python3 araclar/veri_hazirla.py <nüfuslu-yerler.csv>
Nüfuslu yerler dosyası yalnızca koordinat içindir (Natural Earth). Verilmezse
mevcut veri.json içindeki koordinatlar korunur.
"""
import collections
import csv
import json
import os
import sys

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..")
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
    """Geçici arama yönlendirmeleri kaynak olarak gösterilmez."""
    return u if u.startswith("http") and "vertexaisearch" not in u else None


def yil_once(olaylar, simdi, kesim="2025-12-12"):
    """Bir yıl önceki ücret. Arada kayıp zam olabilecek serilerde boş döner."""
    tam = sorted((o for o in olaylar if o["rider"] == "Tam" and o["effective_date"]), key=lambda o: o["effective_date"])
    once = [o for o in tam if o["effective_date"] <= kesim]
    sonra = [o for o in tam if o["effective_date"] > kesim]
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


ADLAR = {  # Natural Earth adı, aranabilir diğer adlar
    "G01": ("London", "london"), "G02": ("Manchester", ""), "G03": ("Paris", ""), "G04": ("Berlin", ""),
    "G05": ("Hamburg", ""), "G06": ("Munich", "munich munchen"), "G07": ("Madrid", ""), "G08": ("Barcelona", "barcelona"),
    "G09": ("Rome", "rome roma"), "G10": ("Milan", "milan"), "G11": ("Amsterdam", ""), "G12": ("Brussels", "brussels bruksel"),
    "G13": ("Vienna", "vienna wien"), "G14": ("Zurich", "zurich"), "G15": ("København", "copenhagen"), "G16": ("Stockholm", "stokholm"),
    "G17": ("Oslo", ""), "G18": ("Helsinki", ""), "G19": ("Warsaw", "warsaw"), "G20": ("Prague", "prague praha"),
    "G21": ("Lisbon", "lisbon lisboa"), "G22": ("Athens", "athens"), "G23": ("Budapest", "budapest"), "G24": ("Dublin", ""),
    "G25": ("New York", "nyc"), "G26": ("Boston", ""), "G27": ("Washington, D.C.", "washington"), "G28": ("Chicago", "sikago"),
    "G29": ("San Francisco", ""), "G30": ("Los Angeles", "la"), "G31": ("Seattle", ""), "G32": ("Toronto", ""),
    "G33": ("Montréal", "montreal"), "G34": ("Vancouver", ""), "G35": ("Mexico City", "meksika"), "G36": ("São Paulo", "sao paulo"),
    "G37": ("Rio de Janeiro", ""), "G38": ("Buenos Aires", ""), "G39": ("Santiago", ""), "G40": ("Bogota", "bogota"),
    "G41": ("Lima", ""), "G42": ("Tokyo", ""), "G43": ("Osaka", ""), "G44": ("Seoul", "seoul"), "G45": ("Hong Kong", ""),
    "G46": ("Singapore", "singapore"), "G47": ("Taipei", ""), "G48": ("Beijing", "beijing"), "G49": ("Shanghai", "shanghai"),
    "G50": ("New Delhi", "yeni delhi"), "G51": ("Mumbai", "bombay"), "G52": ("Bengaluru", "bangalore"), "G53": ("Bangkok", ""),
    "G54": ("Kuala Lumpur", ""), "G55": ("Jakarta", "jakarta"), "G56": ("Manila", ""), "G57": ("Dubai", ""), "G58": ("Doha", ""),
    "G59": ("Riyadh", "riyadh"), "G60": ("Tel Aviv-Yafo", ""), "G61": ("Tbilisi", "tbilisi"), "G62": ("Baku", "baku"),
    "G63": ("Cape Town", ""), "G64": ("Johannesburg", ""), "G65": ("Cairo", "cairo"), "G66": ("Casablanca", "casablanca"),
    "G67": ("Nairobi", ""), "G68": ("Sydney", "sydney"), "G69": ("Melbourne", ""), "G70": ("Brisbane", ""), "G71": ("Perth", ""),
    "G72": ("Auckland", ""), "G73": ("Wellington", ""), "G74": ("Tunis", ""), "G75": ("Lagos", ""), "G76": ("Addis Ababa", ""),
    "G77": ("Dakar", ""), "G78": ("Accra", ""), "G79": ("Panama City", "panama"), "G80": ("Medellín", "medellin"),
}
TR_ESKI = {"T27": "antep", "T63": "urfa", "T46": "maras", "T03": "afyon", "T41": "izmit", "T54": "adapazari", "T31": "antakya",
           "T62": "dersim", "T33": "icel", "T34": "stanbul", "T48": "bodrum fethiye", "T07": "alanya"}
HIZMET = {"airport": "Havalimanı", "express": "Ekspres hat", "off_peak": "Sakin saat", "night": "Gece", "peak": "Yoğun saat",
          "weekend": "Hafta sonu"}
KANAL = {"transit_card": "Ulaşım kartı", "bank_card": "Banka kartı", "single_ticket": "Tek kullanımlık bilet", "mobile_qr": "Telefonla QR",
         "cash": "Nakit"}


def koordinatlar():
    if len(sys.argv) > 1:
        yer = {}
        with open(sys.argv[1], encoding="utf-8") as f:
            for s in csv.DictReader(f):
                for ad in (s["name"], s["nameascii"]):
                    k = (ad, s["adm0_a3"])
                    if k not in yer or float(s["pop_max"]) > yer[k][2]:
                        yer[k] = (float(s["longitude"]), float(s["latitude"]), float(s["pop_max"]))
        return yer
    return None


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


def main():
    sehirler = oku("cities_161")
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
    yer = koordinatlar()
    eski = {}
    if yer is None and os.path.exists(CIKTI):
        with open(CIKTI, encoding="utf-8") as f:
            eski = {s["id"]: s.get("k") for s in json.load(f)["sehirler"]}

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
            if 0.5 < hane / float(s["fare_ppp"]) < 2:
                kayit["sgpHane"] = sayi(hane, 2)
            if s["gdp_pc_ppp_2026"]:
                kayit["kb"] = sayi(s["gdp_pc_ppp_2026"])
                kayit["gelir"] = sayi(float(s["fare_ppp"]) / float(s["gdp_pc_ppp_2026"]) * 36500, 2)
        m = makro[s["iso3"]]
        if u["work_min_per_trip_avg_earnings"] and m["earnings_year"] >= "2024":
            kayit["kazanc"] = [sayi(u["work_min_per_trip_avg_earnings"], 1), m["earnings_year"], int(u["earnings_net_gross"] == "net")]
        kayit["yilOnce"] = yil_once(olaylar[i], s["fare_local"])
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
        if i[0] == "G":
            ne, diger = ADLAR[i]
            kayit["ara"] = (ne + " " + diger).strip()
            kayit["k"] = [round(v, 3) for v in yer[(ne, s["iso3"])][:2]] if yer else eski.get(i)
        else:
            kayit["plaka"] = i[1:]
            kayit["ara"] = TR_ESKI.get(i, "")
        cikti.append(kayit)

    veri = {"guncel": "2026-12-12", "usdtry": tr_kur, "sehirler": cikti}
    with open(CIKTI, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, separators=(",", ":"))
    kaynak_yaz(sehirler, makro, altyapi, uygun, grupla(oku("history_events")), yolcular, kurallar, kanallar, ozel, mesafe)
    print(len(cikti), "şehir,", os.path.getsize(CIKTI) // 1024, "KB")


main()
