// Veri dosyalarından gelen Türkçe ifadelerin İngilizce karşılıkları.
const ULKE = {
  Türkiye: 'Türkiye', 'Birleşik Krallık': 'United Kingdom', Fransa: 'France', Almanya: 'Germany', İspanya: 'Spain', İtalya: 'Italy', Hollanda: 'Netherlands',
  Belçika: 'Belgium', Avusturya: 'Austria', İsviçre: 'Switzerland', Danimarka: 'Denmark', İsveç: 'Sweden', Norveç: 'Norway', Finlandiya: 'Finland',
  Polonya: 'Poland', Çekya: 'Czechia', Portekiz: 'Portugal', Yunanistan: 'Greece', Macaristan: 'Hungary', İrlanda: 'Ireland', ABD: 'United States',
  Kanada: 'Canada', Meksika: 'Mexico', Brezilya: 'Brazil', Arjantin: 'Argentina', Şili: 'Chile', Kolombiya: 'Colombia', Peru: 'Peru', Japonya: 'Japan',
  'Güney Kore': 'South Korea', Çin: 'China', Singapur: 'Singapore', Tayvan: 'Taiwan', Hindistan: 'India', Tayland: 'Thailand', Malezya: 'Malaysia',
  Endonezya: 'Indonesia', Filipinler: 'Philippines', BAE: 'United Arab Emirates', Katar: 'Qatar', 'Suudi Arabistan': 'Saudi Arabia', İsrail: 'Israel',
  Gürcistan: 'Georgia', Azerbaycan: 'Azerbaijan', 'Güney Afrika': 'South Africa', Mısır: 'Egypt', Fas: 'Morocco', Kenya: 'Kenya', Avustralya: 'Australia',
  'Yeni Zelanda': 'New Zealand', Tunus: 'Tunisia', Nijerya: 'Nigeria', Etiyopya: 'Ethiopia', Senegal: 'Senegal', Gana: 'Ghana', Panama: 'Panama', 'Hong Kong': 'Hong Kong',
}
const SEHIR = {
  İstanbul: 'Istanbul', İzmir: 'Izmir', Londra: 'London', Münih: 'Munich', Barselona: 'Barcelona', Roma: 'Rome', Milano: 'Milan', Brüksel: 'Brussels', Viyana: 'Vienna',
  Zürih: 'Zurich', Kopenhag: 'Copenhagen', Varşova: 'Warsaw', Prag: 'Prague', Lizbon: 'Lisbon', Atina: 'Athens', Budapeşte: 'Budapest', Seul: 'Seoul',
  Singapur: 'Singapore', Pekin: 'Beijing', Şanghay: 'Shanghai', Cakarta: 'Jakarta', Riyad: 'Riyadh', Tiflis: 'Tbilisi', Bakü: 'Baku', Kahire: 'Cairo',
  Kazablanka: 'Casablanca', Sidney: 'Sydney',
}
const GRUP = {
  Öğrenci: 'Student', İndirimli: 'Reduced', Üniversite: 'University student', Genç: 'Youth', 'Öğrenci / öğretmen': 'Student / teacher', Eğitim: 'Education',
}
// Ürün adları " • " ile ayrılan parçalar hâlinde çevrilir. Kart ve işletme adları olduğu gibi kalır.
const PARCA = {
  Merkez: 'City centre', merkez: 'city centre', 'belediye otobüsü ve hafif raylı sistem, kart': 'municipal bus and light rail, card', 'Tam kart': 'Full-fare card',
  'Şehir içi': 'Urban service', 'şehir içi': 'urban service', 'Tam biniş': 'Full-fare ride', Dolmuş: 'Dolmuş (shared minibus)', 'tam yol': 'full route',
  'merkez K3, K4, K5, K6 ve K8 örnekleri': 'city centre, sample routes K3, K4, K5, K6 and K8', 'Özel halk otobüsü': 'Privately operated public bus', 'akıllı kart': 'smart card',
  'Akıllı kart': 'Smart card', 'Halk otobüsü': 'Public bus', Kart: 'Card', kart: 'card', 'İndi bindi': 'Short hop', 'indi bindi': 'short hop', 'T1–T3 tramvay': 'T1-T3 tram',
  'belediye otobüsü': 'municipal bus', 'Belediye otobüsü': 'Municipal bus', 'Sivil biniş': 'Standard civilian ride',
  'indi bindi, komisyon haberi, karar teyidi gerekli': 'short hop, based on a news report, official decision not yet confirmed',
  'elektronik ödeme hariç': 'excluding electronic payment', 'otobüs ve tramvay': 'bus and tram', 'şehir içi özel halk otobüsü': 'privately operated urban bus',
  'uzun mesafe': 'long distance', 'kısa mesafe': 'short distance', 'Tam bilet': 'Full-fare ticket', 'standart İETT': 'standard İETT bus', 'merkez A, normal saat': 'central zone A, regular hours',
  'kontaksız tam, normal saat': 'contactless full fare, regular hours', Otobüs: 'Bus', 'şehir içi tüm hatlar; mahalle hatlarında ilk 10 km': 'all urban routes; first 10 km on rural routes',
  'kartlı dolmuş': 'dolmuş with card payment', Minibüs: 'Minibus', 'Kent içi otobüs': 'Urban bus', 'ring hariç': 'excluding ring routes', 'indi bindi, ilk 3 km': 'short hop, first 3 km',
  'Ortahisar içi': 'within Ortahisar', 'Kırat hariç': 'excluding Kırat', 'Ocak 2025 haberi': 'news report, January 2025', 'tek biniş kart': 'single-ride card',
  'meclis gündem 4': 'council agenda item 4', 'Ekim 2025 haberi': 'news report, October 2025', '2025 tarifesi': '2025 tariff', 'şehir içi kısa mesafe': 'urban, short distance',
  'otobüs ve tramvay, PAYG': 'bus and tram, pay as you go', 'tek bölge': 'single zone', standart: 'standard', 'M bölgesi': 'zone M', 'tek bilet': 'single ticket', 'Tek bilet': 'Single ticket',
  '1 bölge': '1 zone', '100 dk': '100 min', '60 dk, 2026': '60 min, 2026', 'banka kartı': 'bank card', 'tek yolculuk, basılı': 'single trip, printed ticket', '1–2 bölge, 2. sınıf': '1-2 zones, 2nd class',
  'En düşük yetişkin tek bilet': 'Lowest adult single ticket', '75 dk': '75 min', 'AB, uygulama': 'AB, mobile app', '20 dk': '20 min', 'bölge 1+2': 'zones 1+2', '30 dk': '30 min', '90 dk': '90 min',
  'önceden alınan tek bilet': 'single ticket bought in advance', 'metro ve yerel otobüs': 'subway and local bus', 'yerel otobüs': 'local bus', 'normal hat': 'regular route', 'otobüs, nakit': 'bus, cash',
  'normal TAP': 'regular TAP', '19–64 yaş': 'ages 19-64', 'A bölgesi': 'Zone A', 'tek yolculuk': 'single trip', '1 bölge, nakit': '1 zone, cash', 'havalimanı hariç': 'excluding airport',
  'otobüs, nakit, hafta içi': 'bus, cash, weekdays', 'efektif tarife': 'effective fare', 'kayıtlı SUBE, ilk 20 yolculuk': 'registered SUBE card, first 20 trips', 'otobüs, normal tarife': 'bus, regular fare',
  genel: 'general', 'Hat 1': 'Line 1', 'Hat 2': 'Line 2', 'normal bilet, 1–6 km': 'regular ticket, 1-6 km', 'ilk 3 km': 'first 3 km', 'kart, ilk 10 km': 'card, first 10 km', Tramvay: 'Tram', yetişkin: 'adult',
  'Standart otobüs': 'Standard bus', 'kart, ilk 3,2 km': 'card, first 3.2 km', 'tek bilet alt sınırı': 'minimum single fare', 'ilk 6 km': 'first 6 km', 'ilk 4 km': 'first 4 km', 'klimasız, ilk 5 km': 'without air conditioning, first 5 km',
  'asgari ücret': 'minimum fare', asgari: 'minimum fare', 'LRT/MRT besleme otobüsü': 'LRT/MRT feeder bus', başlangıç: 'starting fare', '07.01–04.59': '07:01-04:59', 'normal, 1 bölge': 'regular, 1 zone', 'tek yön': 'one way', Standart: 'Standard', '2 saat': '2 hours',
  'Metro ve otobüs': 'Metro and bus', 'Mover, zirve, 0–5 km': 'Mover, peak, 0-5 km', 'zirve, 5 km altı': 'peak, under 5 km', '9 istasyona kadar': 'up to 9 stations', 'tek kullanımlık bilet dahil': 'including single-use ticket',
  'Banliyö treni': 'Commuter train', 'otobüs, 0–3 km, zirve': 'bus, 0-3 km, peak', '1+2, 2 saat, Mart normal fiyatı × %50 geçici indirim': 'zones 1+2, 2 hours, regular March fare with temporary 50% discount',
  'standart hat': 'standard route', nakit: 'cash', '1 bölge, otobüs veya tren': '1 zone, bus or train', '1 bölge, zirve': '1 zone, peak', '1–3 kesim': '1-3 sections', 'Kent otobüsü': 'City bus', 'ilk 7,5 km': 'first 7.5 km',
  'entegrasyon 1–4': 'integration 1-4', 'ÇÜ yurt–kampüs': 'Çukurova University dormitory-campus', 'özel araç kısa biniş': 'private vehicle, short ride', 'Kredi kartı': 'Credit card', 'cep telefonu': 'mobile phone',
  'Kullan at bilet': 'Disposable ticket', 'tek biniş': 'single ride', 'ilköğretim ve lise': 'primary and secondary school', 'Tek binişlik bilet kart': 'Single-ride ticket card', 'iade öncesi': 'before refund', 'Kısa hat': 'Short route',
  'Uzun hat': 'Long route', 'A tarifesi': 'Tariff A', 'kredi kartı': 'credit card', 'Erken ulaşım': 'Early-hours travel', kontaksız: 'contactless', '621–629, indi bindi': 'routes 621-629, short hop', 'Raylı sistem': 'Rail',
  '1–24 istasyon': '1-24 stations', 'Ring otobüsü': 'Ring bus', 'Hat 44': 'Route 44', 'Akçahali–Süleymanpaşa 54,5 km': 'Akçahali-Süleymanpaşa, 54.5 km', 'Latife Hanım KYK–kampüs': 'Latife Hanım dormitory-campus', 'Özel dolmuş': 'Private dolmuş',
  'Kredi veya banka kartı': 'Credit or debit card', 'şehir içi uzun': 'urban, long distance', '2 bölge': '2 zones', '3 bölge, ikinci sınıf': '3 zones, 2nd class', 'kâğıt bilet': 'paper ticket', 'standart yolculuk': 'standard trip',
  'pazar, ücretsiz otobüs': 'Sundays, free bus', 'düşük saat': 'low-demand hours', 'tek kullanımlık bilet': 'single-use ticket', 'nakit, ilk 3,2 km': 'cash, first 3.2 km', 'kart 5,3–6,2 km': 'card, 5.3-6.2 km',
  '2023 deneme hizmeti, T545/T569': '2023 trial service, T545/T569', 'normal, iki komşu bölge': 'regular, two adjacent zones', 'normal, 2 bölge üzeri': 'regular, more than 2 zones', '5–10 km zirve': '5-10 km, peak', '5 km altı, zirve dışı': 'under 5 km, off-peak',
  Zirve: 'Peak', '5 km üzeri, 10 km dahil': 'over 5 km, up to and including 10 km', '10–16 istasyon': '10-16 stations', 'Mart normal fiyatı, geçici indirim hariç': 'regular March fare, excluding temporary discount', '2 bölge, zirve': '2 zones, peak',
  'ikinci tarife': 'second fare band', 'Entegrasyon 1–4': 'Integration 1-4', 'isimsiz / geçici kart': 'anonymous / temporary card',
}
// Kanal, hizmet ve kaynak başlıkları
const BASLIK = {
  'Ulaşım kartı': 'Transit card', 'Banka kartı': 'Bank card', 'Tek kullanımlık bilet': 'Single-use ticket', 'Telefonla QR': 'Mobile QR', Nakit: 'Cash', Havalimanı: 'Airport', 'Ekspres hat': 'Express service',
  'Sakin saat': 'Off-peak', Gece: 'Night', 'Yoğun saat': 'Peak', 'Hafta sonu': 'Weekend', Bilet: 'Fare', 'Geçerlilik tarihi': 'Effective date', 'İndirimli bilet': 'Reduced fare', 'Eski fiyatlar': 'Past fares',
  'Yolcu hakları': 'Passenger entitlements', 'Abonman ve aktarma': 'Passes and transfers', 'Kart ve ödeme': 'Cards and payment', 'Özel hatlar': 'Special services', 'Mesafeye göre ücret': 'Distance-based fares',
  'Hat uzunluğu ve yolcu': 'Network length and ridership', Nüfus: 'Population', Yüzölçümü: 'Area', 'Döviz kuru': 'Exchange rate', Enflasyon: 'Inflation', 'Asgari ücret': 'Minimum wage', 'Ortalama kazanç': 'Average earnings',
}
const YASA = 'Under Law No. 4736 (Art. 1) and Regulation No. 28931 (Art. 4), '
const YAS65 = YASA + 'free travel on urban municipal buses, privately operated public buses, metro, tram and ferries.'
// Koşullar, Türkçe metnin başlangıcıyla eşlenir. Daha özel olan önce gelir.
const KURAL = [
  ["28931 sayılı", 'Under Regulation No. 28931 (Art. 4), one companion travels free with a passenger whose medical report certifies severe disability (fully dependent or requiring assistance on transport).'],
  ['4736 sayılı Kanun m.1 ve 28931 sayılı Yönetmelik m.4 uyarınca %40', YASA + 'persons with a disability rating of 40% or above travel free on all public and authorised private urban transport.'],
  ['Adana Büyükşehir', 'Adana Metropolitan Municipality teacher card fare (municipal bus and metro).'],
  ['EGO Öğretmen', 'EGO reduced fare for teachers with Başkent Kart (central routes).'],
  ['Diyarbakır Büyükşehir', 'Diyarbakır Metropolitan Municipality reduced single fare, including teachers.'],
  ['ESKART indirimli', 'ESKART reduced fare (student / teacher).'],
  ['Gaziantep Kart Öğretmen', 'Gaziantep Kart reduced fare for teachers and passengers aged 60 and over.'],
  ['Mersin Büyükşehir', 'Mersin Metropolitan Municipality reduced bus fare for teachers.'],
  ['İBB Öğretmen', 'Istanbul Metropolitan Municipality single fare for teachers and Social Card holders aged 60 (first transfer 21.16 TL; monthly Mavi Kart 2,256 TL).'],
  ['Kayseri Ulaşım', 'Kayseri Ulaşım contactless reduced fare for teachers.'],
  ['KocaeliKart', 'KocaeliKart reduced urban fare (student / teacher / aged 60).'],
  ['Konyakart indirimli', 'Konyakart reduced fare (student / teacher).'],
  ['Manisa Kart Öğrenci', 'Manisa Kart joint reduced fare for students and teachers (0-10 km).'],
  ['MUTTAŞ', 'MUTTAŞ reduced fare for teachers and passengers aged 60-65 (0-10 km, group A).'],
  ['SAMULAŞ', 'SAMULAŞ Education Samkart urban bus fare (student / teacher / academic).'],
  ['Trabzon Büyükşehir', 'Trabzon Metropolitan Municipality reduced bus fare, including teachers.'],
  ["Disabled Person's", "Disabled Person's Freedom Pass: free on buses at all times; free on rail after 09:30 on weekdays and all day at weekends."],
  ['60+ London', "60+ London Oyster Photocard and Older Person's Freedom Pass: free travel on bus, tram and rail (Tube/DLR/Overground)."],
  ["Schwerbehindertenausweis üzerinde", "The companion of a passenger whose Schwerbehindertenausweis carries mark 'B' (permanent assistance required) or 'H' travels free."],
  ['Schwerbehindertenausweis:', 'Schwerbehindertenausweis: free travel on all VBB public transport with a supplementary sheet (Beiblatt) bearing a valid Wertmarke.'],
  ['Schülerticket', 'Schülerticket Berlin AB: free pass for eligible school pupils within Berlin zone AB.'],
  ['Abono +65', 'Abono +65 (Tercera Edad): entirely free travel in all zones (A-C2) for Madrid residents aged 65 and over.'],
  ['Free Travel Companion', 'Free Travel Companion Pass (FT+C): a companion aged 16 or over travels free with the pass holder.'],
  ['DSP Free Travel Scheme:', 'DSP Free Travel Scheme: recipients of disability or blind pension payments under the age of 66 travel free.'],
  ['DSP Free Travel Scheme (FT-P', 'DSP Free Travel Scheme (FT-P / FT+S): residents of Ireland aged 66 and over travel free across the TFI/Dublin Bus/Luas/DART network.'],
  ['MTA Reduced-Fare OMNY: Uygun', 'MTA Reduced-Fare OMNY: $1.50 on subway and local buses for eligible persons with disabilities (50% discount).'],
  ['MTA Reduced-Fare OMNY: Metro', 'MTA Reduced-Fare OMNY: $1.50 single ride on subway and local buses at 50% discount (weekly cap of 12 rides).'],
  ['Student OMNY', 'Student OMNY Card: free or reduced rides for New York City students, as defined for school days, hours and weekends.'],
  ['Transportation Access Pass', 'Transportation Access Pass (TAP) CharlieCard: $0.85 local bus fare for passengers with disabilities (free for Blind Access Card holders).'],
  ['Senior CharlieCard', 'Senior CharlieCard: $0.85 on local buses for passengers aged 65 and over (50% discount).'],
  ['MBTA Student', 'MBTA Student CharlieCard: reduced single ride ($0.85 on local buses) or reduced monthly pass for middle and high school students.'],
  ['Illinois Benefit', 'Illinois Benefit Access Program (Senior Free Ride): Illinois residents aged 65 and over who meet the income requirement ride CTA free; others aged 65 and over receive the RTA Reduced Fare.'],
  ['Free Muni for People', 'Free Muni for People with Disabilities: free for income-eligible San Francisco residents; reduced fare with Clipper Access for others.'],
  ['Free Muni for Seniors', 'Free Muni for Seniors: free for income-eligible San Francisco residents; reduced fare with Senior Clipper for others aged 65 and over.'],
  ['Free Muni for Youth', 'Free Muni for Youth: everyone aged 18 and under rides Muni free (except Cable Cars), with no income or residency requirement.'],
  ['LA Metro GoPass', 'LA Metro GoPass: entirely free TAP card for participating K-12 schools and colleges.'],
  ['RRFP ORCA', 'RRFP ORCA: $1.00 single ride for eligible persons with disabilities.'],
  ['Regional Reduced', 'Regional Reduced Fare Permit (RRFP) ORCA: $1.00 single ride for passengers aged 65 and over ($2.00 day pass, $36.00 monthly pass).'],
  ['Free Youth Transit', 'Free Youth Transit Pass: everyone aged 18 and under rides King County Metro, Link and Sound Transit free.'],
  ['TTC Support', 'TTC Support Person Assistance Card: one companion travels free with a passenger who requires assistance for disability or medical reasons.'],
  ['TTC Senior', 'TTC Senior (65+): CAD 2.25 with PRESTO or bank card (CAD 2.40 in cash).'],
  ['Youth (13', 'Youth (ages 13-19) with PRESTO: CAD 2.25 (free for age 12 and under); university students pay the full CAD 3.30 but may purchase a CAD 128.15 monthly pass.'],
  ['Gratuité 65+', 'Gratuité 65+ (Zone A): Montréal residents aged 65 and over travel free across the STM network.'],
  ['TransLink Senior', 'TransLink Senior (65+): CAD 2.30 for 1 zone (Concession Compass Card); CAD 66.95 per month for all zones.'],
  ['TransLink Concession', 'TransLink Concession (ages 13-18): CAD 2.30 for 1 zone (free for age 12 and under); CAD 66.95 per month for all zones.'],
  ['65+ Yaş Ücretsiz', 'Free metro travel for Korean citizens aged 65 and over (buses are charged separately; raising the age limit to 70 is under discussion).'],
  ['SuperGold', 'SuperGold Card with Gold AT HOP: New Zealand residents aged 65 and over travel free off-peak (weekdays 09:00-15:00 and after 18:30, all day at weekends).'],
  ['Cívica Öğrenci', 'Cívica student fare: COP 1,600 (58.1% below the adult fare of COP 3,820).'],
]

export const grup = (t) => GRUP[t] ?? t
export const parca = (t) => t.split(' • ').map((x) => PARCA[x] ?? x).join(', ')
export function kural(t) {
  const m = t.replace(/^İndirimli tek/, 'İndirimli indirimli tek').match(/^(.+?) indirimli tek biniş tarifesi \((.+)\)\.$/)
  if (m) return `${GRUP[m[1]]} single-ride fare (${parca(m[2])}).`
  if (t.startsWith('4736') && !t.includes('%40')) {
    const ek = t.includes('Ankara') ? ' In Ankara, residents aged 61-64 also travel free at certain hours (10:30-15:00 and 19:00-24:00).' : t.includes('140 TL') ? ' The card issuing fee for the free İstanbulkart is 140 TL.' : ''
    return YAS65 + ek
  }
  return KURAL.find(([b]) => t.startsWith(b))?.[1] ?? t
}
export const sure = (t) => t.replace(/dk/g, 'min').replace('raylı', 'rail').replace('otobüs-tramvay', 'bus-tram').replace('otobüs/tren', 'bus/train').replace('tren-tren', 'train-train')

export const ulkeAdi = (t) => ULKE[t] ?? t
export const baslik = (t) => BASLIK[t] ?? t

export function cevir(s) {
  s.ad = SEHIR[s.ad] ?? s.ad
  s.ulke = ulkeAdi(s.ulke)
  s.indAd = GRUP[s.indAd] ?? s.indAd
  s.kapsam = parca(s.kapsam)
  for (const y of s.yolcular) y[3] = kural(y[3])
  for (const a of s.aktarma) if (a[2]) a[2] = sure(a[2])
  for (const k of s.kart) k[0] = baslik(k[0])
  for (const o of s.ozel) o[0] = baslik(o[0])
  for (const u of s.urun) u[0] = parca(u[0])
}
