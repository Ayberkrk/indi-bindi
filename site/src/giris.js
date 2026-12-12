import { sehirler, bul, durum, rastgele, degistir, dinle, azHareket, karma } from './ortak.js'
import { karoUrl, MOTIFLER, TAKIMLAR } from './desen.js'
import { otobus } from './cizim.js'

const duvar = document.querySelector('.duvar')
const rulo = document.querySelector('.tabela-rulo')
document.querySelector('.otobus-cizim').innerHTML = otobus()
document.querySelector('.baslik').innerHTML = [...'İndi Bindi']
  .map((h, i) => (h === ' ' ? '<span class="bosluk"> </span>' : `<span aria-hidden="true" data-h="${h}" style="--i:${i}">${h}</span>`))
  .join('')

// Duvar: her karo tıklanınca ya da üzerinden geçilince döner, arada kendiliğinden de oynar.
const boya = MOTIFLER.map((m) => TAKIMLAR.map((t) => karoUrl(m, t)))
let karolar = []
function dose() {
  const b = innerWidth < 700 ? 84 : 128
  const sutun = Math.ceil(duvar.clientWidth / b)
  const satir = Math.ceil(duvar.clientHeight / (duvar.clientWidth / sutun))
  if (karolar.length === sutun * satir) return
  duvar.style.setProperty('--sutun', sutun)
  duvar.innerHTML = '<i></i>'.repeat(sutun * satir)
  karolar = [...duvar.children]
  karolar.forEach((k, i) => {
    const h = karma('karo' + i)
    k.style.backgroundImage = boya[h % MOTIFLER.length][(h >>> 6) % TAKIMLAR.length]
    k.aci = (h % 4) * 90
    k.style.transform = `rotate(${k.aci}deg)`
  })
}
function dondur(k) {
  k.aci += 90
  k.style.transform = `rotate(${k.aci}deg)`
}
dose()
new ResizeObserver(dose).observe(duvar)
let son
document.querySelector('.giris').addEventListener('pointermove', (e) => {
  const b = duvar.getBoundingClientRect()
  const sutun = +duvar.style.getPropertyValue('--sutun')
  const boy = b.width / sutun
  const k = karolar[Math.floor((e.clientY - b.top) / boy) * sutun + Math.floor((e.clientX - b.left) / boy)]
  if (k && k !== son) dondur((son = k))
})
let gorunur = true
new IntersectionObserver(([g]) => {
  gorunur = g.isIntersecting
  document.querySelector('.giris').classList.toggle('dur', !gorunur)
}).observe(duvar)
setInterval(() => {
  if (!gorunur || azHareket.matches || document.hidden) return
  for (let i = 0; i < 3; i++) dondur(karolar[Math.floor(Math.random() * karolar.length)])
}, 900)

// Tabela: adlar yukarı akar, seçilen şehirde durur.
function tabela(id) {
  const ad = bul.get(id).ad
  const once = rulo.lastElementChild?.textContent
  const ara = azHareket.matches ? [] : Array.from({ length: 16 }, () => sehirler[Math.floor(Math.random() * sehirler.length)].ad)
  const adlar = [...(once ? [once] : []), ...ara, ad]
  rulo.getAnimations().forEach((a) => a.cancel())
  rulo.innerHTML = adlar.map((a, i) => `<span${i < adlar.length - 1 ? ' aria-hidden="true"' : ''} style="--uz:${Math.max(9, a.length)}">${a}</span>`).join('')
  const bitis = `translateY(-${((adlar.length - 1) / adlar.length) * 100}%)`
  rulo.style.transform = bitis
  if (!azHareket.matches) rulo.animate([{ transform: 'none' }, { transform: bitis }], { duration: 2300, easing: 'cubic-bezier(.12,.75,.16,1)' })
}

document.getElementById('cevir').onclick = () => {
  const id = rastgele()
  degistir({ id })
  history.replaceState(null, '', '#/' + bul.get(id).yol)
}
document.getElementById('in').onclick = () => document.getElementById('sehir').scrollIntoView({ behavior: azHareket.matches ? 'auto' : 'smooth' })
dinle((f) => f.includes('id') && tabela(durum.id))
