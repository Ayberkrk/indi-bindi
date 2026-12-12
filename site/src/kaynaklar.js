import { kontrol, bildir } from './kontrol.js'
import '@fontsource-variable/dynapuff/standard.css'
import '@fontsource-variable/gabarito'
import './stil.css'
import kaynak from './kaynak.json'
import { bul, sade, para, gun, kacir } from './ortak.js'
import { L, YEREL, ingilizce } from './dil.js'

const { baslik, ulkeAdi } = ingilizce ? await import('./ceviri.js') : { baslik: (t) => t, ulkeAdi: (t) => t }
const KADEME = L({ A: 'Resmî sayfa', B: 'Resmî belge', C: 'Haber veya ikincil kaynak' }, { A: 'Official page', B: 'Official document', C: 'News or secondary source' })
const giris = document.getElementById('kaynak-ara')
const liste = document.querySelector('.kaynak-liste')
const site = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}
const bag = (u) => `<a href="${kacir(u)}" target="_blank" rel="noopener">${kacir(site(u))}</a>`

const tr = (a, b) => a.s.ad.localeCompare(b.s.ad, YEREL)
const kayit = kaynak.sehirler
  .map(([id, kademe, tarih, baglar]) => ({ s: bul.get(id), kademe, tarih, baglar }))
  .sort((a, b) => !!b.s.plaka - !!a.s.plaka || tr(a, b))
liste.innerHTML = kayit
  .map(
    ({ s, kademe, tarih, baglar }) => `<details id="${s.yol}"><summary><b>${s.ad}${kontrol(s, true)}</b><span>${s.plaka ?? s.ulke}</span><em>${para(s.u, s.pb)}</em></summary>
    <p>${tarih ? L(`${gun(tarih)} tarihinden beri geçerlidir.`, `In effect since ${gun(tarih)}.`) : L('Yürürlük tarihi bulunamamıştır.', 'The effective date could not be found.')} ${KADEME[kademe]}. ${bildir(s)}</p>
    <dl>${baglar.map(([ad, l]) => `<div><dt>${baslik(ad)}</dt><dd>${l.map(bag).join('')}</dd></div>`).join('')}</dl></details>`,
  )
  .join('')
const kutular = [...liste.children]
const metin = kayit.map(({ s }) => [s.plaka ?? '', sade(`${s.ad} ${s.ulkeAra.join(' ')} ${s.ara}`)])

function suz() {
  const q = sade(giris.value)
  let n = 0
  kutular.forEach((k, i) => {
    const [plaka, t] = metin[i]
    const uyar = !q || (/^\d+$/.test(q) ? plaka === q.padStart(2, '0') : t.split(' ').some((_, j, p) => p.slice(j).join(' ').startsWith(q)))
    k.hidden = !uyar
    n += uyar
  })
  if (q && n === 1) kutular.find((k) => !k.hidden).open = true
  document.querySelector('.kaynak-sayi').textContent = n ? L(`${n} şehir listeleniyor. Bağlantıları görmek için şehir seçin.`, `${n} ${n === 1 ? 'city' : 'cities'} listed. Select a city to view its links.`) : L('Aramanızla eşleşen şehir bulunamadı.', 'No matching city was found.')
}
giris.addEventListener('input', suz)
suz()

document.querySelector('.ulke-liste').innerHTML = kaynak.ulkeler
  .map(([ad, l]) => [ulkeAdi(ad), l])
  .sort((a, b) => a[0].localeCompare(b[0], YEREL))
  .map(([ad, l]) => `<div><b>${ad}</b>${l.map(([k, u]) => `<a href="${kacir(u)}" target="_blank" rel="noopener">${baslik(k)}</a>`).join('')}</div>`)
  .join('')

function hedef() {
  const k = document.getElementById(decodeURIComponent(location.hash.slice(1)))
  if (k?.tagName !== 'DETAILS') return
  k.open = true
  k.scrollIntoView({ block: 'center' })
}
addEventListener('hashchange', hedef)
document.fonts.ready.then(hedef)
