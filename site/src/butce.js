import { bul, durum, dinle, para, sayi, aylik, kurla } from './ortak.js'
import { L } from './dil.js'
import { sehirDeseni, karoUrl } from './desen.js'
import { ac } from './bulucu.js'

const kap = document.querySelector('#butce .kap')
const h = { a: null, b: 'G01', gunluk: 2, gun: 22 }
kap.innerHTML = `<h2>${L('Aylık ulaşım bütçesi karşılaştırması', 'Monthly transport budget comparison')}</h2>
  <div class="hesap-ayar">
    <div class="adim"><span id="e1">${L('Günlük biniş', 'Rides per day')}</span><div><button type="button" data-k="gunluk" data-y="-1" aria-label="${L('Günlük binişi azalt', 'Fewer rides per day')}">−</button><output aria-labelledby="e1"></output><button type="button" data-k="gunluk" data-y="1" aria-label="${L('Günlük binişi artır', 'More rides per day')}">+</button></div></div>
    <div class="adim"><span id="e2">${L('Aylık gün sayısı', 'Days per month')}</span><div><button type="button" data-k="gun" data-y="-1" aria-label="${L('Gün sayısını azalt', 'Fewer days')}">−</button><output aria-labelledby="e2"></output><button type="button" data-k="gun" data-y="1" aria-label="${L('Gün sayısını artır', 'More days')}">+</button></div></div>
  </div>
  <div class="yaris"></div><p class="yaris-sonuc" role="status"></p>`

function kutu(yan, s) {
  const d = sehirDeseni(s.id)
  const binis = h.gunluk * h.gun
  const { tutar, duz, yol } = aylik(s, binis)
  const pay = s.pay ? (s.pay / 44) * binis * (tutar / duz) : null
  const nasil = !s.u ? L('Toplu taşıma ücretsiz', 'Public transport is free of charge') : { tek: L('Tek biniş ücretiyle', 'Paying per ride'), kart: L('Aylık abonmanla', 'With a monthly pass'), tavan: L('Aylık harcama tavanıyla', 'With the monthly fare cap') }[yol]
  return `<div class="yarisci" style="background-image:${karoUrl(d.motif, d.renk).replace(/"/g, "'")}"><div class="yarisci-ic">
    <h3>${s.ad}</h3><p class="buyuk">${para(tutar, s.pb)}</p>
    <p>${nasil}${!s.u ? '' : `, ${s.pb === L('TRY', 'USD') ? L(`yılda ${para(Math.round(tutar * 12), s.pb)}`, `${para(Math.round(tutar * 12), s.pb)} per year`) : L(`güncel kurla ${kurla(s, tutar)}`, `${kurla(s, tutar)} at the current exchange rate`)}${pay != null ? L(`. Asgari ücretin yüzde ${sayi(pay, 1)} oranında`, `. Equal to ${sayi(pay, 1)}% of the minimum wage`) : ''}`}.</p>
    <button type="button" class="dugme d-koyu" data-sec="${yan}">${L('Şehri değiştir', 'Change city')}</button></div></div>`
}
function ciz() {
  const a = bul.get(h.a ?? durum.id)
  if (a.id === h.b) h.b = a.id === 'G01' ? 'T34' : 'G01'
  const b = bul.get(h.b)
  const [g1, g2] = kap.querySelectorAll('output')
  g1.textContent = h.gunluk
  g2.textContent = h.gun
  kap.querySelector('.yaris').innerHTML = kutu('a', a) + kutu('b', b)
  const hisAy = (s) => s.par * aylik(s, h.gunluk * h.gun).tutar
  const bedava = [a, b].filter((s) => !s.u)
  if (bedava.length) {
    const ad = bedava.map((s) => s.ad).join(L(' ve ', ' and '))
    kap.querySelector('.yaris-sonuc').textContent = L(`${ad} şehrinde toplu taşıma ücretsizdir.`, `Public transport is free of charge in ${ad}.`)
    return
  }
  const k = hisAy(a) / hisAy(b)
  const [p, u, kat] = k > 1 ? [a, b, k] : [b, a, 1 / k]
  kap.querySelector('.yaris-sonuc').textContent = kat < 1.05 ? L(`Satın alma gücüne göre ${a.ad} ve ${b.ad} arasında belirgin bir fark yoktur.`, `Adjusted for purchasing power, costs in ${a.ad} and ${b.ad} are nearly equal.`) : L(`Satın alma gücüne göre aylık ulaşım gideri ${p.ad} şehrinde, ${u.ad} şehrindekinin ${kat < 1.95 ? `yüzde ${sayi((kat - 1) * 100)} üzerindedir` : `${sayi(kat, 1)} katıdır`}.`, `Adjusted for purchasing power, monthly transport costs in ${p.ad} are ${kat < 1.95 ? `${sayi((kat - 1) * 100)}% higher than` : `${sayi(kat, 1)} times those`} in ${u.ad}.`)
}
kap.addEventListener('click', (e) => {
  const d = e.target.closest('button')
  if (!d) return
  if (d.dataset.k) {
    const enb = d.dataset.k === 'gun' ? 31 : 12
    h[d.dataset.k] = Math.max(1, Math.min(enb, h[d.dataset.k] + +d.dataset.y))
    ciz()
  } else if (d.dataset.sec) ac((id) => { h[d.dataset.sec] = id; ciz() })
})
dinle((f) => { if (f.includes('id')) { h.a = null; ciz() } })
