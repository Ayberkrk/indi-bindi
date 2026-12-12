import '@fontsource-variable/dynapuff/standard.css'
import '@fontsource-variable/gabarito'
import './stil.css'
import { sehirler, degistir, rastgele } from './ortak.js'
import './giris.js'
import './bulucu.js'
import './sehir.js'
import './harita.js'
import './siralama.js'
import './butce.js'

const yoldan = () => sehirler.find((s) => '#/' + s.yol === decodeURI(location.hash))?.id
const baglanti = yoldan()
degistir({ id: baglanti ?? rastgele() })
if (baglanti) document.getElementById('sehir').scrollIntoView()
addEventListener('hashchange', () => {
  const id = yoldan()
  if (!id) return
  degistir({ id })
  document.getElementById('sehir').scrollIntoView()
})

// Üst şeritte bulunulan bölüm işaretlenir.
const bag = [...document.querySelectorAll('.serit-bag a')]
const go = new IntersectionObserver(
  (g) => g.forEach((e) => e.isIntersecting && bag.forEach((a) => (a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))),
  { rootMargin: '-45% 0px -50% 0px' },
)
document.querySelectorAll('#giris,#sehir,#harita,#siralama,#butce').forEach((b) => go.observe(b))
