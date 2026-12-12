import { kontrol } from './kontrol.js'
import { sehirler, durum, dinle, sinif, OLCUTLER, para, dolar, sehreGit, jeton, azHareket } from './ortak.js'
import { L, YEREL, kucuk } from './dil.js'

const kap = document.querySelector('#siralama .kap')
const ayar = { yer: 'hepsi', yon: -1, hepsi: false }
kap.innerHTML = `<div class="sira-ust"><h2></h2><div class="sira-ayar">
  <div class="olcut" data-a="yer"><button type="button" data-v="hepsi">${L('Tümü', 'All')}</button><button type="button" data-v="tr">${L('81 il', 'Türkiye')}</button><button type="button" data-v="dunya">${L('Dünya', 'World')}</button></div>
  <div class="olcut" data-a="yon"><button type="button" data-v="-1">${L('Pahalıdan ucuza', 'Highest first')}</button><button type="button" data-v="1">${L('Ucuzdan pahalıya', 'Lowest first')}</button></div></div>
  <p class="sira-acik"></p></div><ol class="sira"></ol><button type="button" class="dugme d-koyu sira-hepsi"></button>`
const ol = kap.querySelector('.sira')

function ciz() {
  const o = OLCUTLER[durum.olcut]
  const k = durum.olcut
  const l = sehirler
    .filter((s) => s[k] != null && (ayar.yer === 'hepsi' || (ayar.yer === 'tr') === !!s.plaka))
    .sort((a, b) => (a[k] - b[k]) * ayar.yon || a.ad.localeCompare(b.ad, YEREL))
  const enb = Math.max(...l.map((s) => s[k]))
  const ust = l[0]
  kap.querySelector('h2').textContent = L(
    `${{ hepsi: `${l.length} şehir arasında`, tr: 'Türkiye’de', dunya: 'Dünya şehirleri arasında' }[ayar.yer]} en ${ayar.yon < 0 ? 'yüksek' : 'düşük'} ücret: ${ust.ad}`,
    `${ayar.yon < 0 ? 'Highest' : 'Lowest'} fare ${{ hepsi: `among ${l.length} cities`, tr: 'in Türkiye', dunya: 'among world cities' }[ayar.yer]}: ${ust.ad}`,
  )
  kap.querySelector('.sira-acik').textContent = L(`Ölçüt: ${kucuk(o.ad)}. Ölçüt, harita bölümünden değiştirilebilir.`, `Measure: ${kucuk(o.ad)}. The measure can be changed in the map section.`)
  const eski = new Map([...ol.children].map((x) => [x.dataset.id, x.getBoundingClientRect().top]))
  const gos = ayar.hepsi ? l : l.slice(0, 12)
  let no = 0
  const satir = l.map((s, i) => ((no = i && l[i - 1][k] === s[k] ? no : i + 1), [s, no]))
  const ben = satir.find(([s]) => s.id === durum.id)
  const goster = satir.slice(0, gos.length)
  if (ben && !goster.includes(ben)) goster.push(ben)
  ol.innerHTML = goster
    .map(([s, n]) => `<li data-id="${s.id}" class="${s.id === durum.id ? 'ben' : ''}"><button type="button"><span class="sira-no">${n}</span><b>${s.ad}${kontrol(s, true)}</b><span class="yol"><i class="serit-${sinif(s).k}" style="width:${Math.max(4, (s[k] / enb) * 100)}%">${jeton(sinif(s))}</i></span><em>${o.yaz(s[k])}<small>${s.pb === 'USD' && o.yaz(s[k]) === dolar(s.u) ? '' : para(s.u, s.pb)}</small></em></button></li>`)
    .join('')
  if (eski.size && !azHareket.matches)
    for (const x of ol.children) {
      const e = eski.get(x.dataset.id)
      const fark = e == null ? 0 : e - x.getBoundingClientRect().top
      if (fark && Math.abs(fark) < 1600) x.animate([{ transform: `translateY(${fark}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' })
    }
  const d = kap.querySelector('.sira-hepsi')
  d.hidden = l.length <= 12
  d.textContent = ayar.hepsi ? L('Listeyi daralt', 'Show fewer') : L(`${l.length} şehrin tümünü göster`, `Show all ${l.length} cities`)
  kap.querySelectorAll('[data-a] button').forEach((b) => b.setAttribute('aria-pressed', String(ayar[b.parentNode.dataset.a]) === b.dataset.v))
}
kap.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.v) {
    const a = b.parentNode.dataset.a
    ayar[a] = a === 'yon' ? +b.dataset.v : b.dataset.v
    ciz()
  } else if (b.classList.contains('sira-hepsi')) {
    ayar.hepsi = !ayar.hepsi
    ciz()
    if (!ayar.hepsi) kap.scrollIntoView()
  } else sehreGit(b.closest('li').dataset.id)
})
dinle(ciz)
