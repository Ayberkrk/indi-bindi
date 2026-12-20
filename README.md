# İndi Bindi

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25134323.svg)](https://doi.org/10.5281/zenodo.25134323)
[![Hugging Face veri seti](https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-veri%20seti-yellow)](https://huggingface.co/datasets/Ayberkkr/global-transit-fare-atlas)
[![Hugging Face Space](https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-Space-blue)](https://huggingface.co/spaces/Ayberkkr/indi-bindi)

Türkiye'nin 81 ili ve dünyadan 401 şehir için toplu taşıma ücretlerini, satın alma gücü karşılaştırmalarını ve etkileşimli haritayı sunan web sitesi. Türkçe ve İngilizce kullanılabilir.

**Site:** https://ayberkrk.github.io/indi-bindi/

**Veri seti:** [Global Transit Fare Atlas (GTFA)](veri/Global_Transit_Fare_Atlas_GTFA.xlsx), sürüm 3.2 (GTFA 2027 baskısı; 20 Ocak 2027'de Zenodo'da yayımlanacak, şimdiye kadar yayımlanan son sürüm 3.1.3). İngilizce sürümü: [Global_Transit_Fare_Atlas_GTFA_EN.xlsx](veri/Global_Transit_Fare_Atlas_GTFA_EN.xlsx). Her iki sürümün sayfaları CSV olarak da var: [veri/csv/tr](veri/csv/tr), [veri/csv/en](veri/csv/en) (29 sayfa, 12 Aralık 2026 kesiti). Excel'in üretildiği 39 ana tablo [data](data) klasöründedir; ikinci okuma kayıtları, aylık maliyet senaryoları ve şehir koordinatları, asgari ücretin brüt ve net karşılıkları gibi Excel'de bulunmayan tabloları da içerir. Her sütunun açıklaması, birimi ve kod değerleri dosyadaki Sözlük sayfasındadır. Veri setinin 3.1 sürümü Hugging Face'te de yayımlanmıştır: [Ayberkkr/global-transit-fare-atlas](https://huggingface.co/datasets/Ayberkkr/global-transit-fare-atlas) (her tablo `datasets` kitaplığıyla ayrı yüklenebilir); site de [Hugging Face Spaces](https://huggingface.co/spaces/Ayberkkr/indi-bindi) üzerinde açılabilir.

*Public transport fares in 482 cities (81 provinces of Türkiye and 401 world cities, 115 economies), with purchasing power comparisons and an interactive map. Available in Turkish and [English](https://ayberkrk.github.io/indi-bindi/?lang=en). The full dataset, Global Transit Fare Atlas (GTFA), is in the Excel file above (version 3.2, the GTFA 2027 edition, to be released on Zenodo on 20 January 2027; the latest released version is 3.1.3), with an [English edition](veri/Global_Transit_Fare_Atlas_GTFA_EN.xlsx); the Sözlük sheet documents every column in Turkish and English. The 39 source tables behind the workbook are in [data](data). Version 3.1 of the dataset is also on [Hugging Face](https://huggingface.co/datasets/Ayberkkr/global-transit-fare-atlas), and the site runs on [Hugging Face Spaces](https://huggingface.co/spaces/Ayberkkr/indi-bindi).*

## Dünya geneli analiz

[Analiz sayfası](https://ayberkrk.github.io/indi-bindi/analiz.html) veri setinin tamamını grafik ve tablolarla sunar: ağırlıkları değiştirilebilen genel şehir sıralaması, ülke karşılaştırması, gelire göre yük, yolcu hakları, abonman ve aktarma, ödeme, ulaşım ağı, ücret geçmişi ve veri kalitesi. Tüm tablolar sayfada aranabilir ve CSV olarak indirilebilir.

## Klasörler

- `site/`: web sitesinin tüm kodu
- `data/`: veri setinin 39 ana tablosu (CSV); sütun açıklamaları için [data/README.md](data/README.md)
- `veri/`: Excel veri seti (Türkçe ve İngilizce), aynı sayfaların CSV dosyaları ve kaynak kontrolleri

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

`site/araclar/` klasöründeki betikler sitenin veri ve harita dosyalarını üretir. Girdi olarak `data/` klasöründeki CSV tablolarını kullanırlar; veri setini derleyen ve denetleyen betikler [scripts](scripts) klasöründedir.

## Atıf

Bu veri setini kullanırsanız lütfen şöyle atıf yapın:

> Korkmaz, A. (2026). *Global Transit Fare Atlas (GTFA): Urban Public Transport Fares and Affordability* (Sürüm 3.1.3) [Veri seti]. Zenodo. https://doi.org/10.5281/zenodo.25134323

Bu DOI her zaman en güncel sürüme yönlendirir; belirli bir sürüme atıf için 3.1.3: https://doi.org/10.5281/zenodo.25304814, 3.1.2: https://doi.org/10.5281/zenodo.25298824, 3.1.1: https://doi.org/10.5281/zenodo.25296802, 3.1.0: https://doi.org/10.5281/zenodo.25206541, 3.0.0: https://doi.org/10.5281/zenodo.25149998, 2.2.0: https://doi.org/10.5281/zenodo.25134324 kullanılabilir. Atıf bilgileri [CITATION.cff](CITATION.cff) dosyasındadır; GitHub'daki "Cite this repository" düğmesi APA ve BibTeX biçimlerini verir. Bir şehrin ücretini kullanırken o şehrin kaynağını (Excel'deki Belge sütunu) da belirtmeniz önerilir.

Veri setinin yöntemini ve doğrulamasını anlatan makale ön baskı olarak yayımlandı (hakem değerlendirmesinden geçmedi). Veri setiyle birlikte bu makaleye de atıf yapılması önerilir:

> Korkmaz, A. (2026). A Global Public Transport Fare and Affordability Dataset for 300 Cities in Türkiye and Worldwide [Ön baskı]. Research Square. https://doi.org/10.21203/rs.3.rs-12141502/v1

*If you use this dataset, please cite it as above, together with the data descriptor preprint (not peer reviewed): Korkmaz, A. (2026). A Global Public Transport Fare and Affordability Dataset for 300 Cities in Türkiye and Worldwide [Preprint]. Research Square. https://doi.org/10.21203/rs.3.rs-12141502/v1. Citation metadata is in [CITATION.cff](CITATION.cff).*

## Lisans

Site kodu ve betikler MIT lisanslıdır. Veri derlemesi ve belgeleri [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.tr) ile paylaşılır. Tarife bilgileri ve istatistikler, belirtilen kaynakların kendi koşullarına tabidir. Harita sınırları Natural Earth (kamu malı) verisidir.

Ayberk Korkmaz, [ORCID 0009-0009-0699-090X](https://orcid.org/0009-0009-0699-090X)

## Tarife değişikliği bildir

[Şehrimin ücreti değişti](https://github.com/Ayberkrk/indi-bindi/issues/new?template=ucret.yml) formuna şehri, yeni ücreti, kaynak bağlantısını ve yürürlük tarihini yazabilirsin. Şehir sayfasından açtığında şehir adı otomatik gelir. Kaynak ve bilet türü incelendikten sonra kayıt güncellenir.

“Son kontrol” ana ücret kaynağının incelendiği günü gösterir. Tarifenin yürürlüğe girdiği tarih ve kanıt düzeyi ayrıca gösterilir. Yeni bildirimler ve site derlemeleri kontrol tarihini otomatik değiştirmez.
