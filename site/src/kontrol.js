import { L } from './dil.js'
import { gun } from './ortak.js'

export function kontrol(s, kisa = false) {
  const ad = L('Son kontrol', 'Last checked')
  const t = s.kontrol
  if (!t) return `<small class="son-kontrol">${ad}: ${L('bilinmiyor', 'unknown')}</small>`
  const tarih = kisa ? t.split('-').reverse().join('.') : gun(t)
  return `<small class="son-kontrol">${ad}: <time datetime="${t}">${tarih}</time></small>`
}

export function bildir(s) {
  const url = new URL('https://github.com/Ayberkrk/indi-bindi/issues/new')
  url.search = new URLSearchParams({ template: 'ucret.yml', title: '[Tarife] ' + s.ad, sehir: s.ad + ', ' + s.ulke })
  return `<a class="tarife-bildir" href="${url.href}" target="_blank" rel="noopener noreferrer">${L('Şehrimin ücreti değişti', 'Report a fare change')} ↗</a>`
}
