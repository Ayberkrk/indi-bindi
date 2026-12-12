import { karma } from './ortak.js'

// Her motif 80x80'lik bir karo. a zemin, b ve c boya rengi.
const MOTIF = {
  lale: (a, b, c) => `<path d="M40 70V38" stroke="${c}" stroke-width="5"/><path d="M40 66c-14 0-20-9-21-18 12 0 19 6 21 18Zm0 0c14 0 20-9 21-18-12 0-19 6-21 18Z" fill="${c}"/><path d="M22 10c5 5 8 6 10 12 2-7 5-11 8-16 3 5 6 9 8 16 2-6 5-7 10-12 3 18-3 33-18 33S19 28 22 10Z" fill="${b}"/><circle cx="0" cy="0" r="9" fill="${b}"/><circle cx="80" cy="0" r="9" fill="${b}"/><circle cx="0" cy="80" r="9" fill="${b}"/><circle cx="80" cy="80" r="9" fill="${b}"/>`,
  gunes: (a, b, c) => Array.from({ length: 12 }, (_, i) => `<path d="M40 40 34 4h12Z" fill="${i % 2 ? b : c}" transform="rotate(${i * 30} 40 40)"/>`).join('') + `<circle cx="40" cy="40" r="15" fill="${a}"/><circle cx="40" cy="40" r="9" fill="${b}"/>`,
  goz: (a, b, c) => `<circle cx="40" cy="40" r="35" fill="${b}"/><circle cx="40" cy="40" r="25" fill="#fff"/><circle cx="40" cy="40" r="16" fill="${c}"/><circle cx="40" cy="40" r="7" fill="${a}"/>`,
  dama: (a, b, c) => `<path d="M0 0h40v40H0zM40 40h40v40H40z" fill="${b}"/><circle cx="60" cy="20" r="11" fill="${c}"/><circle cx="20" cy="60" r="11" fill="${c}"/>`,
  pul: (a, b, c) => [[0, 80], [80, 80], [40, 40], [0, 0], [80, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="39" fill="${b}"/><circle cx="${x}" cy="${y}" r="27" fill="${a}"/><circle cx="${x}" cy="${y}" r="15" fill="${c}"/>`).join(''),
  zikzak: (a, b, c) => `<path d="M0 22 20 2l20 20L60 2l20 20v18L60 20 40 40 20 20 0 40Z" fill="${b}"/><path d="M0 62l20-20 20 20 20-20 20 20v18L60 60 40 80 20 60 0 80Z" fill="${c}"/>`,
  ceyrek: (a, b, c) => `<path d="M0 0h80A80 80 0 0 1 0 80Z" fill="${b}"/><path d="M0 0h54A54 54 0 0 1 0 54Z" fill="${c}"/><path d="M0 0h28A28 28 0 0 1 0 28Z" fill="${a}"/>`,
  yildiz: (a, b, c) => `<path d="M18 18h44v44H18z" fill="${b}"/><path d="M18 18h44v44H18z" fill="${b}" transform="rotate(45 40 40)"/><circle cx="40" cy="40" r="15" fill="${c}"/><circle cx="40" cy="40" r="6" fill="${a}"/><path d="M0 0h12L0 12ZM80 0H68l12 12ZM0 80h12L0 68ZM80 80H68l12-12Z" fill="${c}"/>`,
}
export const MOTIFLER = Object.keys(MOTIF)

export function karo(motif, [a, b, c]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><path fill="${a}" d="M0 0h80v80H0z"/>${MOTIF[motif](a, b, c)}</svg>`
}
export const karoUrl = (motif, renk) => `url("data:image/svg+xml,${encodeURIComponent(karo(motif, renk))}")`

// [zemin, boya 1, boya 2]
export const TAKIMLAR = [
  ['#2a25c9', '#ffc60a', '#ff4fa3'],
  ['#f0127a', '#ffd84a', '#2a25c9'],
  ['#00a88d', '#ffe3f1', '#f0127a'],
  ['#ff6f14', '#3b0a45', '#ffd84a'],
  ['#ffc60a', '#f0127a', '#00a88d'],
  ['#7a1fd1', '#ff9ccb', '#ffc60a'],
  ['#ff8fc4', '#d6004c', '#2a25c9'],
]

export function sehirDeseni(id) {
  const h = karma(id + 'bilet')
  const renk = TAKIMLAR[h % TAKIMLAR.length]
  return { motif: MOTIFLER[(h >>> 4) % MOTIFLER.length], renk }
}

// Haritada sınıflar yalnız renkle değil dokuyla da ayrılır.
export function sinifDokusu(ctx, k, renk, oran) {
  const t = document.createElement('canvas')
  const b = 12 * oran
  t.width = t.height = b
  const c = t.getContext('2d')
  c.fillStyle = renk
  c.fillRect(0, 0, b, b)
  c.scale(oran, oran)
  c.fillStyle = c.strokeStyle = { eko: '#7fe3cf', ort: '#fff0a3', pah: '#ffc48f', asi: '#ff7db0', yok: '#cdbbd9' }[k]
  c.lineWidth = 2
  c.beginPath()
  if (k === 'eko') {
    c.arc(3, 3, 1.7, 0, 7)
    c.arc(9, 9, 1.7, 0, 7)
    c.fill()
  } else if (k === 'ort') {
    c.moveTo(-3, 9); c.lineTo(9, -3)
    c.moveTo(3, 15); c.lineTo(15, 3)
    c.stroke()
  } else if (k === 'pah') {
    c.rect(0, 0, 5, 5)
    c.rect(6, 6, 5, 5)
    c.fill()
  } else if (k === 'asi') {
    c.moveTo(0, 8); c.lineTo(3, 3); c.lineTo(9, 9); c.lineTo(12, 4)
    c.stroke()
  }
  const p = ctx.createPattern(t, 'repeat')
  p.setTransform(new DOMMatrix().scale(1 / oran))
  return p
}
