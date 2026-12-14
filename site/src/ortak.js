import veri from './veri.json'
import { L, YEREL, ingilizce } from './dil.js'

export const guncel = veri.guncel
export const sehirler = veri.sehirler
export const DUNYA_SAYISI = sehirler.filter((s) => !s.plaka).length
export const bul = new Map(sehirler.map((s) => [s.id, s]))

export const SINIFLAR = [
  { k: 'eko', ad: L('Ekonomik', 'Affordable'), renk: '#00a88d' },
  { k: 'ort', ad: L('Ortalama', 'Average'), renk: '#ffc60a' },
  { k: 'pah', ad: L('Pahalı', 'Expensive'), renk: '#ff6f14' },
  { k: 'asi', ad: L('Aşırı pahalı', 'Very expensive'), renk: '#d6004c' },
]
export const YOK = { k: 'yok', ad: L('Veri yok', 'No data'), renk: '#b9a3c9' }

export const OLCUTLER = {
  his: {
    ad: L('Satın alma gücü', 'Purchasing power'),
    sinir: [1.4, 1.9, 2.9],
    yaz: dolar,
    acik: L(
      'Ücret, IMF’nin satın alma gücü paritesiyle uluslararası dolara çevrilir. 1 uluslararası dolar, ABD’de 1 dolarla alınabilen mal ve hizmeti karşılar. Ülkelerin fiyat düzeyi farkı böylece arındırılmış olur.',
      'The fare is converted to international dollars using IMF purchasing power parities. One international dollar buys what one US dollar buys in the United States, which removes differences in national price levels.',
    ),
  },
  dk: {
    ad: L('Çalışma süresi', 'Working time'),
    sinir: [9, 14, 20],
    yaz: (v) => `${sayi(v, 1)} ${L('dk', 'min')}`,
    acik: L(
      'Asgari ücretle bir biniş için gereken çalışma süresi. Türkiye’de net, çoğu ülkede brüt ücret esas alındığından ülkeler arası karşılaştırma yaklaşıktır.',
      'Working time required to pay for one ride at the minimum wage. Net wages are used for Türkiye and gross wages for most other countries, so international comparisons are approximate.',
    ),
  },
  gelir: {
    ad: L('Gelire oranı', 'Share of income'),
    sinir: [1.2, 1.7, 2.5],
    yaz: (v) => yuzde(v, 2),
    acik: L(
      'Bir binişin, ülkede kişi başına düşen günlük gelire (GSYH) oranı. Ücretin gelir düzeyine göre ağırlığını gösterir.',
      'The cost of one ride as a share of daily GDP per capita. It shows how heavy the fare is relative to national income.',
    ),
  },
  usd: {
    ad: L('Döviz kuru', 'Exchange rate'),
    sinir: [0.5, 1, 2],
    yaz: dolar,
    acik: L(
      'Bilet ücretinin güncel döviz kuruyla ABD doları karşılığı. Ziyaretçinin ödeyeceği tutarı gösterir, ülkeler arasındaki fiyat düzeyi farkını dikkate almaz.',
      'The fare converted to US dollars at the current exchange rate. It shows what a visitor would pay and does not account for differences in national price levels.',
    ),
  },
}

export function sinif(s, olcut = durum.olcut) {
  if (s[olcut] == null) return YOK
  // Sınıf, ekranda görünen yuvarlanmış değere göre belirlenir.
  const v = +s[olcut].toFixed(2)
  const i = OLCUTLER[olcut].sinir.findIndex((e) => v < e)
  return SINIFLAR[i < 0 ? 3 : i]
}

export const yuzde = (v, hane = 0) => L(`%${sayi(v, hane)}`, `${sayi(v, hane)}%`)
export function sayi(v, hane = 0) {
  return v.toLocaleString(YEREL, { maximumFractionDigits: hane })
}

export function para(v, pb) {
  if (v === 0) return L('Ücretsiz', 'Free')
  const hane = Number.isInteger(v) || v >= 1000 ? 0 : 2
  if (pb === 'TRY') return `${v.toLocaleString(YEREL, { minimumFractionDigits: hane, maximumFractionDigits: hane })} TL`
  return v.toLocaleString(YEREL, { style: 'currency', currency: pb, minimumFractionDigits: hane, maximumFractionDigits: hane })
}

export function dolar(v) {
  return `$${v.toLocaleString(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
// Yerel tutarın güncel kurla karşılığı. Türkçede ayrıca TL tutarı verilir.
export function kurla(s, tutar) {
  const tl = s.kur * tutar
  const l = []
  if (s.pb !== 'USD') l.push(dolar(tl / veri.usdtry))
  if (!ingilizce && s.pb !== 'TRY') l.push(`${sayi(tl)} TL`)
  return l.length > 1 ? `${l[0]} (${l[1]})` : l[0]
}

const kurus = (v) => Math.round(v * 100) / 100
// Yetişkin aylık kartı: kotası verilen biniş sayısına yeten en ucuz ürün.
export function aylikKart(s, binis = 0) {
  return s.abonman
    .filter((a) => a[0] === 'Abonman' && a[1] === 'Tam' && a[2] && /ay|3[01] gün/i.test(a[3]) && (!(+a[4] > 0) || +a[4] >= binis))
    .map((a) => a[2])
    .sort((a, b) => a - b)[0]
}
// Bir ayın en ucuz bedeli: tek tek biniş, aylık kart ya da yalnız 44 binişte bilinen otomatik tavan.
export function aylik(s, binis) {
  const duz = kurus(s.u * binis)
  const kart = aylikKart(s, binis)
  const tavan = binis === 44 && s.ay44 != null ? kurus(s.ay44) : Infinity
  const tutar = Math.min(duz, kart ?? Infinity, tavan)
  return { duz, kart, tutar, kazanc: kurus(duz - tutar), yol: tutar === duz ? 'tek' : tutar === kart ? 'kart' : 'tavan' }
}

export function gun(t) {
  return new Date(t + 'T12:00:00').toLocaleDateString(L('tr-TR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' })
}

const HARF = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' }
export function sade(t) {
  return t
    .toLocaleLowerCase('tr-TR')
    .replace(/[ığüşöçâîû]/g, (h) => HARF[h])
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
// Bağlantılar iki dilde de Türkçe adla kurulur, arama iki dildeki adları da tanır.
for (const s of sehirler) {
  s.yol = sade(s.ad).replace(/ /g, '-')
  s.ara = `${s.ara || ''} ${sade(s.ad)}`
  s.ulkeAra = [sade(s.ulke)]
  if (s.indAd === 'Reduced') s.indAd = 'İndirimli'
  for (const y of s.yolcular) y[3] = y[3].replace('İndirimli indirimli', 'İndirimli')
}
if (ingilizce) {
  const { cevir } = await import('./ceviri.js')
  for (const s of sehirler) {
    cevir(s)
    s.ulkeAra.push(sade(s.ulke))
  }
}

export function karma(t) {
  let h = 2166136261
  for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

export const azHareket = matchMedia('(prefers-reduced-motion: reduce)')

// Tek durum nesnesi. Bölümler değişikliği dinler, birbirini tanımaz.
export const durum = { id: null, olcut: 'his' }
const dinleyen = []
export const dinle = (f) => dinleyen.push(f)
export function degistir(yeni) {
  const fark = Object.keys(yeni).filter((k) => durum[k] !== yeni[k])
  if (!fark.length) return
  Object.assign(durum, yeni)
  for (const f of dinleyen) f(fark)
}

export function sehreGit(id, kaydir = true) {
  degistir({ id })
  history.replaceState(null, '', '#/' + bul.get(id).yol)
  if (kaydir) document.getElementById('sehir').scrollIntoView({ behavior: azHareket.matches ? 'auto' : 'smooth' })
}

export function rastgele() {
  let s
  do s = sehirler[Math.floor(Math.random() * sehirler.length)]
  while (s.id === durum.id)
  return s.id
}

export const kacir = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const ortanca = (l) => {
  const d = l.filter((v) => v != null).sort((a, b) => a - b)
  return d.length ? (d[(d.length - 1) >> 1] + d[d.length >> 1]) / 2 : null
}
// Özetlere ücretsiz şehirler ve satın alma gücü paritesi bulunmayan şehirler girmez.
export const ucretli = (s) => s.u > 0
const paritesi = sehirler.filter((s) => ucretli(s) && s.sgp != null)
export const ORTANCA = ortanca(paritesi.map((s) => s.his))
export const ORTANCA_TR = ortanca(paritesi.filter((s) => s.plaka).map((s) => s.his))
export const ORTANCA_DUNYA = ortanca(paritesi.filter((s) => !s.plaka).map((s) => s.his))
export const ORTANCA_SAYI = paritesi.length
export const jeton = (sn, ek = '') => `<i class="jeton j-${sn.k} ${ek}" aria-hidden="true"></i>`

// Pahalıdan ucuza sıra. Eşit fiyatlar aynı sırayı paylaşır.
export function sira(s, olcut, grup) {
  const g = grup.filter((x) => x[olcut] != null)
  return [g.filter((x) => x[olcut] > s[olcut]).length + 1, g.length]
}
