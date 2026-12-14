"""Bölge haritası henüz üretilmemiş ülkeler için public/geo/dunya.json içindeki ülke sınırından tek bölgeli harita yazar.

harita_hazirla.sh çalıştırıldığında bu dosyaların yerini ayrıntılı bölge haritaları alır.
Kullanım: python3 araclar/ulke_siniri.py
"""
import json
import os

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
GEO = os.path.join(SITE, "public", "geo")


def yaylar(a, gorulen):
    """Yay numaralarını yeni sırasıyla verir. Eksi numara ters yönde okunan yaydır."""
    if isinstance(a, list):
        return [yaylar(x, gorulen) for x in a]
    n = gorulen.setdefault(a if a >= 0 else ~a, len(gorulen))
    return n if a >= 0 else ~n


def main():
    with open(os.path.join(SITE, "src", "veri.json"), encoding="utf-8") as f:
        ulkeler = {s["iso"]: s["ulke"] for s in json.load(f)["sehirler"]}
    with open(os.path.join(GEO, "dunya.json"), encoding="utf-8") as f:
        dunya = json.load(f)
    sinir = {g["id"]: g for g in next(iter(dunya["objects"].values()))["geometries"]}
    for iso, ad in sorted(ulkeler.items()):
        hedef = os.path.join(GEO, iso + ".json")
        if os.path.exists(hedef):
            continue
        gorulen = {}
        bolge = {"type": sinir[iso]["type"], "arcs": yaylar(sinir[iso]["arcs"], gorulen), "properties": {"id": iso, "ad": ad}}
        harita = {"type": "Topology", "arcs": [dunya["arcs"][n] for n in gorulen], "transform": dunya["transform"],
                  "objects": {"il": {"type": "GeometryCollection", "geometries": [bolge]}}}
        with open(hedef, "w", encoding="utf-8") as f:
            json.dump(harita, f, separators=(",", ":"))
        print(iso, "ülke sınırı yazıldı")


main()
