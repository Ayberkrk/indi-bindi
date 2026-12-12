// Dil, sayfa başındaki kısa betikte belirlenir: adres (?lang=), önceki seçim, tarayıcı dili.
export const ingilizce = document.documentElement.lang === 'en'
export const YEREL = ingilizce ? 'en' : 'tr-TR'
export const L = (tr, en) => (ingilizce ? en : tr)
export const kucuk = (t) => t.toLocaleLowerCase(YEREL)

try {
  if (new URLSearchParams(location.search).has('lang')) localStorage.setItem('dil', document.documentElement.lang)
} catch {}

if (ingilizce) {
  for (const x of document.querySelectorAll('[data-en]')) x.innerHTML = x.dataset.en
  for (const x of document.querySelectorAll('[data-en-aria]')) x.setAttribute('aria-label', x.dataset.enAria)
  for (const x of document.querySelectorAll('[data-en-ph]')) x.placeholder = x.dataset.enPh
  for (const x of document.querySelectorAll('[data-en-icerik]')) x.content = x.dataset.enIcerik
}
document.documentElement.classList.remove('bekle')

const dugme = document.querySelector('.serit-dil')
dugme.textContent = L('English', 'Türkçe')
dugme.lang = L('en', 'tr')
dugme.href = L('?lang=en', '?lang=tr')
// Açık olan şehir dil değişince korunur.
dugme.addEventListener('click', (e) => {
  e.preventDefault()
  location.href = location.pathname + dugme.getAttribute('href') + location.hash
})
