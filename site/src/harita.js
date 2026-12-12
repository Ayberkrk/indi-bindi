import { kontrol } from './kontrol.js'
import { geoProjectionMutator, geoMercator, geoMercatorRaw, geoEqualEarthRaw, geoPath, geoCentroid, geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import { sehirler, bul, durum, dinle, degistir, sinif, SINIFLAR, YOK, OLCUTLER, para, sehreGit, jeton, azHareket } from './ortak.js'
import { L, YEREL } from './dil.js'
import { sinifDokusu } from './desen.js'

const $ = (q) => document.querySelector(q)
const cerceve = $('.harita-cerceve')
const tuval = $('.harita-tuval')
const ctx = tuval.getContext('2d')
const nabiz = $('.harita-nabiz')
const ipucu = $('.harita-ipucu')
const yan = $('.harita-yan')
const geri = $('.harita-geri')
const notu = $('.harita-not')
const kart = $('.harita-kart')
const KOYU = '#3b0a45'

const ulkeler = new Map()
for (const s of sehirler) {
  if (!ulkeler.has(s.iso)) ulkeler.set(s.iso, { iso: s.iso, ad: s.ulke, sehir: [] })
  ulkeler.get(s.iso).sehir.push(s)
}

// Dünya görünümü Equal Earth, ülke görünümü Mercator. Uçuş sırasında ikisi karışır.
const kar = geoProjectionMutator((t) => (l, p) => {
  const a = geoEqualEarthRaw(l, p)
  if (t === 0) return a
  const b = geoMercatorRaw(l, Math.max(-1.48, Math.min(1.48, p)))
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
})
let gor = { l: 28, p: 30, s: 200, t: 0 }
let taban = { ...gor }
let W = 0, H = 0, oran = 1
let dunya = []
let yollar = []
let acik = null // { iso, iller, saydam }
const illerBellek = new Map()
let suzgec = new Set()
let doku = {}
let deniz

function projeksiyon({ l, p, s, t }) {
  const pr = kar(t).rotate([-l, 0]).scale(s).translate([0, 0]).precision(t ? 0 : 0.6)
  const [, y] = pr([l, p])
  return pr.translate([W / 2, H / 2 - y]).clipExtent([[-30, -30], [W + 30, H + 30]])
}

function dunyaGorunumu() {
  // Dar ekranda dünya taşar, sağa sola sürüklenir.
  const s = Math.max(W / 5.5, H / 2.75)
  return { l: 20, p: W < 700 ? 22 : 14, s, t: 0 }
}

function olcule() {
  const b = cerceve.getBoundingClientRect()
  if (!b.width || (b.width === W && b.height === H)) return
  W = b.width
  H = b.height
  oran = Math.min(2, devicePixelRatio || 1)
  tuval.width = W * oran
  tuval.height = H * oran
  for (const s of [...SINIFLAR, YOK]) doku[s.k] = sinifDokusu(ctx, s.k, s.renk, oran)
  denizHazirla()
  taban = acik ? ulkeGorunumu(acik.iso, acik.iller) : dunyaGorunumu()
  gor = { ...taban }
  ciz()
}

function denizHazirla() {
  const t = document.createElement('canvas')
  t.width = 56 * oran
  t.height = 28 * oran
  const c = t.getContext('2d')
  c.scale(oran, oran)
  c.fillStyle = '#2a25c9'
  c.fillRect(0, 0, 56, 28)
  c.lineWidth = 2.5
  for (const [x, y] of [[14, 14], [42, 14], [0, 28], [28, 28], [56, 28], [0, 0], [28, 0], [56, 0]]) {
    c.fillStyle = '#2a25c9'
    for (const [r, b] of [[14, '#4a45ee'], [8, '#39b7f2']]) {
      c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill()
      c.strokeStyle = b; c.stroke()
    }
  }
  deniz = ctx.createPattern(t, 'repeat')
  deniz.setTransform(new DOMMatrix().scale(1 / oran))
}

const adet = (u) => `${u.sehir.length} ${u.sehir.length === 1 ? L('şehir', 'city') : u.iso === 'TUR' ? L('il', 'provinces') : L('şehir', 'cities')}`
const etkin = (s) => !suzgec.size || suzgec.has(sinif(s).k)
const ulkeSinifi = (u) => grupSinifi(u.sehir)
function grupSinifi(g) {
  const l = g.filter((s) => s[durum.olcut] != null)
  if (!l.length) return YOK
  return sinif({ [durum.olcut]: l.reduce((a, s) => a + s[durum.olcut], 0) / l.length })
}

function ciz() {
  if (!W || !dunya.length) return
  ctx.setTransform(oran, 0, 0, oran, 0, 0)
  ctx.globalAlpha = 1
  ctx.fillStyle = deniz
  ctx.fillRect(0, 0, W, H)
  const pr = projeksiyon(gor)
  const yol = geoPath(pr)
  ctx.lineJoin = 'round'
  yollar = []
  const saydam = acik?.saydam ?? 0
  for (const f of dunya) {
    const d = yol(f)
    if (!d) continue
    const p2 = new Path2D(d)
    const u = ulkeler.get(f.id)
    yollar.push([f.id, p2])
    if (acik && f.id === acik.iso && saydam === 1) continue
    ctx.fillStyle = acik ? '#8f74e8' : u?.sehir.some(etkin) ? doku[ulkeSinifi(u).k] : '#ffd3e8'
    ctx.fill(p2)
    ctx.strokeStyle = u && !acik ? KOYU : acik ? '#6d4fd6' : '#f29cc4'
    ctx.lineWidth = u && !acik ? 1.4 : 0.8
    ctx.stroke(p2)
  }
  const yerler = []
  if (acik?.iller) {
    ctx.globalAlpha = saydam
    acik.yol = []
    for (const f of acik.iller) {
      const d = yol(f)
      if (!d) continue
      const p2 = new Path2D(d)
      const s = f.sehirler
      acik.yol.push([s, p2])
      ctx.globalAlpha = saydam
      ctx.fillStyle = s?.some(etkin) ? doku[grupSinifi(s).k] : '#ffd3e8'
      ctx.fill(p2)
      ctx.globalAlpha = saydam
      ctx.strokeStyle = s ? KOYU : '#e07bb0'
      ctx.lineWidth = s ? 1.6 : 1
      ctx.stroke(p2)
    }
    const secili = acik.yol.find(([s]) => s?.some((x) => x.id === durum.id))
    if (secili) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 7
      ctx.stroke(secili[1])
      ctx.strokeStyle = '#f0127a'
      ctx.lineWidth = 4
      ctx.stroke(secili[1])
    }
  }
  const gorunen = acik ? (saydam > 0.5 ? ulkeler.get(acik.iso).sehir : []) : sehirler.filter((s) => s.k)
  ctx.globalAlpha = acik ? saydam : 1
  for (const s of gorunen) {
    const k = s.k || s.merkez
    if (!k) continue
    const n = pr(k)
    if (!n || n[0] < -20 || n[0] > W + 20 || n[1] < -20 || n[1] > H + 20) continue
    if (!etkin(s)) continue
    yerler.push([s, n[0], n[1]])
    if (s.plaka) continue
    const r = acik ? 11 : 4.5
    const renk = sinif(s).renk
    ctx.beginPath(); ctx.arc(n[0], n[1], r + (acik ? 4 : 1.5), 0, 7); ctx.fillStyle = KOYU; ctx.fill()
    ctx.beginPath(); ctx.arc(n[0], n[1], r, 0, 7); ctx.fillStyle = acik ? '#fff' : renk; ctx.fill()
    if (acik) { ctx.beginPath(); ctx.arc(n[0], n[1], r - 3.5, 0, 7); ctx.fillStyle = renk; ctx.fill() }
  }
  if (acik && saydam > 0.9) etiketle(yerler)
  ctx.globalAlpha = 1
  acikYerler = yerler
  const ben = bul.get(durum.id)
  const bk = ben.k || (acik ? ben.merkez : [35, 39])
  const n = bk && (!acik || acik.iso === ben.iso) ? pr(bk) : null
  nabiz.hidden = !n || (acik && ben.plaka) || n[0] < 0 || n[0] > W || n[1] < 0 || n[1] > H
  if (n) nabiz.style.transform = `translate(${n[0]}px,${n[1]}px)`
}
let acikYerler = []

function etiketle(yerler) {
  const dolu = yerler[0]?.[0].plaka ? [] : yerler.map(([, x, y]) => [x - 13, y - 13, x + 13, y + 13])
  const dar = W < 600
  const il = yerler[0]?.[0].plaka
  const boy = dar ? 11.5 : 14
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const sirali = [...yerler].sort((a, b) => (b[0].id === durum.id) - (a[0].id === durum.id) || b[0].nufus - a[0].nufus)
  for (const [s, x, y0] of sirali) {
    ctx.font = `700 ${boy}px "Gabarito Variable"`
    const a = s.ad
    const b = para(s.u, s.pb)
    const g = Math.max(ctx.measureText(a).width, ctx.measureText(b).width) + 6
    const h = boy * 2.2
    // Şehir iğnelerinde etiket sırayla üstte, altta, sağda ve solda denenir.
    const aday = il ? [[x, y0]] : [[x, y0 - 17 - h / 2], [x, y0 + 17 + h / 2], [x + 18 + g / 2, y0], [x - 18 - g / 2, y0]]
    let cx, y
    const yer = aday.find(([ax, ay]) => {
      cx = Math.max(g / 2 + 2, Math.min(W - g / 2 - 2, ax))
      y = ay
      const k = [cx - g / 2, y - h / 2, cx + g / 2, y + h / 2]
      if (dolu.some((d) => k[0] < d[2] && k[2] > d[0] && k[1] < d[3] && k[3] > d[1])) return false
      dolu.push(k)
      return true
    })
    if (!yer) continue
    ctx.lineWidth = 4.5
    ctx.strokeStyle = '#fff'
    ctx.fillStyle = KOYU
    ctx.strokeText(a, cx, y - boy * 0.52)
    ctx.fillText(a, cx, y - boy * 0.52)
    ctx.strokeText(b, cx, y + boy * 0.56)
    ctx.fillText(b, cx, y + boy * 0.56)
  }
}

function ulkeGorunumu(iso, iller) {
  const m = geoMercator().rotate([-geoCentroid({ type: 'FeatureCollection', features: iller })[0], 0])
  const kx = W < 600 ? 14 : 46
  m.fitExtent([[kx, 62], [W - kx, H - 40]], { type: 'FeatureCollection', features: iller })
  const [l, p] = m.invert([W / 2, H / 2])
  return { l, p, s: Math.min(m.scale(), 60000), t: 1 }
}

let ucus
function uc(hedef, biter, adim) {
  cancelAnimationFrame(ucus)
  const bas = { ...gor }
  let dl = ((hedef.l - bas.l + 540) % 360) - 180
  const sure = azHareket.matches ? 0 : 1250
  const ilk = performance.now()
  const oranS = Math.log(hedef.s / bas.s)
  const f = (z) => {
    const q = sure ? Math.min(1, Math.max(0, (z - ilk) / sure)) : 1
    const e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2
    const s = bas.s * Math.exp(oranS * e)
    // Merkez, ölçekle birlikte kayar. Böylece hedef ekrandan kaçmaz.
    const m = Math.abs(oranS) < 0.01 ? e : (1 / bas.s - 1 / s) / (1 / bas.s - 1 / hedef.s)
    gor = { l: bas.l + dl * m, p: bas.p + (hedef.p - bas.p) * m, s, t: bas.t + (hedef.t - bas.t) * e }
    adim?.(e)
    ciz()
    if (q < 1) ucus = requestAnimationFrame(f)
    else biter?.()
  }
  f(ilk)
}

async function ilGetir(iso) {
  if (illerBellek.has(iso)) return illerBellek.get(iso)
  const y = await fetch(`./geo/${iso}.json`)
  if (!y.ok) throw new Error(iso)
  const t = await y.json()
  const f = feature(t, t.objects.il).features
  if (iso === 'TUR')
    for (const x of f) {
      const s = bul.get('T' + x.properties.id.slice(3))
      s.merkez = geoCentroid(x)
      x.sehirler = [s]
    }
  else
    for (const s of ulkeler.get(iso).sehir) {
      // Kıyı sadeleştirilince liman şehirleri denizde kalabiliyor. O zaman en yakın bölge alınır.
      const x = f.find((b) => geoContains(b, s.k)) ?? f.reduce((a, b) => (kiyiya(b, s.k) < kiyiya(a, s.k) ? b : a))
      ;(x.sehirler ??= []).push(s)
    }
  illerBellek.set(iso, f)
  return f
}

function kiyiya(b, [l, p]) {
  const k = Math.cos((p * Math.PI) / 180)
  let en = Infinity
  for (const nokta of b.geometry.coordinates.flat(b.geometry.type === 'Polygon' ? 1 : 2)) en = Math.min(en, ((nokta[0] - l) * k) ** 2 + (nokta[1] - p) ** 2)
  return en
}

let istek = 0
export async function ulkeAc(iso) {
  const no = ++istek
  if (acik?.iso === iso) return
  let iller
  try {
    iller = await ilGetir(iso)
  } catch {
    notu.textContent = L('Bu ülkenin haritası yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.', 'The map of this country could not be loaded. Check your connection and try again.')
    return
  }
  if (no !== istek) return
  notu.textContent = ''
  kart.hidden = true
  acik = { iso, iller, saydam: 0 }
  taban = ulkeGorunumu(iso, iller)
  geri.hidden = false
  cerceve.classList.remove('serbest')
  yanCiz()
  uc(taban, () => { acik.saydam = 1; ciz() }, (e) => (acik.saydam = Math.max(0, (e - 0.45) / 0.55)))
}
function dunyayaDon() {
  istek++
  acik = null
  kart.hidden = true
  taban = dunyaGorunumu()
  geri.hidden = true
  cerceve.classList.remove('serbest')
  yanCiz()
  uc(taban)
}
geri.onclick = dunyayaDon

function yakinlas(k) {
  cancelAnimationFrame(ucus)
  const s = Math.max(taban.s * 0.8, Math.min(taban.s * 14, gor.s * k))
  uc({ ...gor, s })
  cerceve.classList.toggle('serbest', s > taban.s * 1.05)
}
const [arti, eksi] = document.querySelectorAll('.harita-yakin button')
arti.onclick = () => yakinlas(1.7)
eksi.onclick = () => yakinlas(1 / 1.7)

function yanCiz() {
  if (!acik) {
    const l = [...ulkeler.values()].sort((a, b) => (b.iso === 'TUR') - (a.iso === 'TUR') || a.ad.localeCompare(b.ad, YEREL))
    yan.innerHTML = `<h3>${L(`${l.length} ülke ve ekonomi`, `${l.length} countries and economies`)}</h3><div class="yan-liste">${l.map((u) => `<button type="button" class="durak" data-iso="${u.iso}">${jeton(ulkeSinifi(u))}<b>${u.ad}</b><em>${u.sehir.length === 1 ? u.sehir[0].ad : adet(u)}</em></button>`).join('')}</div>`
    return
  }
  const u = ulkeler.get(acik.iso)
  const l = [...u.sehir].filter(etkin).sort((a, b) => (b[durum.olcut] ?? -1) - (a[durum.olcut] ?? -1) || a.ad.localeCompare(b.ad, YEREL))
  yan.innerHTML = `<h3>${u.ad}</h3><p>${L('Şehirler pahalıdan ucuza sıralanmıştır.', 'Cities are listed from highest to lowest fare.')}</p><div class="yan-liste">${l.map((s) => `<button type="button" class="durak" data-id="${s.id}"${s.id === durum.id ? ' aria-current="true"' : ''}>${jeton(sinif(s))}<b>${s.ad}${kontrol(s, true)}</b><em>${para(s.u, s.pb)}</em></button>`).join('')}${l.length ? '' : `<p>${L('Bu fiyat grubunda şehir bulunmuyor.', 'There are no cities in this price group.')}</p>`}</div>`
}
yan.addEventListener('click', (e) => {
  const d = e.target.closest('.durak')
  if (!d) return
  d.dataset.iso ? ulkeAc(d.dataset.iso) : sehreGit(d.dataset.id)
  if (d.dataset.iso && innerWidth < 900) cerceve.scrollIntoView({ block: 'center', behavior: azHareket.matches ? 'auto' : 'smooth' })
})

// İmleç altındaki şehir ya da ülke
function altinda(x, y, pay = 18) {
  let en = null
  let m = pay ** 2
  for (const [s, sx, sy] of acikYerler) {
    if (s.plaka) continue
    const d = (sx - x) ** 2 + (sy - y) ** 2
    if (d < m) { m = d; en = s }
  }
  if (en && acik) return { sehir: en }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  if (acik?.yol) for (const [l, p] of acik.yol) {
    if (!l || !ctx.isPointInPath(p, x, y)) continue
    const uz = (s) => { const n = acikYerler.find(([a]) => a === s); return n ? (n[1] - x) ** 2 + (n[2] - y) ** 2 : Infinity }
    return { sehir: l.reduce((a, b) => (uz(b) < uz(a) ? b : a)) }
  }
  for (const [id, p] of yollar) if (ctx.isPointInPath(p, x, y)) return { ulke: id, sehir: en && en.iso === id && !acik ? en : null }
  return en ? { ulke: en.iso } : null
}

function kartCiz(s) {
  const sn = sinif(s)
  const bilgi = [L(`Satın alma gücüyle ${OLCUTLER.his.yaz(s.his)}`, `${OLCUTLER.his.yaz(s.his)} at purchasing power parity`), s.dk != null ? L(`${OLCUTLER.dk.yaz(s.dk)} çalışma süresi`, `${OLCUTLER.dk.yaz(s.dk)} of work`) : ''].filter(Boolean).join(', ')
  kart.hidden = false
  kart.innerHTML = `<div><b>${s.ad}${kontrol(s, true)}</b><span>${jeton(sn)} ${sn.ad}</span></div><strong>${para(s.u, s.pb)}</strong><p>${bilgi}</p><button type="button" class="dugme d-limon">${L('Ayrıntılı analiz', 'Full analysis')}</button>`
  kart.querySelector('button').onclick = () => sehreGit(s.id)
}

const parmak = new Map()
let surukle = null
tuval.addEventListener('pointerdown', (e) => {
  cancelAnimationFrame(ucus)
  if (acik && acik.saydam < 1) { acik.saydam = 1; gor = { ...taban }; ciz() }
  parmak.set(e.pointerId, [e.offsetX, e.offsetY])
  surukle = { x: e.offsetX, y: e.offsetY, yol: 0, gor: { ...gor } }
  tuval.setPointerCapture(e.pointerId)
})
let kare
const tembel = () => { kare ||= requestAnimationFrame(() => { kare = 0; ciz() }) }
tuval.addEventListener('pointermove', (e) => {
  if (parmak.has(e.pointerId)) {
    const once = parmak.get(e.pointerId)
    const simdi = [e.offsetX, e.offsetY]
    if (parmak.size === 2) {
      const diger = [...parmak].find(([k]) => k !== e.pointerId)[1]
      const k = Math.hypot(simdi[0] - diger[0], simdi[1] - diger[1]) / Math.hypot(once[0] - diger[0], once[1] - diger[1])
      gor.s = Math.max(taban.s * 0.8, Math.min(taban.s * 14, gor.s * k))
      cerceve.classList.toggle('serbest', gor.s > taban.s * 1.05)
      surukle.yol = 99
    } else {
      const dx = simdi[0] - once[0]
      const dy = simdi[1] - once[1]
      surukle.yol += Math.abs(dx) + Math.abs(dy)
      gor.l -= ((dx / gor.s) * 180) / Math.PI
      if (gor.s > taban.s * 1.05 || e.pointerType === 'mouse')
        gor.p = Math.max(-58, Math.min(76, gor.p + ((dy / gor.s) * 180 * Math.cos((gor.p * Math.PI) / 180)) / Math.PI))
    }
    parmak.set(e.pointerId, simdi)
    ipucu.hidden = true
    tembel()
    return
  }
  const a = altinda(e.offsetX, e.offsetY)
  const u = a?.ulke && ulkeler.get(a.ulke)
  tuval.style.cursor = a?.sehir || (u && a.ulke !== acik?.iso) ? 'pointer' : 'grab'
  const yazi = a?.sehir ? `${jeton(sinif(a.sehir))}<b>${a.sehir.ad}</b> ${para(a.sehir.u, a.sehir.pb)}${a.sehir[durum.olcut] != null ? `, ${OLCUTLER[durum.olcut].yaz(a.sehir[durum.olcut])}` : ''}` : u && a.ulke !== acik?.iso ? `${jeton(ulkeSinifi(u))}<b>${u.ad}</b> ${adet(u)}` : ''
  ipucu.hidden = !yazi
  if (yazi) {
    ipucu.innerHTML = yazi
    ipucu.style.transform = `translate(${Math.min(W - ipucu.offsetWidth - 8, e.offsetX + 14)}px,${Math.max(6, e.offsetY - 48)}px)`
  }
})
function birak(e) {
  parmak.delete(e.pointerId)
  if (e.type === 'pointerup' && surukle && surukle.yol < 8) {
    const a = altinda(e.offsetX, e.offsetY, e.pointerType === 'touch' ? 26 : 18)
    if (a?.sehir && acik) {
      degistir({ id: a.sehir.id })
      history.replaceState(null, '', '#/' + a.sehir.yol)
      kartCiz(a.sehir)
    }
    else if (a?.ulke && ulkeler.has(a.ulke)) ulkeAc(a.ulke)
    else if (a?.ulke) notu.textContent = L('Bu ülke için veri bulunmuyor. Desenli gösterilen ülkeler seçilebilir.', 'No data is available for this country. Patterned countries can be selected.')
  }
}
tuval.addEventListener('pointerup', birak)
tuval.addEventListener('pointercancel', birak)
tuval.addEventListener('pointerleave', () => (ipucu.hidden = true))

// Ölçüt düğmeleri ve fiyat grubu süzgeci
const olcutKap = $('.olcut')
olcutKap.innerHTML = Object.entries(OLCUTLER).map(([k, o]) => `<button type="button" role="radio" data-k="${k}">${o.ad}</button>`).join('')
olcutKap.onclick = (e) => e.target.dataset.k && degistir({ olcut: e.target.dataset.k })
olcutKap.onkeydown = (e) => {
  const y = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!y) return
  e.preventDefault()
  const k = Object.keys(OLCUTLER)
  degistir({ olcut: k[(k.indexOf(durum.olcut) + y + k.length) % k.length] })
  olcutKap.querySelector('[aria-checked=true]').focus()
}
const lejant = $('.lejant')
function lejantCiz() {
  const o = OLCUTLER[durum.olcut]
  olcutKap.querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-checked', b.dataset.k === durum.olcut)
    b.tabIndex = b.dataset.k === durum.olcut ? 0 : -1
  })
  $('.olcut-acik').textContent = o.acik
  const [s1, s2, s3] = o.sinir.map(o.yaz)
  const aralik = L([`${s1} altı`, `${s1} ile ${s2} arası`, `${s2} ile ${s3} arası`, `${s3} ve üzeri`], [`Under ${s1}`, `${s1} to ${s2}`, `${s2} to ${s3}`, `${s3} and over`])
  lejant.innerHTML = SINIFLAR.map((s, i) => `<button type="button" class="lej s-${s.k}" data-k="${s.k}" aria-pressed="${suzgec.has(s.k)}">${jeton(s)}<b>${s.ad}${kontrol(s, true)}</b><span>${aralik[i]}</span><em>${sehirler.filter((x) => sinif(x) === s).length} ${L('şehir', 'cities')}</em></button>`).join('')
}
lejant.onclick = (e) => {
  const k = e.target.closest('.lej')?.dataset.k
  if (!k) return
  suzgec.has(k) ? suzgec.delete(k) : suzgec.add(k)
  lejantCiz()
  yanCiz()
  ciz()
}

dinle((f) => {
  if (f.includes('olcut')) lejantCiz()
  yanCiz()
  ciz()
})
lejantCiz()
yanCiz()
ipucu.hidden = true

new IntersectionObserver(async ([g], go) => {
  if (!g.isIntersecting) return
  go.disconnect()
  try {
    const t = await (await fetch('./geo/dunya.json')).json()
    dunya = feature(t, Object.values(t.objects)[0]).features
    await document.fonts.load('700 14px "Gabarito Variable"', 'ığşİ')
    new ResizeObserver(olcule).observe(cerceve)
  } catch {
    notu.textContent = L('Harita yüklenemedi. Ülkeler listeden seçilebilir. Haritayı görüntülemek için sayfayı yenileyin.', 'The map could not be loaded. Countries can still be selected from the list. Refresh the page to view the map.')
  }
}, { rootMargin: '900px' }).observe(cerceve)
