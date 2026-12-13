import { kacir, sayi } from './ortak.js'

export const TR = '#f0127a'
export const DUNYA = '#4a45e8'
export const DORT = ['#4a45e8', '#f0127a', '#c98a00', '#0a9a86']
export const ip = (t) => `data-ip="${kacir(t)}"`

const eksenSayi = (enb, n = 4) => {
  const ham = enb / n
  const us = 10 ** Math.floor(Math.log10(ham))
  const adim = [1, 2, 2.5, 5, 10].map((k) => k * us).find((k) => k >= ham)
  return Array.from({ length: Math.floor(enb / adim + 1e-9) + 1 }, (_, i) => +(i * adim).toPrecision(10))
}

// Yatay çubuklar. Negatif değer varsa sıfır çizgisi ortaya alınır.
export function cubuk(l, { yaz, esik, esikAd }) {
  const enb = Math.max(...l.map((x) => x.v), esik ?? 0, 0)
  const enk = Math.min(...l.map((x) => x.v), 0)
  const en = enb - enk || 1
  const yer = (v) => ((v - enk) / en) * 100
  return `<div class="g-liste${enk < 0 ? ' g-eksi' : ''}">${l
    .map((x) => {
      const a = yer(Math.min(x.v, 0))
      return `<button type="button" class="g-satir${x.vurgu ? ' vurgu' : ''}" ${x.id ? `data-id="${x.id}"` : ''} ${ip(x.ip || `${x.ad}: ${yaz(x.v)}`)}><span>${x.ad}</span><i class="g-yol">${esik != null ? `<s style="left:${yer(esik)}%"></s>` : ''}<b style="left:${a}%;width:${Math.max(0.6, Math.abs(yer(x.v) - yer(0)))}%;background:${x.renk || DUNYA}" class="${x.v < 0 ? 'sol' : ''}"></b></i><em>${yaz(x.v)}</em></button>`
    })
    .join('')}${esik != null ? `<p class="g-esik"><s></s>${esikAd}</p>` : ''}</div>`
}

// İki değerin karşılaştırması: aynı satırda iki nokta.
export function halter(l, { yaz, adA, adB, renkA = DUNYA, renkB = TR, log }) {
  // Logaritmik eksende sıfır gösterilemez, ücretsiz şehirler tabloda kalır.
  if (log) l = l.filter((x) => x.a !== 0 && x.b !== 0)
  const deger = l.flatMap((x) => [x.a, x.b]).filter((v) => v != null)
  const enb = Math.max(...deger)
  const enk = log ? Math.min(...deger) * 0.9 : 0
  const yer = log ? (v) => (Math.log(v / enk) / Math.log(enb / enk)) * 100 : (v) => (v / enb) * 100
  const cizgi = log ? [] : eksenSayi(enb)
  const izgara = cizgi.map((v) => `<u style="left:${yer(v)}%"></u>`).join('')
  return `${gosterge([[adA, renkA], [adB, renkB]])}<div class="g-liste g-halter">${l
    .map((x) => {
      const [k, b] = [Math.min(x.a ?? x.b, x.b ?? x.a), Math.max(x.a ?? x.b, x.b ?? x.a)]
      const metin = [x.a != null && `${adA} ${yaz(x.a)}`, x.b != null && `${adB} ${yaz(x.b)}`].filter(Boolean).join(', ')
      return `<button type="button" class="g-satir${x.vurgu ? ' vurgu' : ''}" ${x.id ? `data-id="${x.id}"` : ''} ${ip(`${x.ad}: ${metin}`)}><span>${x.ad}</span><i class="g-yol">${izgara}<b class="bag" style="left:${yer(k)}%;width:${yer(b) - yer(k)}%"></b>${x.a != null ? `<b class="nokta" style="left:${yer(x.a)}%;background:${renkA}"></b>` : ''}${x.b != null ? `<b class="nokta" style="left:${yer(x.b)}%;background:${renkB}"></b>` : ''}</i></button>`
    })
    .join('')}${cizgi.length ? `<div class="g-eksen"><i>${cizgi.map((v) => `<span style="left:${yer(v)}%">${yaz(v)}</span>`).join('')}</i></div>` : ''}</div>`
}

export const gosterge = (l) => `<ul class="g-lejant">${l.map(([ad, r]) => `<li><i style="background:${r}"></i>${ad}</li>`).join('')}</ul>`

// Bir bütünün parçaları. Sığmayan etiket bloğa yazılmaz, ipucu ve tabloda kalır.
export function parca(satirlar, adlar, W, renk = DORT) {
  return `${gosterge(adlar.map((a, i) => [a, renk[i]]))}<div class="g-parcalar">${satirlar
    .map(([ad, d]) => {
      const t = d.reduce((a, b) => a + b, 0) || 1
      return `<div><span>${ad}</span><div class="g-parca">${d.map((v, i) => (v ? `<i tabindex="0" style="flex:${v};background:${renk[i]}" ${ip(`${ad}, ${adlar[i]}: ${sayi(v)} (${sayi((v / t) * 100)}%)`)}>${(v / t) * W > 34 ? sayi(v) : ''}</i>` : '')).join('')}</div></div>`
    })
    .join('')}</div>`
}

const svg = (W, H, ad, ic) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${kacir(ad)}">${ic}</svg>`

// Yığılmış sütunlar. d: [etiket, [değerler], ipucu]
export function sutun(d, { W, adlar, renk, ad, eksenAd, yaz = sayi }) {
  const H = 290
  const p = { l: 40, r: 6, u: 12, a: eksenAd ? 50 : 30 }
  const enb = Math.max(...d.map((x) => x[1].reduce((a, b) => a + b, 0)))
  const cizgi = eksenSayi(enb)
  const y = (v) => H - p.a - (v / enb) * (H - p.a - p.u)
  const adim = (W - p.l - p.r) / d.length
  const g = Math.min(24, adim - 3)
  const sik = Math.ceil(44 / adim)
  return `${gosterge(adlar.map((a, i) => [a, renk[i]]))}${svg(W, H, ad, `${cizgi.map((v) => `<path d="M${p.l} ${y(v)}H${W - p.r}" class="izgara"/><text x="${p.l - 8}" y="${y(v) + 5}" text-anchor="end">${yaz(v)}</text>`).join('')}${d
    .map(([e, v, t], i) => {
      let alt = 0
      const x = p.l + adim * (i + 0.5) - g / 2
      const son = v.findLastIndex((k) => k > 0)
      const ic = v
        .map((k, j) => {
          if (!k) return ''
          const [y0, y1] = [y(alt), y(alt + k)]
          alt += k
          const h = Math.max(1, y0 - y1 - (j < son ? 2 : 0))
          const r = j === son ? Math.min(4, h) : 0
          return `<path d="M${x} ${y0}v${-(h - r)}q0 ${-r} ${r} ${-r}h${g - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${renk[j]}"/>`
        })
        .join('')
      return `${ic}<rect x="${x - (adim - g) / 2}" y="${p.u}" width="${adim}" height="${H - p.a - p.u}" fill="transparent" ${ip(t)}/>${i % sik ? '' : `<text x="${x + g / 2}" y="${H - p.a + 20}" text-anchor="middle">${e}</text>`}`
    })
    .join('')}${eksenAd ? `<text x="${(W + p.l) / 2}" y="${H - 6}" text-anchor="middle">${eksenAd}</text>` : ''}`)}`
}

// Logaritmik eksenli dağılım. n: {x, y, renk, id, ad, ip, vurgu}. Sıfır değerler (ücretsiz şehirler) eksene girmez.
export function dagilim(n, { W, xs, ys, yazX, yazY, adX, ad }) {
  n = n.filter((k) => k.x > 0 && k.y > 0)
  const H = W < 480 ? 340 : 420
  const p = { l: 50, r: 14, u: 14, a: 50 }
  const ara = (k) => [Math.min(...n.map((a) => a[k])) * 0.85, Math.max(...n.map((a) => a[k])) * 1.15]
  const [X, Y] = [ara('x'), ara('y')]
  const log = (v, [a, b], c, e) => c + (Math.log(v / a) / Math.log(b / a)) * (e - c)
  const x = (v) => log(v, X, p.l, W - p.r)
  const y = (v) => log(v, Y, H - p.a, p.u)
  const ic = (v, A) => v > A[0] && v < A[1]
  const ben = n.find((k) => k.vurgu)
  const g = ben && ben.ad.length * 8.5 + 24
  const ex = ben && Math.max(p.l + g / 2, Math.min(W - p.r - g / 2, x(ben.x)))
  const ey = ben && (y(ben.y) < 60 ? y(ben.y) + 14 : y(ben.y) - 44)
  return svg(W, H, ad, `${ys.filter((v) => ic(v, Y)).map((v) => `<path d="M${p.l} ${y(v)}H${W - p.r}" class="izgara"/><text x="${p.l - 8}" y="${y(v) + 5}" text-anchor="end">${yazY(v)}</text>`).join('')}${xs.filter((v) => ic(v, X)).map((v) => `<text x="${x(v)}" y="${H - p.a + 20}" text-anchor="middle">${yazX(v)}</text>`).join('')}<text x="${(W + p.l) / 2}" y="${H - 6}" text-anchor="middle">${adX}</text>
    ${n.map((k) => `<circle cx="${x(k.x).toFixed(1)}" cy="${y(k.y).toFixed(1)}" r="${k.vurgu ? 9 : 5.5}" fill="${k.renk}" class="${k.vurgu ? 'ben' : ''}"/>`).join('')}
    ${n.map((k) => `<circle cx="${x(k.x).toFixed(1)}" cy="${y(k.y).toFixed(1)}" r="12" fill="transparent" data-id="${k.id}" ${ip(k.ip)}/>`).join('')}
    ${ben ? `<g pointer-events="none"><rect x="${ex - g / 2}" y="${ey}" width="${g}" height="28" rx="14" fill="#3b0a45"/><text x="${ex}" y="${ey + 19}" text-anchor="middle" class="ak">${ben.ad}</text></g>` : ''}`)
}

// Çizgiler ve isteğe bağlı bant. l: {ad, d:[...], renk}, dikey eksen logaritmik.
export function cizgi(l, { W, xs, bant, ys, yazY, ad, satirIp }) {
  const H = 330
  const p = { l: 52, r: 16, u: 14, a: 34 }
  const hepsi = [...l.flatMap((k) => k.d), ...(bant ? bant.flat() : [])].filter((v) => v != null)
  const [a, b] = [Math.min(...hepsi) * 0.93, Math.max(...hepsi) * 1.07]
  const x = (i) => p.l + (i / (xs.length - 1)) * (W - p.l - p.r)
  const y = (v) => H - p.a - (Math.log(v / a) / Math.log(b / a)) * (H - p.a - p.u)
  const yol = (d) => d.map((v, i) => (v == null ? '' : `${i && d[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join('')
  const adim = (W - p.l - p.r) / (xs.length - 1)
  const sik = Math.ceil(44 / adim)
  return `${svg(W, H, ad, `${ys.filter((v) => v > a && v < b).map((v) => `<path d="M${p.l} ${y(v)}H${W - p.r}" class="izgara"/><text x="${p.l - 8}" y="${y(v) + 5}" text-anchor="end">${yazY(v)}</text>`).join('')}
    ${bant ? `<path d="${yol(bant.map((k) => k[1]))}${bant.map((k, i) => `L${x(bant.length - 1 - i)} ${y(bant[bant.length - 1 - i][0])}`).join('')}Z" fill="${l[0].renk}" opacity=".14"/>` : ''}
    ${l.map((k) => `<path d="${yol(k.d)}" fill="none" stroke="${k.renk}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(k.d.length - 1)}" cy="${y(k.d.at(-1))}" r="5" fill="${k.renk}" stroke="#fff" stroke-width="2"/>`).join('')}
    ${xs.map((e, i) => `${(xs.length - 1 - i) % sik ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === xs.length - 1 ? 'end' : 'middle'}">${e}</text>`}<rect x="${x(i) - adim / 2}" y="${p.u}" width="${adim}" height="${H - p.a - p.u}" fill="transparent" ${ip(satirIp(i))}/>`).join('')}`)}`
}

// Ortak ipucu kutusu: fare, dokunma ve klavye odağıyla aynı bilgiyi verir.
export function ipucuKur() {
  const k = document.createElement('div')
  k.className = 'g-ipucu'
  k.hidden = true
  document.body.append(k)
  const goster = (h, x, y) => {
    k.hidden = !h
    if (!h) return
    k.textContent = h.dataset.ip
    k.style.transform = `translate(${Math.max(8, Math.min(innerWidth - k.offsetWidth - 8, x + 14))}px,${y < 90 ? y + 20 : y - k.offsetHeight - 14}px)`
  }
  addEventListener('pointermove', (e) => e.pointerType === 'mouse' && goster(e.target.closest?.('[data-ip]'), e.clientX, e.clientY))
  addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && goster(e.target.closest?.('[data-ip]'), e.clientX, e.clientY))
  addEventListener('focusin', (e) => {
    const h = e.target.closest?.('[data-ip]')
    if (!h?.matches(':focus-visible')) return
    const r = h.getBoundingClientRect()
    goster(h, r.left + r.width / 3, r.top)
  })
  addEventListener('focusout', () => goster(null))
  addEventListener('scroll', () => goster(null), { passive: true })
}
