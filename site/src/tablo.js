import { bul, dolar, kacir, sayi, yuzde } from './ortak.js'
import { L, YEREL, ingilizce } from './dil.js'
import { kod } from './etiket.js'

const { parca, sure, kural, ulkeAdi } = ingilizce ? await import('./ceviri.js') : { parca: (t) => t, sure: (t) => t, kural: (t) => t, ulkeAdi: (t) => t }
const tire = (t) => t.replace(/ • /g, ', ').replace(/[–—]/g, '-')
const YOK = `<span class="yok">${L('veri yok', 'no data')}</span>`

// Ham değerin ekrandaki metni. Dosya indirmede de aynı metinler kullanılır.
export function yazi(v, tur) {
  if (v == null || v === '') return ''
  switch (tur) {
    case 'sehir': return bul.get(v).ad
    case 'ulke': return ulkeAdi(v)
    case 's': return sayi(v, Math.abs(v) < 10 ? 2 : Math.abs(v) < 1000 ? 1 : 0)
    case 'tam': return sayi(v)
    case 'bir': return sayi(v, 1)
    case '$': return dolar(v)
    case 'y': return yuzde(v, 1)
    case 'o': return yuzde(v * 100, 1)
    case 'hak': return v < 0 ? L('tutarı belgelenmemiş', 'amount not documented') : v === 1 ? L('Ücretsiz', 'Free') : yuzde(v * 100, 1)
    case 'e': return v ? L('Evet', 'Yes') : L('Hayır', 'No')
    case 'k': return kod(v)
    case 't': return new Date(v + 'T12:00:00').toLocaleDateString(L('tr-TR', 'en-GB'))
    case 'p': return tire(parca(v))
    case 'd': return tire(sure(v))
    case 'h': return tire(kural(v))
    default: return String(v)
  }
}
const SAYISAL = new Set(['s', 'tam', 'bir', '$', 'y', 'o', 'hak'])

function hucre(v, tur) {
  if (v == null || v === '') return YOK
  if (tur === 'sehir') return `<a href="./index.html#/${bul.get(v).yol}">${bul.get(v).ad}</a>`
  if (tur === 'u') return `<a href="${kacir(v)}" target="_blank" rel="noopener">${L('Aç', 'Open')}</a>`
  return kacir(yazi(v, tur))
}

// Sıralanabilir tablo. sutun: [ad, tür], satir: ham değerler.
export function tablo(kutu, { sutun, satir, ad, sirala = null, azalan = true, adim = 50, vurgu, ilk = false }) {
  let goster = adim
  const uzun = sutun.map(([, t], j) => ['m', 'h', 'p'].includes(t) && satir.some((r) => String(r[j] ?? '').length > 46))
  function ciz() {
    let l = satir
    if (sirala != null) {
      const t = sutun[sirala][1]
      const deger = (r) => (SAYISAL.has(t) || t === 'e' || t === 't' ? r[sirala] : yazi(r[sirala], t))
      l = [...satir].sort((a, b) => {
        const [x, y] = [deger(a), deger(b)]
        if (x == null || x === '') return y == null || y === '' ? 0 : 1
        if (y == null || y === '') return -1
        return (typeof x === 'number' ? x - y : x.localeCompare(y, YEREL)) * (azalan ? -1 : 1)
      })
    }
    kutu.innerHTML = `<div class="an-tablo${ilk ? ' ilk' : ''}" tabindex="0" role="region" aria-label="${kacir(ad)}"><table><thead><tr>${sutun
      .map(([a, t], j) => `<th scope="col" class="${SAYISAL.has(t) ? 'sag' : ''}" aria-sort="${j === sirala ? (azalan ? 'descending' : 'ascending') : 'none'}"><button type="button" data-j="${j}">${a}</button></th>`)
      .join('')}</tr></thead><tbody>${l
      .slice(0, goster)
      .map((r) => `<tr${vurgu && r[vurgu[0]] === vurgu[1] ? ' class="vurgu"' : ''}>${r.map((v, j) => `<td class="${SAYISAL.has(sutun[j][1]) ? 'sag' : uzun[j] ? 'uzun' : ''}">${hucre(v, sutun[j][1])}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div>${l.length > goster ? `<button type="button" class="dugme d-koyu an-fazla">${L(`Kalan ${sayi(l.length - goster)} satırı göster`, `Show the remaining ${sayi(l.length - goster)} rows`)}</button>` : ''}`
    for (const b of kutu.querySelectorAll('th button'))
      b.onclick = () => {
        const j = +b.dataset.j
        azalan = sirala === j ? !azalan : SAYISAL.has(sutun[j][1])
        sirala = j
        const x = kutu.querySelector('.an-tablo').scrollLeft
        ciz()
        kutu.querySelector('.an-tablo').scrollLeft = x
        kutu.querySelector(`th button[data-j="${j}"]`).focus({ preventScroll: true })
      }
    const f = kutu.querySelector('.an-fazla')
    if (f) f.onclick = () => ((goster = Infinity), ciz())
  }
  ciz()
}

export function indir(dosya, sutun, satir) {
  const alan = (t) => (/[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t)
  // Sayılar noktalı ve birimsiz yazılır, böylece her tablolama programı aynı değeri okur.
  const metin = (v, t) => (v == null ? '' : typeof v === 'number' && t !== 'e' ? String(v) : t === 't' ? v : yazi(v, t))
  const d = [sutun.map((s) => alan(s[0])), ...satir.map((r) => r.map((v, j) => alan(metin(v, sutun[j][1]))))]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + d.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' }))
  a.download = dosya + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
