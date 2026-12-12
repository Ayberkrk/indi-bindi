import { kontrol } from './kontrol.js'
import { sehirler, sade, sehreGit, sinif, jeton, para, dinle } from './ortak.js'
import { L, YEREL } from './dil.js'

const pencere = document.querySelector('.bulucu')
const giris = document.getElementById('ara')
const liste = document.querySelector('.bulucu-liste')
const tr = (a, b) => a.ad.localeCompare(b.ad, YEREL)
const kayitlar = sehirler.map((s) => ({ s, ad: sade(s.ad), ek: sade(s.ara).split(' '), ulke: s.ulkeAra }))
let secenek = []
let isaret = -1

function uzaklik(a, b) {
  let o = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const y = [i]
    for (let j = 1; j <= b.length; j++) y[j] = Math.min(o[j] + 1, y[j - 1] + 1, o[j - 1] + (a[i - 1] !== b[j - 1]))
    o = y
  }
  return o[b.length]
}

export function ara(metin) {
  const q = sade(metin)
  if (!q) return null
  if (/^\d+$/.test(q)) {
    const p = q.padStart(2, '0')
    return kayitlar.filter((k) => k.s.plaka && (k.s.plaka === p || (q.length === 1 && k.s.plaka.startsWith(q)))).sort((a, b) => (b.s.plaka === p) - (a.s.plaka === p)).map((k) => k.s)
  }
  const puan = (k) => {
    if (k.ad === q || k.ek.includes(q)) return 0
    if (k.ad.startsWith(q)) return 1
    if (k.ad.split(' ').some((p) => p.startsWith(q)) || k.ek.some((p) => p && p.startsWith(q))) return 2
    if (k.ulke.some((u) => u.startsWith(q))) return 3
    if (q.length > 2 && k.ad.includes(q)) return 4
    if (q.length > 3 && uzaklik(q, k.ad.slice(0, Math.max(q.length, k.ad.length - 1))) <= (q.length > 6 ? 2 : 1)) return 5
    return 9
  }
  const puanli = kayitlar.map((k) => [puan(k), k.s])
  // Yazım hatası toleransı yalnız başka eşleşme yoksa devreye girer.
  const esik = puanli.some(([p]) => p < 5) ? 5 : 9
  return puanli.filter(([p]) => p < esik).sort((a, b) => a[0] - b[0] || tr(a[1], b[1])).map(([, s]) => s)
}

const dugme = (s) => `<button type="button" class="durak" data-id="${s.id}">${jeton(sinif(s))}<b>${s.ad}${kontrol(s, true)}</b><span>${s.plaka ?? s.ulke}</span><em>${para(s.u, s.pb)}</em></button>`

function ciz() {
  const sonuc = ara(giris.value)
  isaret = sonuc ? 0 : -1
  if (!sonuc) {
    const dunya = sehirler.filter((s) => !s.plaka).sort((a, b) => a.ulke.localeCompare(b.ulke, YEREL) || tr(a, b))
    liste.innerHTML = `<h2>${L('Türkiye’nin 81 ili', 'The 81 provinces of Türkiye')}</h2><div class="duraklar">${sehirler.filter((s) => s.plaka).sort(tr).map(dugme).join('')}</div>
      <h2>${L('Dünyadan 80 şehir', '80 cities worldwide')}</h2><div class="duraklar">${dunya.map(dugme).join('')}</div>`
  } else if (sonuc.length) {
    liste.innerHTML = `<div class="duraklar">${sonuc.map(dugme).join('')}</div>`
  } else {
    liste.innerHTML = `<p class="bulucu-bos">${L('Aramanızla eşleşen şehir bulunamadı. Listede Türkiye’nin 81 ili ve dünyadan 80 şehir yer alır. Aramayı temizleyerek tam listeyi görüntüleyebilirsiniz.', 'No matching city was found. The list covers the 81 provinces of Türkiye and 80 cities worldwide. Clear the search to view the full list.')}</p>`
  }
  secenek = [...liste.querySelectorAll('.durak')]
  vurgula()
}
function vurgula() {
  secenek.forEach((d, i) => d.classList.toggle('isaretli', i === isaret))
  if (isaret > 0) secenek[isaret]?.scrollIntoView({ block: 'nearest' })
}

export function ac(geri) {
  pencere.geri = geri
  giris.value = ''
  ciz()
  pencere.showModal()
  giris.focus()
  liste.scrollTop = 0
}
function sec(id) {
  pencere.close()
  pencere.geri ? pencere.geri(id) : sehreGit(id)
}

giris.addEventListener('input', () => { ciz(); liste.scrollTop = 0 })
giris.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    isaret = Math.max(0, Math.min(secenek.length - 1, isaret + (e.key === 'ArrowDown' ? 1 : -1)))
    vurgula()
  } else if (e.key === 'Enter' && secenek[isaret]) {
    e.preventDefault()
    sec(secenek[isaret].dataset.id)
  }
})
liste.addEventListener('click', (e) => {
  const d = e.target.closest('.durak')
  if (d) sec(d.dataset.id)
})
document.getElementById('kapat').onclick = () => pencere.close()
pencere.addEventListener('click', (e) => e.target === pencere && pencere.close())
document.addEventListener('click', (e) => e.target.closest('[data-bul]') && ac())
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !pencere.open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
    e.preventDefault()
    ac()
  }
})
dinle((f) => f.includes('olcut') && pencere.open && ciz())
