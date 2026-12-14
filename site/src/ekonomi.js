import { sehirler, sinif, sayi, para, dolar, ORTANCA, ORTANCA_SAYI, sira, jeton, yuzde, bul } from './ortak.js'
import { L } from './dil.js'

const orta = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]
const ORTA_GELIR = orta(sehirler.filter((s) => s.gelir).map((s) => s.gelir))

const cubuk = (l, yaz) => {
  const enb = Math.max(...l.map((x) => x[1]), 0.01)
  return `<div class="cubuklar">${l.map(([ad, v, r]) => `<div><span>${ad}</span><i style="width:${Math.max(1.5, (Math.max(v, 0) / enb) * 100)}%;background:${r}"></i><b>${yaz(v)}</b></div>`).join('')}</div>`
}

function gucu(s) {
  if (!s.u) return `<div><h4>${L('Toplu taşıma ücretsiz', 'Public transport is free of charge')}</h4><p>${L('Bilet bedeli alınmadığı için satın alma gücü ve gelir karşılaştırması yapılmaz.', 'No fare is charged, so purchasing power and income comparisons do not apply.')}</p></div>`
  if (s.sgp == null) return `<div><h4>${L('Satın alma gücü verisi bulunmuyor', 'Purchasing power data not available')}</h4><p>${L(`IMF bu ülke için 2026 paritesini yayımlamamıştır. Ücretin kur karşılığı ${dolar(s.usd)}.`, `The IMF has not published a 2026 parity for this country. At the exchange rate the fare is ${dolar(s.usd)}.`)}</p></div>`
  const kat = s.sgp / s.usd
  const yazi =
    s.iso === 'USA'
      ? L('Satın alma gücü paritesinde ABD fiyatları esas alınır. Bu nedenle ABD şehirlerinde iki değer aynıdır.', 'Purchasing power parity uses US prices as its reference. The two values are therefore identical for US cities.')
      : kat > 1.05
        ? L(`Ücretin kur karşılığı ${dolar(s.usd)}. Aynı tutarın bu ülkedeki satın alma gücü ABD’dekinin ${sayi(kat, 1)} katıdır. Dolayısıyla bilet, ABD’de ${dolar(s.sgp)} tutarında bir harcamaya karşılık gelir.`, `At the exchange rate the fare is ${dolar(s.usd)}. The same amount buys ${sayi(kat, 1)} times as much in this country as in the US, so the fare corresponds to spending ${dolar(s.sgp)} in the US.`)
        : kat < 0.95
          ? L(`Ücretin kur karşılığı ${dolar(s.usd)}. Fiyat düzeyi ABD’den yüksek olduğundan bilet, ABD’de ${dolar(s.sgp)} tutarında bir harcamaya karşılık gelir.`, `At the exchange rate the fare is ${dolar(s.usd)}. As prices are higher than in the US, it corresponds to spending ${dolar(s.sgp)} in the US.`)
          : L('Fiyat düzeyi ABD’ye yakın olduğundan kur karşılığı ile satın alma gücü değeri birbirine yakındır.', 'Prices are close to US levels, so the exchange rate and purchasing power values are similar.')
  const l = [[L('Döviz kuruyla', 'At the exchange rate'), s.usd, 'var(--seker)'], [L('Satın alma gücüyle', 'At purchasing power parity'), s.sgp, 'var(--limon)']]
  if (s.sgpHane) l.push([L('Tüketici fiyatları paritesiyle', 'At consumer price parity'), s.sgpHane, 'var(--turuncu)'])
  l.push([L(`${ORTANCA_SAYI} ücretli şehrin ortancası`, 'Median of fare-charging cities'), ORTANCA, '#fff'])
  return `<div><h4>${L(`Satın alma gücüyle ${dolar(s.sgp)}`, `${dolar(s.sgp)} at purchasing power parity`)}</h4><p>${yazi}</p>${cubuk(l, dolar)}</div>`
}

function zamYarisi(s) {
  if (!s.yilOnce || s.enf == null) return ''
  const z = (s.u / s.yilOnce - 1) * 100
  const fark = z - s.enf
  const baslik = Math.abs(z) < 0.5 ? L('Son bir yılda ücret değişmedi', 'No fare change in the past year') : z < 0 ? L('Son bir yılda ücret azaldı', 'The fare fell in the past year') : fark > 1 ? L('Ücret artışı enflasyonun üzerinde', 'Fare growth above inflation') : fark < -1 ? L('Ücret artışı enflasyonun altında', 'Fare growth below inflation') : L('Ücret artışı enflasyona yakın', 'Fare growth in line with inflation')
  return `<div><h4>${baslik}</h4><p>${L(`Bir yıl önce ${para(s.yilOnce, s.pb)}, güncel ücret ${para(s.u, s.pb)}.`, `${para(s.yilOnce, s.pb)} one year ago, ${para(s.u, s.pb)} today.`)}</p>${cubuk([[L('Bilet', 'Fare'), z, 'var(--limon)'], [L('Ülke enflasyonu', 'National inflation'), s.enf, 'var(--seker)']], (v) => `${v < 0 ? '-' : ''}${yuzde(Math.abs(v), 1)}`)}</div>`
}

function maas(s) {
  if (!s.kazanc || !s.u) return ''
  const [dk, yil, net] = s.kazanc
  const l = [[L('Ortalama kazançla', 'At average earnings'), dk, 'var(--limon)']]
  if (s.dk != null) l.push([L('Asgari ücretle', 'At the minimum wage'), s.dk, 'var(--seker)'])
  const eski = +yil < 2025 && s.enf > 10 ? L(' Ücretler bu tarihten sonra arttığından güncel süre daha kısadır.', ' Wages have risen since then, so the current figure is lower.') : ''
  return `<div><h4>${L(`Ortalama kazançla ${sayi(dk, 1)} dakikalık çalışma`, `${sayi(dk, 1)} minutes of work at average earnings`)}</h4><p>${L(`Ülke geneli ${net ? 'net' : 'brüt'} kazanç, ${yil} verisi.`, `National average ${net ? 'net' : 'gross'} earnings, ${yil} data.`)}${s.dk == null ? L(' Bu şehir için güncel bir asgari ücret verisi bulunmadığından ortalama kazanç esas alınmıştır.', ' Average earnings are used because no current minimum wage is available for this city.') : ''}${eski}</p>${cubuk(l, (v) => `${sayi(v, 1)} ${L('dk', 'min')}`)}</div>`
}

export function ekonomi(s) {
  const no = s.gelir != null && sira(s, 'gelir', sehirler)
  const gelir =
    s.gelir
      ? `<div class="eko-gelir"><h4>${L(`Kişi başı günlük gelire oranı: ${yuzde(s.gelir, 2)}`, `${yuzde(s.gelir, 2)} of daily income per capita`)}</h4>
         <p>${L(`Kişi başı yıllık gelir ${sayi(s.kb)} dolar (satın alma gücü paritesiyle GSYH). Ücretin gelire oranında ${no[1]} şehir arasında <b>${no[0]}.</b> sırada.`, `Annual income per capita is $${sayi(s.kb)} (GDP at purchasing power parity). Ranked <b>${no[0]}</b> of ${no[1]} cities by fare relative to income.`)}</p>
         <div class="sacilim"></div><p class="sacilim-ipucu" role="status">${L('Çizginin üzerindeki şehirlerde ücret gelire göre yüksek, altındakilerde düşüktür.', 'Fares are high relative to income above the line and low below it.')}</p></div>`
      : ''
  return `<article class="panel p-eko"><h3>${L(`${s.ad}: ekonomik analiz`, `${s.ad}: economic analysis`)}</h3>
    <div class="eko-izgara"><div class="eko-sol">${gucu(s)}${zamYarisi(s)}${maas(s)}</div>${gelir}</div></article>`
}

export function sacilimCiz(kok, s) {
  const kap = kok.querySelector('.sacilim')
  if (!kap) return
  const W = kap.clientWidth
  const dar = W < 480
  const H = dar ? 330 : 430
  const ic = { l: 44, r: 12, u: 14, a: 48 }
  const grup = sehirler.filter((x) => x.gelir > 0)
  const log = (v, [a, b], [c, e]) => c + ((Math.log(v) - Math.log(a)) / (Math.log(b) - Math.log(a))) * (e - c)
  const kb = grup.map((x) => x.kb)
  const sg = grup.map((x) => x.sgp)
  const X = [Math.min(...kb) * 0.85, Math.max(...kb) * 1.12]
  const Y = [Math.min(...sg) * 0.8, Math.max(...sg) * 1.25]
  const x = (v) => log(v, X, [ic.l, W - ic.r])
  const y = (v) => log(v, Y, [H - ic.a, ic.u])
  const cizgi = (kbv) => (kbv * ORTA_GELIR) / 36500
  // Orta çizgi, grafik alanının içinde kalacak biçimde kırpılır.
  const ters = (v) => (v * 36500) / ORTA_GELIR
  const x0 = Math.max(X[0], ters(Y[0]))
  const x1 = Math.min(X[1], ters(Y[1]))
  const r = dar ? 4 : 5.5
  const nokta = (g, ek = '') => `<circle cx="${x(g.kb).toFixed(1)}" cy="${y(g.sgp).toFixed(1)}" r="${r}" fill="${sinif(g, 'gelir').renk}" stroke="${g.plaka ? '#3b0a45' : '#fff'}" stroke-width="1.5" data-id="${g.id}" ${ek}/>`
  const bx = x(s.kb)
  const by = y(s.sgp)
  const g = Math.max(70, s.ad.length * 9 + 24)
  const ex = Math.max(ic.l + g / 2, Math.min(W - ic.r - g / 2, bx))
  const ey = by < 70 ? by + 24 : by - 54
  kap.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${L(`Kişi başı gelir ile bilet ücretinin karşılaştırması. ${s.ad}: gelir ${sayi(s.kb)} dolar, bilet ${dolar(s.sgp)}`, `Income per capita compared with fares. ${s.ad}: income $${sayi(s.kb)}, fare ${dolar(s.sgp)}`)}">
    ${[0.5, 1, 2, 5].map((v) => `<path d="M${ic.l} ${y(v)}H${W - ic.r}" stroke="#ecd9f3" stroke-width="2"/><text x="${ic.l - 8}" y="${y(v) + 5}" text-anchor="end">$${sayi(v, 1)}</text>`).join('')}
    ${[10000, 20000, 50000, 100000].map((v) => `<text x="${x(v)}" y="${H - 26}" text-anchor="middle">${L(`${v / 1000} bin`, `${v / 1000}k`)}</text>`).join('')}
    <text x="${(W + ic.l) / 2}" y="${H - 5}" text-anchor="middle">${L('Kişi başı yıllık gelir (dolar)', 'Annual income per capita (USD)')}</text>
    <path d="M${x(x0)} ${y(cizgi(x0))}L${x(x1)} ${y(cizgi(x1))}" stroke="#2a25c9" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round"/>
    ${grup.map((k) => nokta(k)).join('')}
    <g pointer-events="none"><circle cx="${bx}" cy="${by}" r="${r + 6}" fill="${sinif(s, 'gelir').renk}" stroke="#f0127a" stroke-width="5"/>
    <rect x="${ex - g / 2}" y="${ey}" width="${g}" height="30" rx="15" fill="#cf0a66"/><text x="${ex}" y="${ey + 20}" text-anchor="middle" class="etiket">${s.ad}</text></g></svg>`
  kap.onpointerover = (e) => {
    const h = bul.get(e.target.dataset?.id)
    if (h) kok.querySelector('.sacilim-ipucu').innerHTML = `${jeton(sinif(h, 'gelir'))} <b>${h.ad}</b> ${L(`bilet ${dolar(h.sgp)}, günlük gelire oranı ${yuzde(h.gelir, 2)}`, `fare ${dolar(h.sgp)}, ${yuzde(h.gelir, 2)} of daily income`)}`
  }
}
