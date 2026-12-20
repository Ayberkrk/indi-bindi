# GTFA ana tabloları / GTFA source tables

Bu klasörde GTFA 3.2'nin (GTFA 2027 baskısı, yayımlanmadı) 39 ana tablosu vardır. `veri/` klasöründeki Excel dosyaları ve sitenin verisi bu tablolardan üretilir. Dosyalar UTF-8 (BOM) kodludur, ondalık ayırıcı noktadır, boş hücre "bilinmiyor" veya "uygulanmaz" demektir, sıfır demek değildir.

*These are the 39 source tables of GTFA 3.2 (GTFA 2027 edition, not yet released). The workbooks in `veri/` and the website data are built from them. Files are UTF-8 with BOM and use a decimal point. An empty cell means unknown or not applicable, never zero.*

**Anahtarlar / Keys:** `city_id` (şehir / city), `iso3` (ekonomi / economy), `source_id` (`source_index.csv`).

**Sütun açıklamaları / Column definitions:** `dictionary.csv` (TR), `dictionary_en.csv` (EN), `veri/csv/en/dictionary.csv`. Bu üç dosyada bulunmayan sütunlar aşağıdadır. / *Columns not covered by these three files are listed below.*

| Tablo / Table | Sütun / Column | Açıklama | Definition |
|---|---|---|---|
| `city_metadata` | `name_tr`, `country_tr` | Şehir ve ülkenin Türkçe adı | City and country name in Turkish |
| `city_metadata` | `name_en`, `country_en` | Şehir ve ülkenin İngilizce adı | City and country name in English |
| `city_metadata` | `search_aliases` | Sitedeki aramada kullanılan diğer adlar | Other names used by the site search |
| `city_metadata` | `longitude`, `latitude` | Dünya şehirlerinin koordinatı, ondalık derece; Türkiye illerinde boş | Coordinates of world cities in decimal degrees; empty for the provinces of Türkiye |
| `flat_fare_justifications` | `flat_fare_local` | Sabit tek biniş ücreti, yerel para | Flat single fare, local currency |
| `flat_fare_justifications` | `fare_5km_local`, `fare_10km_local` | 5 ve 10 km yolculuğun ücreti, yerel para | Fare for a 5 km and a 10 km trip, local currency |
| `flat_fare_justifications` | `justification` | Ücretin mesafeye neden bağlı olmadığı (Türkçe) | Why the fare does not depend on distance (in Turkish) |
| `history_coverage_matrix` | `cities_observed` | Referans gününde geçerli ücreti belgelenen şehir sayısı | Cities with a documented fare valid on the reference day |
| `history_coverage_matrix` | `cities_carried_forward` | Önceki belgeli ücreti taşınan şehir sayısı | Cities whose earlier documented fare is carried forward |
| `history_coverage_matrix` | `cities_missing` | O yıl için ücreti bulunmayan şehir sayısı | Cities with no fare for that year |
| `history_coverage_matrix` | `economies_observed`, `tr_observed`, `global_observed` | Belgelenen ekonomi, Türkiye ili ve dünya şehri sayısı | Observed economies, provinces of Türkiye and world cities |
| `history_coverage_matrix` | `observed_share_pct` | Belgelenen şehirlerin tüm şehirlere oranı, yüzde | Observed cities as a share of all cities, per cent |
| `history_coverage_matrix` | `mean_pop_observed`, `mean_pop_missing` | Belgelenen ve eksik şehirlerin ortalama nüfusu | Mean population of observed and of missing cities |
| `rule_boundary_tests` | `test_id`, `rule_id` | Test ve sınanan kuralın kimliği | Identifier of the test and of the rule tested |
| `rule_boundary_tests` | `rule_category` | Kural türü: aktarma süresi, aktarma sayısı, günlük tavan vb. | Rule type: transfer window, transfer count, daily cap and others |
| `rule_boundary_tests` | `limit_value` | Kuralın sınır değeri | Limit set by the rule |
| `rule_boundary_tests` | `test_before_limit`, `test_after_limit` | Sınırın hemen öncesi ve sonrası için senaryo ve beklenen sonuç | Scenario and expected result just before and just after the limit |
| `scenario_audit` | `modeled_in_v1_1` | 1: aylık maliyeti bir kuralla modellenen şehir, 0: diğerleri | 1 if the monthly cost was modelled with a fare rule, otherwise 0 |
| `scenario_audit` | `calendar_check_status` | Kuralın 22 gün ve 44 binişlik takvimle kontrol durumu | Status of the check against a calendar of 22 days and 44 rides |
| `scenario_audit` | `audit_note` | Kontrol notu (Türkçe) | Audit note (in Turkish) |
| `scenarios` | `method` | Aylık tutarın hesaplama yolu (`Düz çarpım`: 44 × tek biniş) | How the monthly amount is calculated (`Düz çarpım`: 44 × single fare) |
| `scenarios`, `scenario_audit` | `rule_url` | Ücretin veya kuralın kaynak adresi | Source address of the fare or rule |
| `second_reviewer_audit` | `audit_id` | İkinci okuma kaydının kimliği | Identifier of the second-reading record |
| `second_reviewer_audit` | `table_name`, `field_audited` | Okunan tablo ve alanlar; `cities_161.csv` bugünkü `cities.csv` tablosunun eski adıdır | Table and fields read; `cities_161.csv` is the former name of `cities.csv` |
| `second_reviewer_audit` | `stratum` | Kaydın seçildiği grup | Group from which the record was selected |
| `second_reviewer_audit` | `primary_value`, `independent_value`, `adjudicated_value` | İlk değer, ikinci okumadaki değer ve karara bağlanan değer | First value, value found in the second reading and value decided on |
| `second_reviewer_audit` | `discrepancy_reason` | Farkın nedeni | Reason for the difference |
| `second_reviewer_audit` | `apply_fix_in_v2` | 1: düzeltme 2.0 sürümünde uygulandı, 0: gerekmedi; sonraki kayıtlarda boş | 1 if a fix was applied in version 2.0, 0 if not needed; empty for later records |
| `second_reviewer_audit` | `cohens_kappa` | Adına karşın üç sınıflı Brennan-Prediger katsayısıdır; yalnız 2.0 sürümündeki 45 kayıt için | Despite its name, the three-class Brennan-Prediger coefficient; only for the 45 records of version 2.0 |
| `second_reviewer_audit` | `adjudication_url`, `reviewer_note` | Kararın kaynağı ve okuma notu | Source of the decision and note on the reading |
| `transit_infrastructure` | `transfer_hubs_count` | Kaynakta verilen aktarma merkezi sayısı; çoğu şehirde boş | Number of transfer hubs given in the source; empty for most cities |
| `translations_en` | `text`, `text_en` | Tablolardaki Türkçe metin ve İngilizce karşılığı | Turkish text used in the tables and its English translation |

Lisans ve kaynak koşulları / *Licence and source terms*: `attribution.csv`, `open_subset_manifest.csv`.
