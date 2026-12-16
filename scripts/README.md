# Derleme ve denetim betikleri / Build and verification scripts

GTFA 3.1 bu betiklerle derlenmiş ve denetlenmiştir. Python 3.13 ve Node.js 25 ile denenmiştir; tek Python bağımlılığı `openpyxl` paketidir. Lisans: MIT.

*GTFA 3.1 was built and checked with these scripts, tested with Python 3.13 and Node.js 25. The only Python dependency is `openpyxl`. Licence: MIT.*

## Denetim / Verification

```bash
pip install openpyxl
python3 scripts/verify_gtfa.py
```

Beklenen çıktı / *Expected output:* `300 cities, 95 economies, 13044 rows, 0 errors`

Denetim iç tutarlılığı sınar (tablolar, Excel dosyaları, CSV dökümleri, site verisi); ücretin kaynaktaki tutarla aynı olduğunu göstermez. / *The check covers internal consistency of the tables, workbooks, CSV exports and website data. It does not show that a fare matches its source.*

## Yeniden hesaplama / Recomputation

```bash
python3 scripts/recompute_gtfa.py
```

Beklenen çıktının son satırı / *Last line of the expected output:* `79620 cells recomputed, 0 differences`

Hesaplanan sütunları yalnız `data/` klasöründeki tablolardan ve `input/historical_ppp.csv` dosyasından yeniden hesaplar, yayımlanan değerlerle karşılaştırır. Ek paket gerektirmez, dosya yazmaz. Ücretler, tarihler, kaynaklar ve neden kodları gözlemdir; betik bunları olduğu gibi alır. `scenarios.csv` ve `scenario_audit.csv` kapsam dışıdır.

*Recomputes the calculated columns from the tables in `data/` and from `input/historical_ppp.csv`, and compares them with the published values. It needs no extra package and writes no files. Fares, dates, sources and reason codes are observations and are taken as given. `scenarios.csv` and `scenario_audit.csv` are not covered.*

`input/historical_ppp.csv`: 55 ekonominin geçmiş yıllardaki satın alma gücü paritesi katsayıları (Dünya Bankası `PA.NUS.PPP`, Tayvan için IMF). / *Purchasing power parity conversion factors of 55 economies for earlier years (World Bank `PA.NUS.PPP`; IMF for Taiwan).*

## Betikler / Scripts

| Betik / Script | İşlev | Purpose |
|---|---|---|
| `build_gtfa.py` | 38 tabloyu derler, göstergeleri hesaplar | Builds the 38 tables and computes the indicators |
| `write_workbook.py` | Türkçe Excel dosyası | Turkish workbook |
| `write_english_edition.py`, `site_ceviri.mjs` | İngilizce Excel dosyası | English workbook |
| `export_csv.py` | Excel sayfalarının CSV dökümü | CSV export of the workbook sheets |
| `write_release_files.py` | `veri/tarife_kontrolleri.csv` | Log of source checks |
| `verify_gtfa.py` | Yayın öncesi denetim | Release check |
| `recompute_gtfa.py` | Göstergeleri yayımlanan tablolardan yeniden hesaplar | Recomputes the indicators from the published tables |

## Derleme girdileri / Build inputs

`verify_gtfa.py`, `recompute_gtfa.py` ve `export_csv.py` depodaki dosyalarla çalışır. Diğer betikler, bu depoda bulunmayan ham araştırma kayıtlarını (`input/`) ve 2.2 sürümünün ana tablolarını (`Arsiv_v2_2/data/`) da okur; hesaplama yöntemi koddan izlenebilir, ancak tabloların sıfırdan derlenmesi bu dosyaları gerektirir.

*`verify_gtfa.py`, `recompute_gtfa.py` and `export_csv.py` run with the files in this repository. The other scripts also read the raw research records (`input/`) and the version 2.2 source tables (`Arsiv_v2_2/data/`), which are not included here. The calculations can be followed in the code, but rebuilding the tables from scratch requires those files.*
