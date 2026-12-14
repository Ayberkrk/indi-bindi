import '@fontsource-variable/dynapuff/standard.css'
import '@fontsource-variable/gabarito'
import './stil.css'
import './analiz.css'
import A from './analiz.json'
import { sehirler, bul, sayi, yuzde, dolar, aylik, sade, kacir, ortanca, ucretli, ORTANCA_TR, ORTANCA_DUNYA } from './ortak.js'
import { L, YEREL, ingilizce } from './dil.js'
import { TR, DUNYA, DORT, cubuk, halter, gosterge, parca, sutun, dagilim, cizgi, ipucuKur } from './grafik.js'
import { tablo, indir } from './tablo.js'
import { TABLO, sutunAdi, kod } from './etiket.js'

const { baslik, ulkeAdi } = ingilizce ? await import('./ceviri.js') : { baslik: (t) => t, ulkeAdi: (t) => t }
for (const s of sehirler) s.a = A.sehir[s.id]
const turk = (s) => s.id[0] === 'T'
const renk = (s) => (turk(s) ? TR : DUNYA)
const BOLGE = [[L('Türkiye', 'Türkiye'), TR], [L('Dünya', 'World'), DUNYA]]
const durum = { kapsam: '', sehir: '', tam: false }
const G = () => sehirler.filter((s) => s.id.startsWith(durum.kapsam))
const ceyrek = (l, p) => l[Math.round((l.length - 1) * p)]
const gunluk = (v) => `${sayi(v, 1)} ${L('dk', 'min')}`
const sgp = (s, tutar) => tutar * s.par
const katlik = (v) => L(`${sayi(v, 1)} kat`, `${sayi(v, 1)}x`)
const km = (v) => `${sayi(v, v < 10 ? 1 : 0)} km`

// ---------- Genel puan ----------
const HAKLAR = ['student', 'senior_65', 'disabled', 'companion']
const ort = (l) => {
  const d = l.filter((v) => v != null)
  return d.length ? d.reduce((a, b) => a + b, 0) / d.length : null
}
// Değerin şehirler arasındaki yeri: 100 en iyi, 0 en zayıf. Eşitler ortadaki yeri paylaşır.
function yuzdelik(deger, kucukIyi) {
  const d = sehirler.map(deger)
  const var_ = d.filter((v) => v != null)
  return d.map((v) => {
    if (v == null) return null
    const gecilen = var_.filter((x) => (kucukIyi ? x > v : x < v)).length
    const esit = var_.filter((x) => x === v).length - 1
    return ((gecilen + esit / 2) / (var_.length - 1)) * 100
  })
}
// Tablolar için: kaydı olup tutarı belgelenmemiş haklar -1 ile taşınır.
const hakKaydi = (s, k) => (s.a.hak && k in s.a.hak ? (s.a.hak[k] ?? -1) : null)
const hakDeger = (s) => {
  const d = HAKLAR.map((k) => s.a.hak?.[k]).filter((v) => v != null)
  return d.length >= 2 ? ort(d) : null
}
const rayKisi = (s) => (s.ray == null ? null : (s.ray / s.nufus) * 1e6)
const yukler = [yuzdelik((s) => s.gelir, true), yuzdelik((s) => s.dk, true), yuzdelik((s) => s.a.payOrt, true)]
const PUAN = [
  { k: 'ucret', ad: L('Ücret düzeyi', 'Fare level'), acik: L('Satın alma gücüne göre tek biniş ücreti. Düşük ücret yüksek puan alır.', 'Single fare at purchasing power parity. Lower fares score higher.'), w: 3, d: yuzdelik((s) => s.his, true) },
  { k: 'yuk', ad: L('Gelire göre yük', 'Burden on income'), acik: L('Biletin kişi başı gelire oranı, asgari ücretle çalışma süresi ve 44 binişin ortalama kazanca oranı. Var olanların ortalaması alınır.', 'Fare relative to income per capita, working time at the minimum wage, and 44 rides relative to average earnings. The mean of the available values is used.'), w: 3, d: sehirler.map((_, i) => ort(yukler.map((y) => y[i]))) },
  { k: 'hak', ad: L('Yolcu hakları', 'Passenger entitlements'), acik: L('Öğrenci, 65 yaş üstü, engelli ve refakatçi için ortalama indirim. En az iki grubun verisi gerekir.', 'Mean discount for students, passengers aged 65 and over, persons with disabilities and companions. At least two groups must be documented.'), w: 2, d: yuzdelik(hakDeger) },
  { k: 'tur', ad: L('Ulaşım türleri', 'Transport modes'), acik: L('Otobüs, metro, tramvay ve vapurdan kaçının hizmet verdiği.', 'How many of bus, metro, tram and ferry are in service.'), w: 1, d: yuzdelik((s) => s.a.entegre[2]) },
  { k: 'ray', ad: L('Raylı ağ', 'Rail network'), acik: L('Milyon kişi başına raylı sistem uzunluğu.', 'Rail network length per million residents.'), w: 2, d: yuzdelik(rayKisi) },
]
sehirler.forEach((s, i) => (s.bilesen = PUAN.map((p) => p.d[i])))
function puanla() {
  const top = PUAN.reduce((a, p) => a + p.w, 0)
  for (const s of sehirler) {
    let [t, w] = [0, 0]
    PUAN.forEach((p, i) => s.bilesen[i] != null && ((t += s.bilesen[i] * p.w), (w += p.w)))
    s.puan = w ? t / w : null
    s.veri = top ? w / top : 0
  }
  // İstenirse yalnız beş başlıkta da verisi bulunan şehirler sıralanır.
  for (const s of sehirler) s.girer = s.puan != null && (!durum.tam || s.bilesen.every((v) => v != null))
  const g = sehirler.filter((s) => s.girer)
  for (const s of sehirler) s.sira = !s.girer ? null : g.filter((x) => x.puan > s.puan + 1e-9).length + 1
}
puanla()

// ---------- Ülkeler ----------
const ulkeler = Object.entries(A.ulke).map(([iso, u]) => {
  const l = sehirler.filter((s) => s.iso === iso)
  return { iso, ad: l[0].ulke, n: l.length, his: ortanca(l.map((s) => s.his)), usd: ortanca(l.map((s) => s.usd)), dk: ortanca(l.map((s) => s.dk)), gelir: ortanca(l.map((s) => s.gelir)), ...u }
})

function spearman(l) {
  const sira = (d) => d.map((v) => d.filter((x) => x < v).length + (d.filter((x) => x === v).length + 1) / 2)
  const [x, y] = [sira(l.map((k) => k[0])), sira(l.map((k) => k[1]))]
  const [mx, my] = [ort(x), ort(y)]
  const c = (a, b, ma, mb) => a.reduce((t, v, i) => t + (v - ma) * (b[i] - mb), 0)
  return c(x, y, mx, my) / Math.sqrt(c(x, x, mx, mx) * c(y, y, my, my))
}
const iliski = (r) => {
  const [g, y] = [Math.abs(r), r > 0 ? L('aynı yönde', 'positive') : L('ters yönde', 'negative')]
  const ne = g < 0.2 ? L('belirgin bir ilişki görülmemektedir', 'no clear association') : g < 0.4 ? L(`${y} zayıf bir ilişki vardır`, `a weak ${y} association`) : g < 0.6 ? L(`${y} orta düzeyde bir ilişki vardır`, `a moderate ${y} association`) : L(`${y} güçlü bir ilişki vardır`, `a strong ${y} association`)
  return L(`Sıra korelasyonu ${sayi(r, 2)}: ${ne}.`, `Rank correlation ${sayi(r, 2)}: ${ne}.`)
}

// Sıralı şehir çubukları. Vurgulanan şehir listede yoksa sırasıyla eklenir.
function siraCubuk(deger, { yaz, azalan = true, n = 12, ek = () => '', ...o }) {
  const l = G().map((s) => ({ s, v: deger(s) })).filter((x) => x.v != null).sort((a, b) => (azalan ? b.v - a.v : a.v - b.v))
  const g = l.slice(0, n)
  const ben = l.find((x) => x.s.id === durum.sehir)
  if (ben && !g.includes(ben)) g.push(ben)
  if (!g.length) return null
  return (durum.kapsam ? '' : gosterge(BOLGE)) + cubuk(g.map(({ s, v }) => ({ ad: `${l.filter((x) => (azalan ? x.v > v : x.v < v)).length + 1}. ${s.ad}`, v, renk: renk(s), id: s.id, vurgu: s.id === durum.sehir, ip: `${s.ad}, ${s.ulke}: ${yaz(v)}${ek(s)}` })), { yaz, ...o })
}
const sehirTablo = (...k) => ({ sutun: [[L('Şehir', 'City'), 'sehir'], [L('Ülke', 'Country'), 'm'], ...k.map((x) => [x[0], x[1]])], satir: G().map((s) => [s.id, s.ulke, ...k.map((x) => x[2](s))]).filter((r) => r.slice(2).some((v) => v != null)) })
const uc = (deger, yaz) => {
  const l = G().filter((s) => deger(s) != null).sort((a, b) => deger(a) - deger(b))
  if (l.length < 2) return ''
  const [a, b] = [l[0], l.at(-1)]
  return L(`En düşük değer ${a.ad} (${yaz(deger(a))}), en yüksek değer ${b.ad} (${yaz(deger(b))}).`, `Lowest: ${a.ad} (${yaz(deger(a))}). Highest: ${b.ad} (${yaz(deger(b))}).`)
}
const bolgeli = (f) => [[BOLGE[0][0], f('T')], [BOLGE[1][0], f('G')]].filter((_, i) => !durum.kapsam || (durum.kapsam === 'T') === !i)

const KART = baslik('Ulaşım kartı')
const DIGER = ['Tek kullanımlık bilet', 'Banka kartı', 'Nakit'].map(baslik)
const HAVA = baslik('Havalimanı')
const kartUcret = (s) => s.kart.find((k) => k[0] === KART)
const kartsiz = (s) => DIGER.map((d) => s.kart.find((k) => k[0] === d)).find(Boolean)
const tavanlar = (s) => Math.max(...s.aktarma.filter((a) => a[2]).map((a) => Math.max(...(a[2].replace(/\(.*?\)/g, '').match(/\d+/g) ?? []).map(Number))), 0) || null
const artis = (s) => (!s.yilOnce ? null : (s.u / s.yilOnce - 1) * 100)
const reel = (s) => (artis(s) == null || s.enf == null ? null : ((s.u / s.yilOnce) / (1 + s.enf / 100) - 1) * 100)
const yillik = (s) => {
  const [a, b] = [s.gecmis?.[0], s.gecmis?.at(-1)]
  if (!a || a === b) return null
  const y = (new Date(b[0]) - new Date(a[0])) / 31557600000
  return y >= 3 ? { v: ((b[1] / a[1]) ** (1 / y) - 1) * 100, a, b, y } : null
}
const isaret = (v) => `${v > 0.05 ? '+' : v < -0.05 ? '-' : ''}${yuzde(Math.abs(v), 1)}`
const YILLAR = Array.from({ length: 12 }, (_, i) => String(2015 + i))
const yilSayisi = (s) => s.a.panel.filter((v) => v != null).length
const yalnizKazanc = (s) => s.dk == null && s.kazanc != null
const toplamAcik = A.kalite.acik.reduce((t, k) => t + k[1], 0)

// ---------- Bölümler ve şekiller ----------
// ciz(W) boş dönerse şekil seçilen kapsamda gösterilmez. tam: filtreden bağımsız şekil.
const BOLUMLER = [
  {
    k: 'ucret', ad: L('Ücret düzeyi', 'Fare level'),
    a: () => {
      const l = G().filter(ucretli)
      const bedava = G().filter((s) => !ucretli(s)).map((s) => s.ad)
      const [sg, usd] = [dolar(ortanca(l.map((s) => s.sgp && s.his))), dolar(ortanca(l.map((s) => s.usd)))]
      return `${L(`Ücretli ${l.length} şehirde tek biniş ücretinin ortancası satın alma gücüne göre ${sg}, kurla ${usd} düzeyindedir.`, `Across ${l.length} fare-charging cities the median single fare is ${sg} at purchasing power parity and ${usd} at exchange rates.`)}${bedava.length ? L(` Toplu taşımanın ücretsiz olduğu ${bedava.join(' ve ')} ortancaya katılmaz.`, ` ${bedava.join(' and ')}, where public transport is free, are not part of the median.`) : ''} ${L('Şehirler rastgele seçilmemiştir; değerler dünya ortalaması değildir.', 'The cities are not a random sample, so the figures are not world averages.')}`
    },
    l: [
      {
        b: L('Ortanca ücret, gruplara göre', 'Median fare by group'), genis: 1, n: () => A.ortanca[0][4],
        a: () => L('Veri setinin 81 şehri Türkiye’dedir ve tüm şehirlerin ortancasını etkiler. Son satırda her ekonomi, şehir sayısından bağımsız olarak bir kez sayılır. Ücretsiz şehirler ve satın alma gücü paritesi bulunmayan şehirler dışarıdadır. Bu şekil tüm şehirleri kapsar.', 'The data set includes 81 cities in Türkiye, which affects the median of all cities. In the last row each economy counts once, whatever its number of cities. Free cities and cities without a purchasing power parity are left out. This figure covers all cities.'),
        ciz: () => cubuk(A.ortanca.map(([k, v, a, b, n, e]) => ({ ad: kod(k), v, renk: k === 'turkiye' ? TR : DUNYA, ip: `${kod(k)}: ${dolar(v)}, ${L('orta yarı', 'middle half')} ${dolar(a)} - ${dolar(b)}, ${k === 'economies_equal' ? `${e} ${L('ekonomi', 'economies')}` : `${n} ${L('şehir', 'cities')}`}` })), { yaz: dolar }),
        tablo: () => ({ sutun: [[L('Grup', 'Group'), 'k'], [L('Ortanca', 'Median'), '$'], [L('1. çeyrek', 'First quartile'), '$'], [L('3. çeyrek', 'Third quartile'), '$'], [L('Şehir', 'Cities'), 'tam'], [L('Ekonomi', 'Economies'), 'tam']], satir: A.ortanca }),
      },
      {
        b: L('Ücretlerin dağılımı', 'Distribution of fares'), genis: 1,
        a: () => L('Satın alma gücüne göre tek biniş ücreti, 25 sentlik aralıklarla şehir sayısı.', 'Single fare at purchasing power parity, number of cities per 25-cent interval.'),
        n: () => G().length,
        ciz(W) {
          const son = Math.ceil(Math.max(...sehirler.map((s) => s.his)) * 4)
          const d = Array.from({ length: son }, (_, i) => {
            const l = G().filter((s) => Math.min(son - 1, Math.floor(s.his * 4)) === i)
            const [t, g] = [l.filter(turk).length, l.filter((s) => !turk(s)).length]
            return [`$${sayi(i / 4, 2)}`, durum.kapsam === 'T' ? [t] : durum.kapsam ? [g] : [t, g], `${dolar(i / 4)} - ${dolar((i + 1) / 4)}: ${l.length} ${L('şehir', 'cities')}${l.length && l.length < 9 ? ` (${l.map((s) => s.ad).join(', ')})` : ''}`]
          })
          const b = durum.kapsam === 'T' ? [BOLGE[0]] : durum.kapsam ? [BOLGE[1]] : BOLGE
          return sutun(d, { W, adlar: b.map((x) => x[0]), renk: b.map((x) => x[1]), ad: this.b, eksenAd: L('Tek biniş ücreti (uluslararası dolar)', 'Single fare (international dollars)') })
        },
        tablo: () => sehirTablo([L('Satın alma gücüne göre', 'At purchasing power parity'), '$', (s) => s.his], [L('Tüketici paritesiyle', 'At consumer parity'), '$', (s) => s.sgpHane], [L('Döviz kuruyla', 'At exchange rate'), '$', (s) => s.usd]),
      },
      { b: L('En yüksek ücretler', 'Highest fares'), a: () => L('Satın alma gücüne göre tek biniş ücreti.', 'Single fare at purchasing power parity.'), n: () => G().length, ciz: () => siraCubuk((s) => s.his, { yaz: dolar }), tablo: () => sehirTablo([L('Ücret', 'Fare'), '$', (s) => s.his]) },
      { b: L('En düşük ücretler', 'Lowest fares'), a: () => L('Satın alma gücüne göre tek biniş ücreti.', 'Single fare at purchasing power parity.'), n: () => G().length, ciz: () => siraCubuk((s) => s.his, { yaz: dolar, azalan: false }), tablo: () => ({ ...sehirTablo([L('Ücret', 'Fare'), '$', (s) => s.his]), azalan: false }) },
      {
        b: L('Ücret esasına göre ortanca', 'Median by fare basis'), a: () => L('Şehirde seçilen ürünün ücretlendirilme biçimi ve bu gruptaki şehirlerin ortanca ücreti.', 'How the selected product is priced and the median fare of the cities in that group.'), n: () => G().length,
        ciz() {
          const l = [...new Set(G().map((s) => s.a.esas))].map((k) => [k, G().filter((s) => s.a.esas === k)]).map(([k, g]) => ({ ad: `${kod(k)} (${g.length})`, v: ortanca(g.map((s) => s.his)), ip: `${kod(k)}: ${dolar(ortanca(g.map((s) => s.his)))}, ${g.length} ${L('şehir', 'cities')}` }))
          return cubuk(l.sort((a, b) => b.v - a.v), { yaz: dolar })
        },
        tablo: () => sehirTablo([L('Ücret esası', 'Fare basis'), 'k', (s) => s.a.esas], [L('Ürün', 'Product'), 'p', (s) => s.kapsam], [L('Ücret', 'Fare'), '$', (s) => s.his]),
      },
      {
        b: L('Nüfus yoğunluğu ve ücret', 'Population density and fare'),
        a: () => `${L('Kentsel çekirdeğin nüfus yoğunluğu ile ücret.', 'Population density of the urban core and the fare.')} ${iliski(spearman(G().map((s) => [s.a.yog, s.his])))}`, n: () => G().filter((s) => s.a.yog).length,
        ciz(W) {
          return (durum.kapsam ? '' : gosterge(BOLGE)) + dagilim(G().filter((s) => s.a.yog).map((s) => ({ x: s.a.yog, y: s.his, renk: renk(s), id: s.id, ad: s.ad, vurgu: s.id === durum.sehir, ip: `${s.ad}: ${sayi(s.a.yog)} ${L('kişi/km²', 'per km²')}, ${dolar(s.his)}` })), { W, xs: [10, 100, 1000, 10000], ys: [0.25, 0.5, 1, 2, 4], yazX: sayi, yazY: (v) => `$${sayi(v, 2)}`, adX: L('Kişi/km² (logaritmik)', 'People per km² (log scale)'), ad: this.b })
        },
        tablo: () => sehirTablo([L('Çekirdek yoğunluğu', 'Core density'), 'tam', (s) => s.a.yog], [L('Çekirdek nüfusu', 'Core population'), 'tam', (s) => s.a.cekirdek], [L('Ücret', 'Fare'), '$', (s) => s.his]),
      },
    ],
  },
  {
    k: 'ulke', ad: L('Ülkeler', 'Countries'),
    a: () => L(`${ulkeler.length} ekonominin ortanca ücreti ve ekonomik göstergeleri. Türkiye 81 il, diğer ülkeler veri setindeki büyük şehirleriyle temsil edilir. Bu bölüm kapsam filtresinden etkilenmez.`, `Median fares and economic indicators for ${ulkeler.length} economies. Türkiye is represented by 81 provinces, other countries by the major cities in the data set. The scope filter does not affect this section.`),
    l: [
      {
        b: L('Ülke sıralaması', 'Country ranking'), genis: 1, n: () => ulkeler.length, birim: L('ekonomi', 'economies'),
        a: () => L('Sütun başlıklarından istediğiniz göstergeye göre sıralayabilirsiniz. Fiyat düzeyinde ABD 100 kabul edilir.', 'Select a column heading to sort. The price level is relative to the United States (100).'),
        acik: () => ({
          sutun: [[L('Ülke', 'Country'), 'm'], [L('Şehir', 'Cities'), 'tam'], [L('Ücret', 'Fare'), '$'], [L('Ücret, kurla', 'Fare, exchange rate'), '$'], [L('Çalışma süresi (dk)', 'Working time (min)'), 'bir'], [L('Gelire oranı (%)', 'Share of income (%)'), 's'], [L('Fiyat düzeyi', 'Price level'), 'bir'], [L('Kişi başı GSYH ($)', 'GDP per capita ($)'), 'tam'], [L('Asgari ücret ($)', 'Minimum wage ($)'), 'tam'], [L('Ortalama kazanç ($)', 'Average earnings ($)'), 'tam'], [L('Hane geliri ($)', 'Household income ($)'), 'tam'], [L('Enflasyon 2025', 'Inflation 2025'), 'y'], [L('Enflasyon 2026', 'Inflation 2026'), 'y']],
          satir: ulkeler.map((u) => [u.ad, u.n, u.his, u.usd, u.dk, u.gelir, u.fiyat, u.kb, u.asgari, u.ortalama, u.hane, u.enf25, u.enf26]), sirala: 2, adim: 20,
        }),
      },
      {
        b: L('Döviz kuru ve satın alma gücü farkı', 'Exchange rate versus purchasing power'), n: () => ulkeler.filter((u) => u.fiyat).length, birim: L('ekonomi', 'economies'),
        a: () => L('İki ölçüt arasındaki farkın en büyük olduğu 14 ülke. Fiyat düzeyi düşük ülkelerde kurla ucuz görünen bilet, yerel gelire göre daha pahalıdır.', 'The 14 countries with the largest gap between the two measures. Where price levels are low, a fare that looks cheap at exchange rates is more expensive in local terms.'),
        ciz: () => halter(ulkeler.filter((u) => u.fiyat).sort((a, b) => Math.abs(b.his - b.usd) - Math.abs(a.his - a.usd)).slice(0, 14).map((u) => ({ ad: u.ad, a: u.usd, b: u.his, vurgu: bul.get(durum.sehir)?.iso === u.iso })), { yaz: dolar, adA: L('Döviz kuruyla', 'Exchange rate'), adB: L('Satın alma gücüne göre', 'Purchasing power') , renkA: DORT[0], renkB: DORT[2] }),
        tablo: () => ({ sutun: [[L('Ülke', 'Country'), 'm'], [L('Kurla', 'Exchange rate'), '$'], [L('Satın alma gücüne göre', 'Purchasing power'), '$'], [L('Fiyat düzeyi', 'Price level'), 'bir']], satir: ulkeler.map((u) => [u.ad, u.usd, u.his, u.fiyat]), sirala: 3, azalan: false }),
      },
      {
        b: L('Gelir düzeyi ve ücret', 'Income level and fare'), n: () => ulkeler.filter((u) => u.kb).length, birim: L('ekonomi', 'economies'),
        a: () => `${L('Kişi başı gelir ile ülkenin ortanca ücreti.', 'GDP per capita and the median fare of the country.')} ${iliski(spearman(ulkeler.filter((u) => u.kb).map((u) => [u.kb, u.his])))}`,
        ciz(W) {
          return dagilim(ulkeler.filter((u) => u.kb).map((u) => ({ x: u.kb, y: u.his, renk: u.iso === 'TUR' ? TR : DUNYA, id: '', ad: u.ad, vurgu: (bul.get(durum.sehir)?.iso ?? 'TUR') === u.iso, ip: `${u.ad}: ${L('kişi başı', 'GDP per capita')} $${sayi(u.kb)}, ${L('ücret', 'fare')} ${dolar(u.his)}` })), { W, xs: [5000, 10000, 20000, 50000, 100000], ys: [0.25, 0.5, 1, 2, 4], yazX: (v) => `$${sayi(v / 1000)}${L(' bin', 'k')}`, yazY: (v) => `$${sayi(v, 2)}`, adX: L('Kişi başı GSYH (logaritmik)', 'GDP per capita (log scale)'), ad: this.b })
        },
        tablo: () => ({ sutun: [[L('Ülke', 'Country'), 'm'], [L('Kişi başı GSYH ($)', 'GDP per capita ($)'), 'tam'], [L('Ücret', 'Fare'), '$'], [L('Gelire oranı (%)', 'Share of income (%)'), 's']], satir: ulkeler.map((u) => [u.ad, u.kb, u.his, u.gelir]), sirala: 1 }),
      },
    ],
  },
  {
    k: 'gelir', ad: L('Gelire göre yük', 'Burden on income'),
    a: () => L('Aynı ücret, gelir düzeyine göre farklı ağırlık taşır. Asgari ücret Türkiye için net, çoğu ülke için brüttür; ülkeler arası karşılaştırma yaklaşıktır.', 'The same fare weighs differently depending on income. Minimum wages are net for Türkiye and gross for most other countries, so international comparisons are approximate.') + L(` ${A.asgari.no_statutory_min_wage[1]} ekonomide (${A.asgari.no_statutory_min_wage[0]} şehir) yasal asgari ücret yoktur, ${A.asgari.subnational_only[1]} ekonomide (${A.asgari.subnational_only[0]} şehir) bölgeye, sektöre veya işletme büyüklüğüne göre değişir; bu şehirlerde geçerli yerel tutar kullanılır.`, ` ${A.asgari.no_statutory_min_wage[1]} economies (${A.asgari.no_statutory_min_wage[0]} cities) have no statutory minimum wage, and ${A.asgari.subnational_only[1]} (${A.asgari.subnational_only[0]} cities) it varies by region, sector or company size; the rate that applies in the city is used.`),
    l: [
      { b: L('Bir biniş için çalışma süresi', 'Working time for one ride'), a: () => `${L('Asgari ücretle gereken dakika.', 'Minutes required at the minimum wage.')} ${uc((s) => s.dk, gunluk)}`, n: () => G().filter((s) => s.dk != null).length, ciz: () => siraCubuk((s) => s.dk, { yaz: gunluk }), tablo: () => sehirTablo([L('Asgari ücretle (dk)', 'Minimum wage (min)'), 'bir', (s) => s.dk], [L('Ortalama kazançla (dk)', 'Average earnings (min)'), 'bir', (s) => s.kazanc?.[0]]) },
      {
        b: L('Asgari ücret verisi olmayan şehirler', 'Cities without minimum wage data'), n: () => G().filter(yalnizKazanc).length,
        a: () => `${L('Bu şehirlerde bir biniş için gereken süre ortalama kazançla hesaplanır. Ortalama kazanç asgari ücretten yüksek olduğu için değerler asgari ücret şekliyle karşılaştırılamaz.', 'Working time for one ride in these cities is based on average earnings. Average earnings exceed the minimum wage, so the values are not comparable with the minimum wage figure.')}`,
        ciz: () => siraCubuk((s) => (yalnizKazanc(s) ? s.kazanc[0] : null), { yaz: gunluk }), tablo: () => sehirTablo([L('Ortalama kazançla (dk)', 'Average earnings (min)'), 'bir', (s) => (yalnizKazanc(s) ? s.kazanc[0] : null)]),
      },
      { b: L('Bir binişin günlük gelire oranı', 'One ride as a share of daily income'), a: () => `${L('Kişi başı günlük GSYH’ye oran.', 'Share of daily GDP per capita.')} ${uc((s) => s.gelir, (v) => yuzde(v, 2))}`, n: () => G().filter((s) => s.gelir != null).length, ciz: () => siraCubuk((s) => s.gelir, { yaz: (v) => yuzde(v, 2) }), tablo: () => sehirTablo([L('Gelire oranı (%)', 'Share of income (%)'), 's', (s) => s.gelir]) },
      {
        b: L('44 binişin aylık gelirdeki payı', '44 rides as a share of monthly income'), genis: 1, n: () => G().filter((s) => s.pay != null && s.a.payOrt != null).length,
        a: () => L('Ayda 44 tek binişin (22 iş günü, gidiş dönüş) asgari ücrete ve ortalama kazanca oranı. Payın en yüksek olduğu 16 şehir gösterilir.', 'Cost of 44 single rides per month (22 working days, return) relative to the minimum wage and to average earnings. The 16 cities with the highest share are shown.'),
        ciz() {
          const l = G().filter((s) => s.pay != null && s.a.payOrt != null).sort((a, b) => b.pay - a.pay)
          const g = l.slice(0, 16)
          const ben = l.find((s) => s.id === durum.sehir)
          if (ben && !g.includes(ben)) g.push(ben)
          return halter(g.map((s) => ({ ad: s.ad, id: s.id, vurgu: s.id === durum.sehir, a: s.a.payOrt, b: s.pay })), { yaz: (v) => yuzde(v, 1), adA: L('Ortalama kazanç', 'Average earnings'), adB: L('Asgari ücret', 'Minimum wage'), renkA: DORT[0], renkB: DORT[2] })
        },
        tablo: () => sehirTablo([L('Asgari ücrete oranı', 'Share of minimum wage'), 'y', (s) => s.pay], [L('Ortalama kazanca oranı', 'Share of average earnings'), 'y', (s) => s.a.payOrt], [L('Hane gelirine oranı', 'Share of household income'), 'y', (s) => s.a.payHane]),
      },
    ],
  },
  {
    k: 'hak', ad: L('Yolcu hakları', 'Passenger entitlements'),
    a: () => L('Türkiye’de 65 yaş üstü, engelli ve refakatçi hakları 4736 sayılı Kanun ve 28931 sayılı Yönetmelik ile tüm illerde geçerlidir. Dünya şehirlerinde belgelenen kayıt sayısı sınırlıdır; kayıt bulunmaması hak bulunmadığı anlamına gelmez.', 'In Türkiye, entitlements for passengers aged 65 and over, persons with disabilities and companions apply in every province under Law No. 4736 and Regulation No. 28931. Records for world cities are limited; a missing record does not mean that no entitlement exists.'),
    l: [
      {
        b: L('Yolcu gruplarına göre haklar', 'Entitlements by passenger group'), genis: 1, n: () => G().filter((s) => s.a.hak).length,
        a: () => L('Her grup için ücretsiz, indirimli veya tutarı belgelenmemiş hakların şehir sayısı.', 'Number of cities with free travel, a discount, or an undocumented amount for each group.'),
        ciz(W) {
          const AD = [L('Ücretsiz', 'Free'), L('İndirimli', 'Discounted'), L('Tutarı belgelenmemiş', 'Amount not documented'), L('Kayıt yok', 'No record')]
          return bolgeli((b) => b).map(([ad, b]) => {
            const l = sehirler.filter((s) => s.id[0] === b)
            return `<h4>${ad}</h4>${parca([...HAKLAR, 'teacher'].map((k) => {
              const h = l.map((s) => (s.a.hak && k in s.a.hak ? s.a.hak[k] : undefined))
              const say = (f) => h.filter(f).length
              return [kod(k), [say((v) => v === 1), say((v) => v != null && v < 1), say((v) => v === null), say((v) => v === undefined)]]
            }), AD, W - 130, [DORT[0], DORT[3], DORT[2], '#d8c8e2'])}`
          }).join('')
        },
        tablo: () => sehirTablo(...[...HAKLAR, 'teacher'].map((k) => [`${kod(k)} (${L('indirim', 'discount')})`, 'hak', (s) => hakKaydi(s, k)])),
      },
      { b: L('Öğrenci indirimi', 'Student discount'), a: () => L('Tam ücrete göre indirim oranı. %100 ücretsiz yolculuk anlamına gelir.', 'Discount relative to the adult fare. 100% means free travel.'), n: () => G().filter((s) => s.a.hak?.student != null).length, ciz: () => siraCubuk((s) => (s.a.hak?.student != null ? s.a.hak.student * 100 : null), { yaz: (v) => yuzde(v, 1), n: 14 }), tablo: () => sehirTablo([L('Öğrenci indirimi', 'Student discount'), 'o', (s) => s.a.hak?.student], [L('Tam ücret', 'Adult fare'), '$', (s) => (s.a.hak?.student != null ? s.his : null)]) },
      {
        b: L('Dünya şehirlerinde belgelenen haklar', 'Documented entitlements in world cities'), n: () => sehirler.filter((s) => !turk(s) && s.a.hak).length,
        a: () => L('Tam ücrete göre indirim oranları. Koşulların tam metni sayfanın sonundaki Yolcu hakları tablosundadır.', 'Discounts relative to the adult fare. Full conditions are in the Passenger entitlements table at the end of the page.'),
        acik: () => ({ sutun: [[L('Şehir', 'City'), 'sehir'], ...HAKLAR.map((k) => [kod(k), 'hak'])], satir: sehirler.filter((s) => !turk(s) && s.a.hak).map((s) => [s.id, ...HAKLAR.map((k) => hakKaydi(s, k))]), sirala: 0, azalan: false, adim: 14 }),
      },
    ],
  },
  {
    k: 'abonman', ad: L('Abonman, tavan ve aktarma', 'Passes, caps and transfers'),
    a: () => L('Düzenli yolcular için aylık kart, ücret tavanı ve aktarma kurallarının etkisi. Yalnız kuralı belgelenen şehirler yer alır.', 'The effect of monthly passes, fare caps and transfer rules for regular passengers. Only cities with documented rules are included.'),
    l: [
      { b: L('Ayda 44 binişte tasarruf', 'Savings at 44 rides per month'), a: () => L('En ucuz aylık kart veya tavanın 44 tek binişe göre sağladığı tasarruf oranı.', 'Savings from the cheapest monthly pass or cap compared with 44 single rides.'), n: () => G().filter((s) => aylik(s, 44).kazanc > 0).length, ciz: () => siraCubuk((s) => { const a = aylik(s, 44); return a.kazanc > 0 ? (a.kazanc / a.duz) * 100 : null }, { yaz: (v) => yuzde(v, 1) }), tablo: () => sehirTablo([L('44 tek biniş', '44 single rides'), '$', (s) => (aylik(s, 44).kazanc > 0 ? sgp(s, aylik(s, 44).duz) : null)], [L('Kart veya tavanla', 'With pass or cap'), '$', (s) => (aylik(s, 44).kazanc > 0 ? sgp(s, aylik(s, 44).tutar) : null)], [L('Tasarruf', 'Savings'), '$', (s) => (aylik(s, 44).kazanc > 0 ? sgp(s, aylik(s, 44).kazanc) : null)]) },
      { b: L('Aylık kartın başa baş noktası', 'Break-even point of the monthly pass'), a: () => L('Aylık kartın tek biniş almaktan ucuz hâle geldiği biniş sayısı. Düşük sayı düzenli yolcu için avantajlıdır. Kesikli çizgi ayda 44 binişi gösterir.', 'Number of rides at which the monthly pass becomes cheaper than single tickets. A lower number favours regular passengers. The dashed line marks 44 rides per month.'), n: () => G().filter((s) => s.a.basabas).length, ciz: () => siraCubuk((s) => s.a.basabas, { yaz: (v) => sayi(v, 1), azalan: false, n: 25, esik: 44, esikAd: L('Ayda 44 biniş', '44 rides per month') }), tablo: () => ({ ...sehirTablo([L('Başa baş biniş', 'Break-even rides'), 'bir', (s) => s.a.basabas]), azalan: false }) },
      { b: L('Aktarma süresi', 'Transfer window'), a: () => L('İndirimli veya ücretsiz aktarma için tanınan en uzun süre.', 'Longest period allowed for a discounted or free transfer.'), n: () => G().filter(tavanlar).length, ciz: () => siraCubuk(tavanlar, { yaz: (v) => `${v} ${L('dk', 'min')}`, n: 14, ek: (s) => (s.aktarma.some((a) => a[1] === 0) ? L(', ücretsiz aktarma', ', free transfer') : '') }), tablo: () => sehirTablo([L('Süre (dk)', 'Window (min)'), 'tam', tavanlar], [L('Ücretsiz aktarma', 'Free transfer'), 'e', (s) => (tavanlar(s) ? +s.aktarma.some((a) => a[1] === 0) : null)]) },
    ],
  },
  {
    k: 'odeme', ad: L('Ödeme, özel hatlar ve mesafe', 'Payment, special services and distance'),
    a: () => L('Standart biletin dışında kalan maliyetler: kart bedeli, kartsız biniş, havalimanı ve gece hatları, uzun mesafe.', 'Costs beyond the standard ticket: card fees, travel without a card, airport and night services, and longer distances.'),
    l: [
      { b: L('Ulaşım kartının bedeli', 'Cost of the transit card'), a: () => L('Kart ücreti ve iade edilen depozitonun toplamı, satın alma gücüne göre.', 'Card fee plus refundable deposit, at purchasing power parity.'), n: () => G().filter((s) => kartUcret(s)?.[2] != null).length, ciz: () => siraCubuk((s) => { const k = kartUcret(s); return k?.[2] != null && k[2] + (k[3] ?? 0) > 0 ? sgp(s, k[2] + (k[3] ?? 0)) : null }, { yaz: dolar }), tablo: () => sehirTablo([L('Kart ücreti', 'Card fee'), '$', (s) => (kartUcret(s)?.[2] != null ? sgp(s, kartUcret(s)[2]) : null)], [L('Depozito', 'Deposit'), '$', (s) => (kartUcret(s)?.[3] != null ? sgp(s, kartUcret(s)[3]) : null)]) },
      {
        b: L('Kartlı ve kartsız biniş', 'Travel with and without a card'), n: () => G().filter((s) => kartUcret(s)?.[1] && kartsiz(s)?.[1]).length,
        a: () => L('Ulaşım kartı ile tek kullanımlık bilet, banka kartı veya nakit arasındaki fark. Farkın en yüksek olduğu şehirler gösterilir.', 'Transit card fare compared with a single-use ticket, bank card or cash. Cities with the largest difference are shown.'),
        ciz: () => {
          const l = G().filter((s) => kartUcret(s)?.[1] && kartsiz(s)?.[1]).sort((a, b) => kartsiz(b)[1] / kartUcret(b)[1] - kartsiz(a)[1] / kartUcret(a)[1])
          return l.length ? halter(l.slice(0, 14).map((s) => ({ ad: s.ad, id: s.id, vurgu: s.id === durum.sehir, a: sgp(s, kartUcret(s)[1]), b: sgp(s, kartsiz(s)[1]) })), { yaz: dolar, adA: L('Ulaşım kartı', 'Transit card'), adB: L('Kartsız', 'Without card'), renkA: DORT[0], renkB: DORT[2] }) : null
        },
        tablo: () => sehirTablo(...[KART, ...DIGER, baslik('Telefonla QR')].map((k) => [k, '$', (s) => { const x = s.kart.find((y) => y[0] === k); return x?.[1] != null ? sgp(s, x[1]) : null }])),
      },
      { b: L('Havalimanı ücreti', 'Airport fares'), a: () => L('Şehrin en ucuz havalimanı hattının standart bilete oranı. Kesikli çizgi standart ücreti gösterir.', 'Cheapest documented airport service relative to the standard fare. The dashed line marks the standard fare.'), n: () => G().filter((s) => s.ozel.some((o) => o[0] === HAVA)).length, ciz: () => siraCubuk((s) => { const h = s.ozel.filter((o) => o[0] === HAVA && o[2]); return h.length && s.u ? Math.min(...h.map((o) => o[2])) / s.u : null }, { yaz: katlik, n: 14, esik: 1, esikAd: L('Standart ücret', 'Standard fare') }), tablo: () => ozelTablo((o) => o[0] === HAVA) },
      { b: L('Gece, ekspres ve saate bağlı ücretler', 'Night, express and time-based fares'), a: () => L('Ekspres, gece, hafta sonu, yoğun ve sakin saat ürünlerinin standart ücrete oranı.', 'Express, night, weekend, peak and off-peak products relative to the standard fare.'), n: () => G().filter((s) => s.ozel.some((o) => o[0] !== HAVA)).length, acik: () => ozelTablo((o) => o[0] !== HAVA) },
      {
        b: L('5 ve 10 kilometrelik yolculuk', '5 and 10 kilometre journeys'), genis: 1, n: () => G().filter((s) => s.km5 != null).length,
        a: () => L('Mesafe, bölge veya istasyon sayısına göre ücretlendirme yapan şehirlerde iki yolculuğun ücreti, satın alma gücüne göre. En yüksek 10 km ücretleri gösterilir.', 'Fares for both journeys, at purchasing power parity, in cities that charge by distance, zone or number of stations. The highest 10 km fares are shown.'),
        ciz: () => {
          const l = G().filter((s) => s.km5 != null && s.km10 != null).sort((a, b) => sgp(b, b.km10) - sgp(a, a.km10))
          return l.length ? halter(l.slice(0, 18).map((s) => ({ ad: s.ad, id: s.id, vurgu: s.id === durum.sehir, a: sgp(s, s.km5), b: sgp(s, s.km10) })), { yaz: dolar, adA: '5 km', adB: '10 km', renkA: DORT[0], renkB: DORT[2] }) : null
        },
        tablo: () => sehirTablo(['5 km', '$', (s) => (s.km5 != null ? sgp(s, s.km5) : null)], ['10 km', '$', (s) => (s.km10 != null ? sgp(s, s.km10) : null)]),
      },
    ],
  },
  {
    k: 'ag', ad: L('Ulaşım ağı ve kullanım', 'Networks and ridership'),
    a: () => L('Ağ uzunluğu, yolculuk ve destek verileri kurumların farklı yıl ve sınırlarla yayımladığı değerlerdir. Doğrudan karşılaştırma yapılırken kapsam farkı dikkate alınmalıdır.', 'Network length, ridership and subsidy figures are published by operators for different years and boundaries. Differences in scope should be considered when comparing them.'),
    l: [
      {
        b: L('Hizmet veren ulaşım türleri', 'Modes in service'), genis: 1, n: () => G().length,
        a: () => L('Her türün kaç şehirde bulunduğu ve diğer türlerle ortak bilet geçerli olup olmadığı. Tek tür bulunan şehirler ayrı gösterilir.', 'Number of cities with each mode and whether a ticket is shared with other modes. Cities with a single mode are shown separately.'),
        ciz: (W) => bolgeli((b) => b).map(([ad, b]) => `<h4>${ad}</h4>${parca(['bus', 'metro', 'tram', 'ferry'].map((k) => [kod(k), A.mod[k + b]]), [L('Ortak bilet', 'Shared ticket'), L('Ayrı bilet', 'Separate ticket'), L('Şehirdeki tek tür', 'Only mode in the city'), L('Hizmet yok', 'No service')], W - 130, [DORT[0], DORT[3], DORT[2], '#d8c8e2'])}`).join(''),
        tablo: () => sehirTablo([L('Hizmet veren tür', 'Modes in service'), 'tam', (s) => s.a.entegre[2]], [L('Ortak biletli tür', 'Modes with shared ticket'), 'tam', (s) => s.a.entegre[0]], [L('Aktarma hakkı olan tür', 'Modes with transfer right'), 'tam', (s) => s.a.entegre[1]]),
      },
      { b: L('Raylı ağ uzunluğu', 'Rail network length'), a: () => L('Metro, tramvay ve kent içi tren hatlarının toplamı.', 'Total of metro, tram and urban rail lines.'), n: () => G().filter((s) => s.ray).length, ciz: () => siraCubuk((s) => s.ray || null, { yaz: km }), tablo: () => sehirTablo([L('Raylı ağ (km)', 'Rail network (km)'), 'bir', (s) => s.ray], [L('Metro (km)', 'Metro (km)'), 'bir', (s) => s.metro], [L('Tramvay (km)', 'Tram (km)'), 'bir', (s) => s.tram]) },
      { b: L('Milyon kişi başına raylı ağ', 'Rail network per million residents'), a: () => L('Ağ uzunluğunun şehir nüfusuna oranı. Banliyö hatları ağa dâhil olan şehirlerde değer yüksek çıkar.', 'Network length relative to city population. Values are higher where suburban lines are included.'), n: () => G().filter((s) => s.ray).length, ciz: () => siraCubuk((s) => rayKisi(s) || null, { yaz: km }), tablo: () => sehirTablo([L('Milyon kişi başına km', 'Km per million residents'), 'bir', rayKisi], [L('Nüfus', 'Population'), 'tam', (s) => (s.ray == null ? null : s.nufus)]) },
      { b: L('Toplu taşımanın yolculuklardaki payı', 'Public transport share of trips'), a: () => `${L('Kentteki yolculukların toplu taşımayla yapılan bölümü.', 'Share of urban trips made by public transport.')} ${uc((s) => s.tpay, (v) => yuzde(v, 1))}`, n: () => G().filter((s) => s.tpay != null).length, ciz: () => siraCubuk((s) => s.tpay, { yaz: (v) => yuzde(v, 1) }), tablo: () => sehirTablo([L('Toplu taşıma payı', 'Public transport share'), 'y', (s) => s.tpay]) },
      { b: L('Yıllık yolculuk', 'Annual ridership'), a: () => L('Şehrin toplu taşıma kurumlarının açıkladığı yıllık yolculuk sayısı.', 'Annual trips as reported by the transport operators of the city.'), n: () => G().filter((s) => s.yolcu).length, ciz: () => siraCubuk((s) => s.yolcu, { yaz: (v) => (v >= 1e9 ? `${sayi(v / 1e9, 2)} ${L('milyar', 'bn')}` : `${sayi(v / 1e6, v < 1e7 ? 1 : 0)} ${L('milyon', 'm')}`), ek: (s) => ` (${s.yolcuYil})` }), tablo: () => sehirTablo([L('Yıllık yolculuk', 'Annual ridership'), 'tam', (s) => s.yolcu], [L('Yıl', 'Year'), 'm', (s) => (s.yolcu ? s.yolcuYil : null)], [L('Kişi başı yıllık yolculuk', 'Trips per capita per year'), 'bir', (s) => s.a.kisi]) },
      {
        b: L('Ücret ve toplu taşıma kullanımı', 'Fare and public transport use'), n: () => G().filter((s) => s.tpay).length,
        a: () => { const l = G().filter((s) => s.tpay); return `${L('Satın alma gücüne göre ücret ile toplu taşımanın yolculuklardaki payı.', 'Fare at purchasing power parity and the public transport share of trips.')} ${l.length > 9 ? iliski(spearman(l.map((s) => [s.his, s.tpay]))) : ''}` },
        ciz(W) {
          const l = G().filter((s) => s.tpay)
          return l.length > 9 ? (durum.kapsam ? '' : gosterge(BOLGE)) + dagilim(l.map((s) => ({ x: s.his, y: s.tpay, renk: renk(s), id: s.id, ad: s.ad, vurgu: s.id === durum.sehir, ip: `${s.ad}: ${dolar(s.his)}, ${L('pay', 'share')} ${yuzde(s.tpay, 1)}` })), { W, xs: [0.25, 0.5, 1, 2, 4], ys: [2, 5, 10, 20, 40, 80], yazX: (v) => `$${sayi(v, 2)}`, yazY: (v) => yuzde(v), adX: L('Tek biniş ücreti (logaritmik)', 'Single fare (log scale)'), ad: this.b }) : null
        },
        tablo: () => sehirTablo([L('Ücret', 'Fare'), '$', (s) => (s.tpay ? s.his : null)], [L('Toplu taşıma payı', 'Public transport share'), 'y', (s) => s.tpay]),
      },
      {
        b: L('İşletme yapısı', 'Operator type'), n: () => G().length, a: () => L('Toplu taşımayı yürüten kurumların yapısına göre şehir sayısı.', 'Number of cities by the type of operator running public transport.'),
        ciz: (W) => { const T = ['mixed', 'public', 'municipal', 'private']; return parca(bolgeli((b) => T.map((t) => sehirler.filter((s) => s.id[0] === b && s.a.isletme === t).length)), T.map(kod), W - 130) },
        tablo: () => sehirTablo([L('İşletme yapısı', 'Operator type'), 'k', (s) => s.a.isletme]),
      },
      { b: L('Yolculuk başına kamu desteği', 'Public subsidy per trip'), a: () => L('İşletme desteğinin yolculuk başına düşen tutarı, döviz kuruyla ABD doları. Veri az sayıda şehir için yayımlanmıştır.', 'Operating subsidy per trip in US dollars at exchange rates. Published for a small number of cities only.'), n: () => G().filter((s) => s.a.destek).length, ciz: () => siraCubuk((s) => s.a.destek, { yaz: dolar }), tablo: () => sehirTablo([L('Yolculuk başına destek', 'Subsidy per trip'), '$', (s) => s.a.destek], [L('Ücret, kurla', 'Fare, exchange rate'), '$', (s) => (s.a.destek ? s.usd : null)]) },
    ],
  },
  {
    k: 'gecmis', ad: L('Ücret geçmişi', 'Fare history'),
    a: () => L('2015 sonrası ücret değişimi. Geçmiş kayıtlar büyük şehirlerde yoğunlaştığından sonuçlar tüm şehirlere genellenemez.', 'Fare changes since 2015. Historical records are concentrated in large cities, so the results cannot be generalised to all cities.'),
    l: [
      {
        b: L('2015’ten bugüne ücret endeksi', 'Fare index since 2015'), genis: 1, n: () => seri().length,
        a: () => L(`Yerel para birimiyle ücret, 2015 = 100. Çizgi, on iki yılın tamamında kaydı bulunan ${seri().length} şehrin ortancasıdır${seri().length > 4 ? '; bant, şehirlerin ortadaki yarısını kapsar' : ''}. 2015 kaydı bulunan bir şehir seçildiğinde ayrıca çizilir.`, `Fares in local currency, 2015 = 100. The line is the median of the ${seri().length} cities with records for all twelve years${seri().length > 4 ? '; the band covers the middle half of cities' : ''}. A selected city with a 2015 record is drawn separately.`),
        ciz(W) {
          const l = seri()
          if (!l.length) return null
          const y = YILLAR.map((_, i) => l.map((s) => (s.a.panel[i] / s.a.panel[0]) * 100).sort((a, b) => a - b))
          const c = [{ ad: L('Ortanca', 'Median'), d: y.map(ortanca), renk: DUNYA }]
          const s = bul.get(durum.sehir)
          if (s?.a.panel[0]) c.push({ ad: s.ad, d: s.a.panel.map((v) => (v == null ? null : (v / s.a.panel[0]) * 100)), renk: TR })
          const bant = l.length > 4 ? y.map((d) => [ceyrek(d, 0.25), ceyrek(d, 0.75)]) : null
          return (c.length > 1 ? gosterge(c.map((x) => [x.ad, x.renk])) : '') + cizgi(c, { W, xs: YILLAR, bant, ys: [100, 125, 150, 200, 300, 500, 1000, 2000], yazY: sayi, ad: this.b, satirIp: (i) => `${YILLAR[i]}: ${c.filter((x) => x.d[i] != null).map((x) => `${x.ad} ${sayi(x.d[i])}`).join(', ')}${bant ? `, ${L('orta yarı', 'middle half')} ${sayi(bant[i][0])}-${sayi(bant[i][1])}` : ''}` })
        },
        tablo: () => ({ ...sehirTablo(...YILLAR.map((y, i) => [y, 'tam', (s) => (s.a.panel[0] && s.a.panel[i] != null ? (s.a.panel[i] / s.a.panel[0]) * 100 : null)])), sirala: 13 }),
      },
      {
        b: L('Şehir başına kayıtlı yıl', 'Recorded years per city'), genis: 1, n: () => G().length,
        a: () => L(`2015-2026 arasında ücreti bilinen yıl sayısına göre şehirler. On iki yılı dolu ${A.panel.dengeli} şehrin ${A.panel.gozlem} tanesinde her yıl doğrudan gözlemdir. Boş yıllar tahminle doldurulmaz; zaman karşılaştırması için yılları dolu şehirler kullanılmalıdır.`, `Cities by the number of years with a known fare in 2015-2026. All twelve years are filled in ${A.panel.dengeli} cities, ${A.panel.gozlem} of them with direct observations throughout. Gaps are not imputed; comparisons over time should use cities with complete years.`),
        ciz(W) {
          const b = BOLGE.filter((_, i) => !durum.kapsam || (durum.kapsam === 'T') === !i)
          const d = YILLAR.map((_, i) => {
            const l = G().filter((s) => yilSayisi(s) === i + 1)
            const [t, g] = [l.filter(turk).length, l.filter((s) => !turk(s)).length]
            return [String(i + 1), durum.kapsam === 'T' ? [t] : durum.kapsam ? [g] : [t, g], `${i + 1} ${L('yıl', i ? 'years' : 'year')}: ${l.length} ${L('şehir', 'cities')}`]
          })
          return sutun(d, { W, adlar: b.map((x) => x[0]), renk: b.map((x) => x[1]), ad: this.b, eksenAd: L('Kayıtlı yıl sayısı', 'Number of recorded years') })
        },
        tablo: () => sehirTablo([L('Kayıtlı yıl', 'Recorded years'), 'tam', yilSayisi]),
      },
      { b: L('Son bir yılda reel artış', 'Real increase over the past year'), a: () => L('Ücret artışının yıllık enflasyondan arındırılmış hâli. Sıfırın üzerindeki değer, ücretin enflasyondan hızlı arttığını gösterir.', 'Fare change after adjusting for annual inflation. A value above zero means fares rose faster than inflation.'), n: () => G().filter((s) => reel(s) != null).length, ciz: () => siraCubuk(reel, { yaz: isaret, ek: (s) => L(`, ücret ${isaret(artis(s))}, enflasyon ${yuzde(s.enf, 1)}`, `, fare ${isaret(artis(s))}, inflation ${yuzde(s.enf, 1)}`) }), tablo: () => sehirTablo([L('Reel değişim', 'Real change'), 'y', reel], [L('Ücret artışı', 'Fare change'), 'y', artis], [L('Enflasyon', 'Inflation'), 'y', (s) => (artis(s) == null ? null : s.enf)]) },
      { b: L('Reel olarak en çok gerileyen ücretler', 'Largest real decreases'), a: () => L('Enflasyona göre en fazla ucuzlayan şehirler.', 'Cities where fares fell furthest behind inflation.'), n: () => G().filter((s) => reel(s) != null).length, ciz: () => siraCubuk(reel, { yaz: isaret, azalan: false }), tablo: () => ({ ...sehirTablo([L('Reel değişim', 'Real change'), 'y', reel]), azalan: false }) },
      { b: L('Yıllık ortalama artış', 'Average annual increase'), a: () => L('En az üç yıllık kaydı bulunan şehirlerde, ilk ve son kayıt arasındaki yıllık bileşik artış. Dönemler şehre göre değişir.', 'Compound annual increase between the first and last record in cities with at least three years of data. Periods vary by city.'), n: () => G().filter(yillik).length, ciz: () => siraCubuk((s) => yillik(s)?.v, { yaz: (v) => yuzde(v, 1), ek: (s) => ` (${yillik(s).a[0].slice(0, 4)}-${yillik(s).b[0].slice(0, 4)})` }), tablo: () => sehirTablo([L('Yıllık artış', 'Annual increase'), 'y', (s) => yillik(s)?.v], [L('İlk kayıt', 'First record'), 't', (s) => yillik(s)?.a[0]], [L('Son kayıt', 'Last record'), 't', (s) => yillik(s)?.b[0]]) },
      {
        b: L('Geçmiş veri kapsamı', 'Historical coverage'), n: () => sehirler.length, a: () => L('Her yıl için kaydı bulunan şehir sayısı. Taşınan değerler, son bilinen ücretin o yıl da geçerli olduğu şehirlerdir.', 'Number of cities with a record for each year. Carried forward values are cities where the last known fare was still in effect.'),
        ciz(W) {
          const b = [BOLGE[0], BOLGE[1], [L('Taşınan değer', 'Carried forward'), DORT[2]]]
          return sutun(A.kapsam.map(([y, t, g, d, e]) => [String(y), [t, g, d], `${y}: ${L('Türkiye', 'Türkiye')} ${t}, ${L('dünya', 'world')} ${g}, ${L('taşınan', 'carried forward')} ${d}, ${L('eksik', 'missing')} ${e}`]), { W, adlar: b.map((x) => x[0]), renk: b.map((x) => x[1]), ad: this.b })
        },
        tablo: () => ({ sutun: [[L('Yıl', 'Year'), 'm'], ['Türkiye', 'tam'], [L('Dünya', 'World'), 'tam'], [L('Taşınan', 'Carried forward'), 'tam'], [L('Eksik', 'Missing'), 'tam']], satir: A.kapsam.map((r) => [String(r[0]), ...r.slice(1)]) }),
      },
    ],
  },
  {
    k: 'kalite', ad: L('Veri kalitesi', 'Data quality'),
    a: () => L(`Veri setinde ${sayi(A.kalite.kaynak[0])} kaynak kaydı bulunur. ${sayi(A.kalite.dogrulama[0] + A.kalite.dogrulama[1])} doğrulama işleminin ${sayi(A.kalite.dogrulama[0])} tanesi sonuçlanmıştır. Sonuçsuz kalanlar konu bazında birleştirildiğinde ${A.kalite.acikSehir} şehirde ${toplamAcik} konu açıktır.`, `The data set holds ${sayi(A.kalite.kaynak[0])} source records. ${sayi(A.kalite.dogrulama[0])} of ${sayi(A.kalite.dogrulama[0] + A.kalite.dogrulama[1])} verification checks were resolved. Grouped by topic, the rest leave ${toplamAcik} topics open in ${A.kalite.acikSehir} cities.`),
    l: [
      {
        b: L('Ücret kaynağının sınıfı', 'Tier of the fare source'), n: () => G().length, a: () => L('A işletmenin kendi sayfası veya belgesi, B kurumsal tarama, C haber veya ikincil kaynaktır.', 'A is the operator’s own page or document, B an institutional search, C news or a secondary source.'),
        ciz: (W) => parca(bolgeli((b) => A.kalite.kademe.map((k) => k[b === 'T' ? 1 : 2])), ['A', 'B', 'C'], W - 130, [DORT[0], DORT[3], DORT[2]]),
        tablo: () => ({ sutun: [[L('Sınıf', 'Tier'), 'm'], ['Türkiye', 'tam'], [L('Dünya', 'World'), 'tam']], satir: A.kalite.kademe }),
      },
      {
        b: L('Doğrulama ve ikinci inceleme', 'Verification and second review'), n: () => A.kalite.ikinci.reduce((a, b) => a + b, 0), birim: L('ikinci inceleme', 'second reviews'),
        a: () => L('İkinci inceleme, seçilen kayıtların bağımsız olarak yeniden okunmasıdır. Uyum katsayısı (kappa) 0,67’dir.', 'The second review is an independent re-reading of selected records. The agreement coefficient (kappa) is 0.67.'),
        ciz: (W) => parca([[L('Doğrulama', 'Verification'), A.kalite.dogrulama]], [L('Sonuçlandı', 'Resolved'), L('Sonuçlanmadı', 'Unresolved')], W - 130, [DORT[0], '#d8c8e2']) + parca([[L('İkinci inceleme', 'Second review'), A.kalite.ikinci]], ['agree', 'minor_diff', 'disagree'].map(kod), W - 130, [DORT[0], DORT[2], DORT[1]]),
        tablo: () => ({ sutun: [[L('Sonuç', 'Result'), 'm'], [L('Kayıt', 'Records'), 'tam']], satir: [[L('Doğrulama: sonuçlandı', 'Verification: resolved'), A.kalite.dogrulama[0]], [L('Doğrulama: sonuçlanmadı', 'Verification: unresolved'), A.kalite.dogrulama[1]], ...['agree', 'minor_diff', 'disagree'].map((k, i) => [`${L('İkinci inceleme', 'Second review')}: ${kod(k)}`, A.kalite.ikinci[i]])] }),
      },
      {
        b: L('Açık kalan kontroller', 'Checks still open'), genis: 1, n: () => A.kalite.acikSehir, birim: L('şehirde açık konu', 'cities with an open topic'),
        a: () => L('En az bir kez sonuçsuz kalan kontrollerin konu bazında bugünkü durumu. Konu, sonraki bir kontrolde doğrulandığında veya güncel kaynağı kurumsal olduğunda kapanır. Bu şekil tüm şehirleri kapsar.', 'Current state, by topic, of checks that were unresolved at least once. A topic closes when a later check verifies it or its current source is institutional. This figure covers all cities.'),
        ciz: (W) => parca(A.kalite.acik.map(([k, a, b]) => [kod(k), [a, b]]), [kod('open'), kod('closed')], W - 130, [DORT[1], DORT[0]]),
        tablo: () => ({ sutun: [[L('Konu', 'Topic'), 'k'], [kod('open'), 'tam'], [kod('closed'), 'tam']], satir: A.kalite.acik, sirala: 1 }),
      },
      {
        b: L('Ücret tarihinin dayanağı', 'Basis of the effective date'), genis: 1, n: () => sehirler.length, a: () => L('Ücretin ve yürürlük tarihinin hangi tür kaynağa dayandığı. Bu şekil tüm şehirleri kapsar.', 'Type of source supporting the fare and its effective date. This figure covers all cities.'),
        ciz: () => cubuk(Object.entries(A.kalite.tarih).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ ad: kod(k), v })), { yaz: sayi }),
        tablo: () => ({ sutun: [[L('Durum', 'State'), 'k'], [L('Şehir', 'Cities'), 'tam']], satir: Object.entries(A.kalite.tarih), sirala: 1 }),
      },
    ],
  },
]
const seri = () => G().filter((s) => s.a.panel.every((v) => v != null))
function ozelTablo(f) {
  return { sutun: [[L('Şehir', 'City'), 'sehir'], [L('Tür', 'Type'), 'm'], [L('Hizmet', 'Service'), 'm'], [L('Ücret', 'Fare'), '$'], [L('Standarda oranı', 'Ratio to standard'), 's']], satir: G().flatMap((s) => s.ozel.filter(f).map((o) => [s.id, o[0], o[1], o[2] != null ? sgp(s, o[2]) : null, o[2] != null && s.u ? o[2] / s.u : null])), sirala: 4, adim: 14 }
}

// ---------- Sayfa ----------
const $ = (q, k = document) => k.querySelector(q)
const govde = $('.an-govde')
const sayac = (n, birim) => `<span class="an-n">${sayi(n)} ${birim ?? L('şehir', n === 1 ? 'city' : 'cities')}</span>`

govde.innerHTML = `
  <section id="siralama" class="an-bolum"><div class="kap">
    <h2>${L('Genel sıralama', 'Overall ranking')}</h2>
    <p class="an-giris">${L('Her şehir beş başlıkta 0 ile 100 arasında puanlanır. Puan, şehrin o başlıkta diğer şehirlerin yüzde kaçından iyi durumda olduğunu gösterir. Genel puan, aşağıdaki ağırlıklarla hesaplanan ortalamadır. Verisi bulunmayan başlık hesaba katılmaz ve veri sütununda belirtilir. Ağırlıklar bu site için belirlenmiştir, değiştirildiğinde sıralama yeniden hesaplanır.', 'Each city is scored from 0 to 100 under five headings. A score shows the share of other cities that the city outperforms. The overall score is the weighted mean using the weights below. Headings without data are left out and reflected in the data column. The weights were set for this site; the ranking is recalculated when they change.')}</p>
    <div class="an-agirlik">${PUAN.map((p, i) => `<label><b>${p.ad}</b><span>${p.acik}</span><span class="an-kaydir"><input type="range" min="0" max="5" step="1" value="${p.w}" data-i="${i}" aria-label="${p.ad}, ${L('ağırlık', 'weight')}"><output>${p.w}</output></span></label>`).join('')}</div>
    <div class="an-arac"><input type="search" id="an-ara" autocomplete="off" placeholder="${L('Şehir veya ülke ara', 'Search city or country')}" aria-label="${L('Şehir veya ülke ara', 'Search city or country')}"><label class="an-tam"><input type="checkbox" id="an-tam">${L('Yalnız beş başlıkta da verisi olanlar', 'Only cities with data under all five headings')}</label><button type="button" class="dugme d-cam" id="an-sifirla">${L('Ağırlıkları sıfırla', 'Reset weights')}</button><button type="button" class="dugme d-koyu" id="an-sira-indir">${L('CSV indir', 'Download CSV')}</button></div>
    <div id="an-sira"></div>
  </div></section>
  ${BOLUMLER.map((b, i) => `<section id="${b.k}" class="an-bolum"><div class="kap"><h2>${b.ad}</h2><p class="an-giris"></p><div class="an-izgara">${b.l.map((f, j) => `<figure class="an-sekil${f.genis ? ' genis' : ''}" data-f="${i}-${j}"><figcaption><h3>${f.b}</h3><p></p></figcaption><div class="an-cizim"></div>${f.tablo ? `<details><summary>${L('Tablo olarak göster', 'Show as table')}</summary><div></div></details>` : ''}</figure>`).join('')}</div></div></section>`).join('')}
  <section id="tablolar" class="an-bolum"><div class="kap">
    <h2>${L('Tüm veri tabloları', 'All data tables')}</h2>
    <p class="an-giris">${L(`Veri setinin kayıtları ${Object.keys(TABLO).length} tabloda, toplam ${sayi(Object.values(A.tablo).reduce((a, b) => a + b, 0))} satırda sunulur. Tablolar sıralanabilir, aranabilir ve CSV olarak indirilebilir. Tutarlar yerel para birimiyledir.`, `The records of the data set are presented in ${Object.keys(TABLO).length} tables with ${sayi(Object.values(A.tablo).reduce((a, b) => a + b, 0))} rows in total. Tables can be sorted, searched and downloaded as CSV. Amounts are in local currency. Free-text notes are shown in the original language of the record.`)}</p>
    <div class="an-arac">
      <label class="secim"><span>${L('Tablo', 'Table')}</span><select id="an-tablo-sec">${Object.entries(TABLO).map(([k, ad]) => `<option value="${k}">${ad} (${sayi(A.tablo[k])})</option>`).join('')}</select></label>
      <input type="search" id="an-tablo-ara" autocomplete="off" placeholder="${L('Tabloda ara', 'Search in table')}" aria-label="${L('Tabloda ara', 'Search in table')}">
      <button type="button" class="dugme d-koyu" id="an-tablo-indir">${L('CSV indir', 'Download CSV')}</button>
      <a class="dugme d-limon" href="https://github.com/Ayberkrk/indi-bindi/raw/main/veri/Global_Transit_Fare_Atlas_GTFA.xlsx">${L('Excel dosyası', 'Excel file')}</a>
    </div>
    <p class="an-tablo-sayi" role="status"></p>
    <div id="an-tablo"></div>
  </div></section>`

$('.an-icindekiler').innerHTML = [['siralama', L('Genel sıralama', 'Overall ranking')], ...BOLUMLER.map((b) => [b.k, b.ad]), ['tablolar', L('Tüm veri tabloları', 'All data tables')]].map(([k, ad]) => `<a href="#${k}">${ad}</a>`).join('')
$('.an-ozet').innerHTML = [
  [sayi(sehirler.length), L('şehir', 'cities')],
  [sayi(ulkeler.length), L('ekonomi', 'economies')],
  [dolar(ORTANCA_TR), L('ortanca ücret, Türkiye', 'median fare, Türkiye')],
  [dolar(ORTANCA_DUNYA), L('ortanca ücret, dünya', 'median fare, world')],
  [gunluk(ortanca(sehirler.filter(ucretli).map((s) => s.dk))), L('ortanca çalışma süresi', 'median working time')],
  [sayi(Object.values(A.tablo).reduce((a, b) => a + b, 0)), L('veri satırı', 'data rows')],
].map(([v, a]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')

// Genel sıralama tablosu
const SIRA_SUTUN = [[L('Sıra', 'Rank'), 'tam'], [L('Şehir', 'City'), 'sehir'], [L('Genel puan', 'Overall score'), 'bir'], [L('Ülke', 'Country'), 'm'], ...PUAN.map((p) => [p.ad, 'tam']), [L('Veri', 'Data'), 'o'], [L('Ücret', 'Fare'), '$'], [L('Ücret, kurla', 'Fare, exchange rate'), '$'], [L('Çalışma süresi (dk)', 'Working time (min)'), 'bir'], [L('Gelire oranı (%)', 'Share of income (%)'), 's'], [L('44 biniş / asgari ücret', '44 rides / minimum wage'), 'y'], [L('Öğrenci indirimi', 'Student discount'), 'o'], [L('Raylı ağ (km)', 'Rail network (km)'), 'bir'], [L('Toplu taşıma payı', 'Public transport share'), 'y'], [L('Bir yıllık artış', 'One-year change'), 'y'], [L('Nüfus', 'Population'), 'tam']]
const siraSatir = () => {
  const q = sade($('#an-ara').value)
  return G().filter((s) => (s.girer || !durum.tam) && (!q || `${s.ara} ${s.ulkeAra.join(' ')}`.includes(q))).map((s) => [s.sira, s.id, s.puan, s.ulke, ...s.bilesen, s.veri, s.his, s.usd, s.dk, s.gelir, s.pay, s.a.hak?.student, s.ray, s.tpay, artis(s), s.nufus]).sort((a, b) => (a[0] ?? 999) - (b[0] ?? 999))
}
function siralama() {
  const satir = siraSatir()
  if (!satir.length) $('#an-sira').innerHTML = `<p class="an-bos">${L('Aramanızla eşleşen şehir bulunamadı.', 'No matching city was found.')}</p>`
  else tablo($('#an-sira'), { sutun: SIRA_SUTUN, satir, ad: L('Genel sıralama', 'Overall ranking'), sirala: 0, azalan: false, adim: 25, vurgu: [1, durum.sehir], ilk: true })
  secili()
}
function secili() {
  const s = bul.get(durum.sehir)
  const yer = (d, kucuk) => { const g = sehirler.filter((x) => d(x) != null); return d(s) == null ? null : `${g.filter((x) => (kucuk ? d(x) < d(s) : d(x) > d(s))).length + 1}/${g.length}` }
  $('.an-secili').innerHTML = s ? `<b>${s.ad}</b> ${[s.sira && L(`genel sıralama ${s.sira}/${sehirler.filter((x) => x.girer).length}`, `overall rank ${s.sira}/${sehirler.filter((x) => x.girer).length}`), L(`en düşük ücret ${yer((x) => x.his, true)}`, `lowest fare ${yer((x) => x.his, true)}`), s.dk != null && L(`en kısa çalışma süresi ${yer((x) => x.dk, true)}`, `shortest working time ${yer((x) => x.dk, true)}`)].filter(Boolean).join(', ')}. <a href="./index.html#/${s.yol}">${L('Şehir sayfası', 'City page')}</a>` : L('Grafikteki bir şehre dokunarak da seçim yapabilirsiniz.', 'You can also select a city from any chart.')
}

function sekiller() {
  for (const b of BOLUMLER) $(`#${b.k} .an-giris`).textContent = b.a()
  for (const el of document.querySelectorAll('.an-sekil')) {
    const [i, j] = el.dataset.f.split('-')
    const f = BOLUMLER[i].l[j]
    const n = f.n()
    const c = $('.an-cizim', el)
    $('figcaption p', el).innerHTML = `${kacir(f.a())} ${sayac(n, f.birim)}`
    const bos = `<p class="an-bos">${L('Seçilen kapsamda bu grafik için yeterli veri bulunmamaktadır.', 'There is not enough data for this chart in the selected scope.')}</p>`
    if (f.acik) {
      const t = f.acik()
      if (t.satir.length) tablo(c, { ...t, ad: f.b, vurgu: [0, durum.sehir] })
      else c.innerHTML = bos
    } else c.innerHTML = (n && f.ciz(c.clientWidth)) || bos
    const d = $('details', el)
    if (!d) continue
    d.hidden = !n
    const ac = () => {
      const t = f.tablo()
      tablo($('div', d), { sirala: t.sutun[0][1] === 'sehir' ? 2 : null, adim: 15, ...t, ad: f.b, vurgu: [0, durum.sehir] })
    }
    d.ontoggle = () => d.open && ac()
    if (d.open) ac()
  }
}
const yenile = () => (siralama(), sekiller())

// Süzgeçler
$('#an-sehir').innerHTML = `<option value="">${L('Seçilmedi', 'None')}</option>${[['T', BOLGE[0][0]], ['G', BOLGE[1][0]]].map(([b, ad]) => `<optgroup label="${ad}">${sehirler.filter((s) => s.id[0] === b).sort((a, c) => a.ad.localeCompare(c.ad, YEREL)).map((s) => `<option value="${s.id}">${s.ad}</option>`).join('')}</optgroup>`).join('')}`
const sec = (id) => {
  durum.sehir = $('#an-sehir').value = id
  yenile()
}
$('#an-sehir').onchange = (e) => sec(e.target.value)
for (const b of document.querySelectorAll('[data-kapsam]'))
  b.onclick = () => {
    durum.kapsam = b.dataset.kapsam
    for (const x of document.querySelectorAll('[data-kapsam]')) x.setAttribute('aria-pressed', x === b)
    yenile()
  }
govde.addEventListener('click', (e) => {
  const h = e.target.closest('.an-cizim [data-id]')
  if (h?.dataset.id) sec(h.dataset.id === durum.sehir ? '' : h.dataset.id)
})
const ilkAgirlik = PUAN.map((p) => p.w)
const agirlik = (i, v) => {
  PUAN[i].w = v
  const k = $(`[data-i="${i}"]`)
  k.value = k.nextElementSibling.value = v
}
for (const k of document.querySelectorAll('.an-agirlik input')) k.oninput = () => (agirlik(+k.dataset.i, +k.value), puanla(), siralama())
$('#an-sifirla').onclick = () => (ilkAgirlik.forEach((v, i) => agirlik(i, v)), puanla(), siralama())
$('#an-tam').onchange = (e) => ((durum.tam = e.target.checked), puanla(), siralama())
$('#an-ara').oninput = siralama
$('#an-sira-indir').onclick = () => indir(L('genel-siralama', 'overall-ranking'), SIRA_SUTUN, siraSatir())

// Tam tablolar, istendiğinde indirilir.
const depo = new Map()
let acikTablo
async function tabloAc() {
  const k = $('#an-tablo-sec').value
  const kutu = $('#an-tablo')
  if (!depo.has(k)) depo.set(k, fetch(`./tablolar/${k}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))))
  let t
  try {
    t = await depo.get(k)
  } catch {
    depo.delete(k)
    kutu.innerHTML = `<p class="an-bos">${L('Tablo yüklenemedi. Bağlantınızı denetleyip tabloyu yeniden seçin.', 'The table could not be loaded. Check your connection and select the table again.')}</p>`
    return
  }
  if ($('#an-tablo-sec').value !== k) return
  let st = [...(t.sehir ? [[sutunAdi('city'), 'sehir']] : []), ...t.sutun.map(([a, tur]) => [sutunAdi(a), tur])]
  let satir = t.satir
  if (k === 'sozluk') {
    const at = L(2, 1)
    st = st.filter((_, j) => j !== at)
    satir = satir.map((r) => r.filter((_, j) => j !== at))
  }
  const q = sade($('#an-tablo-ara').value)
  if (q) satir = satir.filter((r) => sade(r.map((v, j) => (st[j][1] === 'sehir' ? `${bul.get(v).ad} ${bul.get(v).ulke}` : st[j][1] === 'k' ? kod(v ?? '') : st[j][1] === 'ulke' ? ulkeAdi(v) : (v ?? ''))).join(' ')).includes(q))
  acikTablo = [k, st, satir]
  $('.an-tablo-sayi').textContent = L(`${sayi(satir.length)} satır`, `${sayi(satir.length)} ${satir.length === 1 ? 'row' : 'rows'}`)
  tablo(kutu, { sutun: st, satir, ad: TABLO[k], adim: 30 })
}
$('#an-tablo-sec').onchange = () => (($('#an-tablo-ara').value = ''), tabloAc())
$('#an-tablo-ara').oninput = tabloAc
$('#an-tablo-indir').onclick = () => acikTablo && indir(...acikTablo)

yenile()
tabloAc()
ipucuKur()
// Genişlik değişince yalnız ölçüye bağlı çizimler yenilenir.
let en = innerWidth
let bekle
addEventListener('resize', () => {
  if (innerWidth === en) return
  en = innerWidth
  clearTimeout(bekle)
  bekle = setTimeout(sekiller, 150)
})
document.fonts.ready.then(() => location.hash.length > 1 && !location.hash.includes('/') && document.getElementById(location.hash.slice(1))?.scrollIntoView())
