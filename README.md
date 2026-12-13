# İndi Bindi

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25134323.svg)](https://doi.org/10.5281/zenodo.25134323)

Türkiye'nin 81 ili ve dünyadan 207 şehir için toplu taşıma ücretlerini, satın alma gücü karşılaştırmalarını ve etkileşimli haritayı sunan web sitesi. Türkçe ve İngilizce kullanılabilir.

**Site:** https://ayberkrk.github.io/indi-bindi/

**Veri seti:** [Global Transit Fare Atlas (GTFA)](veri/Global_Transit_Fare_Atlas_GTFA.xlsx), sürüm 3.0 (26 sayfa, 13 Aralık 2026 kesiti). Her sütunun açıklaması, birimi ve kod değerleri dosyadaki Sözlük sayfasındadır.

*Public transport fares in 288 cities (81 provinces of Türkiye and 207 world cities), with purchasing power comparisons and an interactive map. Available in Turkish and [English](https://ayberkrk.github.io/indi-bindi/?lang=en). The full dataset, Global Transit Fare Atlas (GTFA), is in the Excel file above; the Sözlük sheet documents every column in Turkish and English.*

## Dünya geneli analiz

[Analiz sayfası](https://ayberkrk.github.io/indi-bindi/analiz.html) veri setinin tamamını grafik ve tablolarla sunar: ağırlıkları değiştirilebilen genel şehir sıralaması, ülke karşılaştırması, gelire göre yük, yolcu hakları, abonman ve aktarma, ödeme, ulaşım ağı, ücret geçmişi ve veri kalitesi. Tüm tablolar sayfada aranabilir ve CSV olarak indirilebilir.

## Klasörler

- `site/`: web sitesinin tüm kodu
- `veri/`: Excel veri seti

## Çalıştırma

```bash
cd site
npm install
npm run dev
```

## Fiyat ölçütleri

| Ölçüt | Ekonomik | Ortalama | Pahalı | Aşırı pahalı |
|---|---|---|---|---|
| Satın alma gücü (uluslararası dolar) | 1,40 altı | 1,40 ile 1,90 | 1,90 ile 2,90 | 2,90 ve üzeri |
| Çalışma süresi (dakika) | 9 altı | 9 ile 14 | 14 ile 20 | 20 ve üzeri |
| Gelire oranı (yüzde) | 1,2 altı | 1,2 ile 1,7 | 1,7 ile 2,5 | 2,5 ve üzeri |
| Döviz kuru (ABD doları) | 0,50 altı | 0,50 ile 1 | 1 ile 2 | 2 ve üzeri |

Ana ölçüt satın alma gücüdür: ücretler IMF'nin satın alma gücü paritesiyle uluslararası dolara çevrilir. Hesaplama yöntemi ve şehirlere göre kaynaklar sitedeki "Kaynaklar ve yöntem" sayfasındadır.

`site/araclar/` klasöründeki betikler sitenin veri ve harita dosyalarını üretir. Girdi olarak kullandıkları CSV tabloları depoda yer almaz.

## Atıf

Bu veri setini kullanırsanız lütfen şöyle atıf yapın:

> Korkmaz, A. (2026). *Global Transit Fare Atlas (GTFA): Public Transport Fares in 288 Cities* (Sürüm 3.0.0) [Veri seti]. Zenodo. https://doi.org/10.5281/zenodo.25134323

Bu DOI her zaman en güncel sürüme yönlendirir; yalnız 2.2.0 sürümüne atıf için https://doi.org/10.5281/zenodo.25134324 kullanılabilir. Atıf bilgileri [CITATION.cff](CITATION.cff) dosyasındadır; GitHub'daki "Cite this repository" düğmesi APA ve BibTeX biçimlerini verir. Bir şehrin ücretini kullanırken o şehrin kaynağını (Excel'deki Belge sütunu) da belirtmeniz önerilir.

*If you use this dataset, please cite it as above. Citation metadata is in [CITATION.cff](CITATION.cff).*

## Lisans

Site kodu MIT lisanslıdır. Veri derlemesi ve belgeleri [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.tr) ile paylaşılır. Tarife bilgileri ve istatistikler, belirtilen kaynakların kendi koşullarına tabidir. Harita sınırları Natural Earth (kamu malı) verisidir.

Ayberk Korkmaz, [ORCID 0009-0009-0699-090X](https://orcid.org/0009-0009-0699-090X)

## Tarife değişikliği bildir

[Şehrimin ücreti değişti](https://github.com/Ayberkrk/indi-bindi/issues/new?template=ucret.yml) formuna şehri, yeni ücreti, kaynak bağlantısını ve yürürlük tarihini yazabilirsin. Şehir sayfasından açtığında şehir adı otomatik gelir. Kaynak ve bilet türü incelendikten sonra kayıt güncellenir.

“Son kontrol” ana ücret kaynağının incelendiği günü gösterir. Tarifenin yürürlüğe girdiği tarih ve kanıt düzeyi ayrıca gösterilir. Yeni bildirimler ve site derlemeleri kontrol tarihini otomatik değiştirmez.

## 13 Aralık 2026 kaynak kontrolü (sürüm 3.0)

[Şehir bazında inceleme kaydı (CSV)](veri/tarife_kontrol_2026-12-13.csv) sürüm 3.0 için aday olan 139 yeni şehrin ana ücretini, ikinci ücretini ve yan tablolarını kapsar. Her şehirde kaynak sayfası açılıp tutar okunmuştur. Resmî sayfası otomatik erişime kapalı şehirlerde iki bağımsız güncel kaynak kullanılmış ve kanıt düzeyi `C` olarak işaretlenmiştir.

| Sonuç | Şehir | Açıklama |
|---|---:|---|
| `amount_match` | 82 | Kayıttaki tutar kaynakta okundu. |
| `corrected` | 45 | Tutar, tarih, ikinci ücret veya kaynak bağlantısı düzeltildi. |
| `removed_unconfirmed` | 12 | Ücret teyit edilemedi, şehir yayına alınmadı. |

*The v3.0 check covers the 139 candidate new cities: 82 amounts matched, 45 records were corrected and 12 cities were left out because their fare could not be confirmed.*

## 12 Aralık 2026 kaynak kontrolü

[Şehir bazında inceleme kaydı (CSV)](veri/tarife_kontrol_2026-12-12.csv) Türkiye'deki 45 ikincil fiyatı ve yurt dışındaki 80 şehri kapsar. İnceleme ana ürünle sınırlıdır. Ek ücretler, haklar ve eski yıllar için bağımsız doğrulama anlamına gelmez. Arama dizininde görülebilen kurum içerikleri de taramaya dahildir.

| Sonuç | Türkiye | Diğer | Açıklama |
|---|---:|---:|---|
| source_upgraded | 5 | 1 | Ana fiyatın kaynak kaydı değişti |
| amount_match | 0 | 69 | Tutar eşleşti. Ürünün bütün şartları ve güncelliği ayrıca incelenmeli |
| partial | 0 | 7 | Dönem, hat, ödeme biçimi veya hesap konusunda ek kontrol gerekli |
| unresolved | 40 | 3 | Aranan kurumsal tarife satırı doğrulanamadı |

Edirne, Erzincan, Kırşehir, Muğla, Aksaray ve Bangkok için kaynaklar yenilendi. Ana fiyatlar değişmedi. Edirne ve Kırşehir'de karar günleri yürürlük günü olarak kullanılmadı. Erzincan, Muğla ve Aksaray için tarihler hâlâ ikincil kaynaklı. Bangkok için işletme duyurusu fiyatı ve başlangıç gününü birlikte destekliyor.

CSV'de **fare_url** kullanılan fiyat kaynağıdır. **evidence_or_lead** yalnızca incelenen ek bağlantıdır. Dosya açılamamış, başka bir tarifeye ait veya ikincil olabilir. **original_url** önceki kaynaktır. Son kontrol tarihi, erişim denemesinin de kaydını tutar.

GitHub çalışma kopyası bu düzeltmeleri içerir. Zenodo 2.2.0 arşivi olduğu gibi korunmuştur. Düzeltmeleri kullanan çalışmalarda GitHub commit kimliğini de belirtin. Ham tabloları güncellerken CSV'de yalnızca source_upgraded satırlarını esas alın. Daha yeni tarifelerin üzerine eski kontrol sonuçlarını yazmayın.
