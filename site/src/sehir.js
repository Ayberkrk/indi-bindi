import { kontrol, bildir } from './kontrol.js'
import { guncel, sehirler, bul, durum, dinle, sinif, SINIFLAR, OLCUTLER, sayi, para, dolar, kurla, ORTANCA_TR, ORTANCA_DUNYA, gun, kacir, jeton, rastgele, sehreGit, sira, aylik, aylikKart } from './ortak.js'
import { sehirDeseni, karoUrl } from './desen.js'
import { ARAC, koltuk } from './cizim.js'
import { ekonomi, sacilimCiz } from './ekonomi.js'
import { L, YEREL, kucuk } from './dil.js'

const kok = document.getElementById('sehir')
const tr = (a, b) => a.ad.localeCompare(b.ad, YEREL)
const YOLCU = L(
  { student: 'Öğrenci', teacher: 'Öğretmen', senior_65: '65 yaş üstü', disabled: 'Engelli', companion: 'Refakatçi' },
  { student: 'Student', teacher: 'Teacher', senior_65: 'Aged 65+', disabled: 'Disabled', companion: 'Companion' },
)
const YOLCU_SIRA = Object.keys(YOLCU)
const KADEME = L({ A: 'Resmî sayfa', B: 'Resmî belge', C: 'Haber veya ikincil kaynak' }, { A: 'Official page', B: 'Official document', C: 'News or secondary source' })
const temiz = (t) => kacir(t.replace(/ • /g, ', ').replace(/–/g, '-'))
const buyuk = (n) => (n >= 1e9 ? `${sayi(n / 1e9, 1)} ${L('milyar', 'billion')}` : n >= 1e6 ? `${sayi(n / 1e6, 1)} ${L('milyon', 'million')}` : sayi(n))

const panel = (ad, icerik) => `<article class="panel p-${ad}">${icerik}</article>`

function bilet(s) {
  const sn = sinif(s, 'his')
  const d = sehirDeseni(s.id)
  const kur = s.u ? kurla(s, s.u) : ''
  const [tS, tN] = sira(s, 'his', sehirler)
  const yerel = s.plaka ? sira(s, 'his', sehirler.filter((x) => x.plaka)) : null
  return `<div class="bilet">
    <div class="bilet-bas" style="background-image:${karoUrl(d.motif, d.renk).replace(/"/g, "'")}">
      <h2 style="--uz:${Math.max(6, s.ad.length)}" data-ad="${s.ad}">${s.ad}</h2>
    </div>
    <div class="bilet-orta">
      <p class="bilet-yer">${s.plaka ? L(`Plaka ${s.plaka}, Türkiye`, `Province ${s.plaka}, Türkiye`) : s.ulke}</p>
      <p class="bilet-fiyat">${para(s.u, s.pb)}</p>
      <p>${L('Tek biniş, tam ücret', 'Single ride, full fare')}${s.ind != null ? `. ${kacir(s.indAd || L('İndirimli', 'Reduced'))}: <b>${para(s.ind, s.pb)}</b>` : ''}</p>
      <p class="bilet-kapsam">${temiz(s.kapsam)}</p>
      ${kontrol(s)}
      ${bildir(s)}
      ${s.bitis ? `<p class="bilet-uyari">${L(`Bu tarife ${gun(s.bitis)} tarihinde değişecektir.`, `This tariff will change on ${gun(s.bitis)}.`)}</p>` : ''}
    </div>
    <div class="bilet-kocan s-${sn.k}">
      <p class="damga">${sn.ad}</p>
      <p class="his">${L(`Satın alma gücüne göre <b>${dolar(s.his)}</b>. Ortanca ücret 81 ilde ${dolar(ORTANCA_TR)}, dünya şehirlerinde ${dolar(ORTANCA_DUNYA)}`, `<b>${dolar(s.his)}</b> at purchasing power parity. The median fare is ${dolar(ORTANCA_TR)} in Türkiye and ${dolar(ORTANCA_DUNYA)} in world cities`)}</p>
      ${kur ? `<p>${L(`Güncel kurla ${kur}`, `${kur} at the current exchange rate`)}</p>` : ''}
      <p>${L(`Ücret sıralamasında ${yerel ? `81 il arasında <b>${yerel[0]}.</b>, ` : ''}${tN} şehir arasında <b>${tS}.</b> sırada`, `Fare rank: ${yerel ? `<b>${yerel[0]}</b> of 81 provinces, ` : ''}<b>${tS}</b> of ${tN} cities`)}</p>
    </div>
  </div>`
}

function eksen(s) {
  const v = s[durum.olcut]
  const o = OLCUTLER[durum.olcut]
  return panel(
    'eksen',
    `<h3>${v == null ? L(`${s.ad} için bu ölçütte veri bulunmuyor`, `No data for ${s.ad} on this measure`) : L(`${s.ad}: ${sehirler.filter((x) => x[durum.olcut] != null).length} şehir arasındaki konumu`, `${s.ad} among ${sehirler.filter((x) => x[durum.olcut] != null).length} cities`)}</h3>
     <p>${L(`Her daire bir şehri gösterir ve seçilebilir. Ölçüt: ${kucuk(o.ad)}.`, `Each circle represents a city and can be selected. Measure: ${kucuk(o.ad)}.`)}</p>
     <div class="kovan"></div>`,
  )
}

function kovanCiz(s) {
  const kap = kok.querySelector('.kovan')
  if (!kap) return
  const W = kap.clientWidth
  const dar = W < 640
  const H = dar ? 270 : 250
  const r = dar ? 4 : 6.5
  const olcut = durum.olcut
  const o = OLCUTLER[olcut]
  const grup = sehirler.filter((x) => x[olcut] != null).sort((a, b) => a[olcut] - b[olcut])
  const enb = grup.at(-1)[olcut]
  const x = (v) => 14 + Math.sqrt(v / enb) * (W - 28)
  const taban = H - 34
  const yer = []
  for (const g of grup) {
    const gx = x(g[olcut])
    const kom = yer.filter((p) => Math.abs(p.x - gx) < r * 2.1)
    let y = 0
    const aday = [0]
    for (const p of kom) {
      const dy = Math.sqrt((r * 2.1) ** 2 - (p.x - gx) ** 2)
      aday.push(p.y + dy, p.y - dy)
    }
    aday.sort((a, b) => Math.abs(a) - Math.abs(b))
    y = aday.find((c) => kom.every((p) => (p.x - gx) ** 2 + (p.y - c) ** 2 >= (r * 2.1) ** 2 - 0.01)) ?? 0
    yer.push({ g, x: gx, y })
  }
  const enY = Math.max(...yer.map((p) => Math.abs(p.y)))
  const orta = (taban + 36) / 2
  const sik = Math.min(1, ((taban - 36) / 2 - r - 5) / enY)
  const bas = [0, ...o.sinir]
  let sinirlar = ''
  const band = bas
    .map((b, i) => {
      const x0 = i ? x(b) : 0
      const kisa = { dk: b, gelir: i && o.yaz(b) }[olcut] ?? `${i === 3 ? '$' : ''}${sayi(b, 1)}`
      if (i) sinirlar += `<text x="${x0}" y="${dar ? taban + 18 : taban - 8}" ${dar ? 'text-anchor="middle"' : 'dx="6"'} class="kovan-sinir">${dar ? kisa : o.yaz(b)}</text>`
      const x1 = i < 3 ? x(o.sinir[i]) : W
      return `<rect x="${x0}" y="0" width="${Math.max(0, x1 - x0)}" height="${taban}" fill="${SINIFLAR[i].renk}" opacity=".26"/>
        <text x="${(x0 + x1) / 2}" y="${taban + 24}" text-anchor="middle" class="kovan-ad">${dar ? '' : SINIFLAR[i].ad}</text>
        ${i ? `<path d="M${x0} 0v${taban}" stroke="#3b0a45" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>` : ''}`
    })
    .join('')
  const ben = yer.find((p) => p.g.id === s.id)
  const etiketX = ben && Math.max(70, Math.min(W - 70, ben.x))
  kap.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${L(`Şehirlerin dağılımı, ölçüt: ${kucuk(o.ad)}`, `Distribution of cities by ${kucuk(o.ad)}`)}">${band}
    ${yer.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${(orta + p.y * sik).toFixed(1)}" r="${r}" fill="${sinif(p.g).renk}" stroke="${p.g.plaka ? '#3b0a45' : '#fff'}" stroke-width="1.6" data-id="${p.g.id}"/>`).join('')}${sinirlar}
    ${ben ? `<g pointer-events="none"><circle cx="${ben.x}" cy="${orta + ben.y * sik}" r="${r + 7}" fill="none" stroke="#f0127a" stroke-width="5" class="kovan-ben"/><path d="M${ben.x} ${orta + ben.y * sik - r - 8}L${etiketX} 34" stroke="#f0127a" stroke-width="4"/><rect x="${etiketX - 66}" y="4" width="132" height="32" rx="16" fill="#f0127a"/><text x="${etiketX}" y="25" text-anchor="middle" class="kovan-etiket">${s.ad.length > 12 ? s.ad.slice(0, 11) + '…' : s.ad}</text></g>` : ''}</svg>
    <p class="kovan-ipucu" role="status"><span class="cerceve-koyu"></span>${L('Koyu çerçeve: Türkiye. Beyaz çerçeve: diğer ülkeler.', 'Dark outline: Türkiye. White outline: other countries.')}</p>`
}
kok.addEventListener('pointerover', (e) => {
  const id = e.target.dataset?.id
  const ip = kok.querySelector('.kovan-ipucu')
  if (id && ip && e.target.tagName === 'circle') {
    const g = bul.get(id)
    ip.innerHTML = `${jeton(sinif(g))}<b>${g.ad}</b> ${OLCUTLER[durum.olcut].yaz(g[durum.olcut])}, ${para(g.u, g.pb)}`
  }
})

function emek(s) {
  if (!s.dk) return ''
  const aci = (Math.min(s.dk, 59.9) / 60) * 2 * Math.PI
  const tur = Math.floor(s.dk / 60)
  const px = 100 + 72 * Math.sin(aci)
  const py = 100 - 72 * Math.cos(aci)
  return panel(
    'emek',
    `<svg viewBox="0 0 200 200" class="saat" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#3b0a45"/><circle cx="100" cy="100" r="86" fill="#fff"/>
      ${Array.from({ length: 12 }, (_, i) => `<circle cx="100" cy="22" r="${i % 3 ? 3 : 6}" fill="#3b0a45" transform="rotate(${i * 30} 100 100)"/>`).join('')}
      ${tur ? '<circle cx="100" cy="100" r="72" fill="#f0127a"/>' : `<path d="M100 100V28A72 72 0 ${aci > Math.PI ? 1 : 0} 1 ${px} ${py}Z" fill="#f0127a"/>`}
      <path d="M100 100L${px} ${py}" stroke="#3b0a45" stroke-width="7" stroke-linecap="round"/><path d="M100 100V30" stroke="#3b0a45" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="100" r="10" fill="#ffc60a" stroke="#3b0a45" stroke-width="5"/></svg>
     <div><h3>${L(`Bir binişin karşılığı ${sayi(s.dk, 1)} dakikalık çalışma`, `One ride equals ${sayi(s.dk, 1)} minutes of work`)}</h3>
     <p>${L(`${s.ucretNet ? 'Net' : 'Brüt'} asgari ücret esas alınmıştır (aylık ${para(Math.round(s.asgari), s.pb)}). Haftada 5 gün gidiş dönüş için gereken çalışma süresi ${sayi((s.dk * 10) / 60, 1)} saattir.`, `Based on the ${s.ucretNet ? 'net' : 'gross'} minimum wage (${para(Math.round(s.asgari), s.pb)} per month). Commuting both ways 5 days a week requires ${sayi((s.dk * 10) / 60, 1)} hours of work.`)}</p></div>`,
  )
}

function aySonu(s) {
  if (!s.u) return ''
  const { tutar, duz, kart, kazanc, yol } = aylik(s, 44)
  const enUcuz = kart ?? aylikKart(s)
  const basabas = enUcuz ? Math.floor(enUcuz / s.u) + 1 : null
  const kartYazi = !basabas ? '' : basabas <= 44 ? L(` Aylık abonman ${para(enUcuz, s.pb)} olup ${basabas}. binişten itibaren avantajlıdır.`, ` The monthly pass costs ${para(enUcuz, s.pb)} and pays off from ride ${basabas}.`) : L(` Aylık abonman ${para(enUcuz, s.pb)} olup yalnızca ${basabas - 1} binişin üzerinde avantajlıdır.`, ` The monthly pass costs ${para(enUcuz, s.pb)} and pays off only beyond ${basabas - 1} rides.`)
  return panel(
    'ay',
    `<h3>${L(`Aylık işe gidiş dönüş gideri: ${para(tutar, s.pb)}`, `Monthly commuting cost: ${para(tutar, s.pb)}`)}</h3>
     <div class="binisler" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i${basabas && i >= basabas - 1 ? ' class="bedava"' : ''}></i>`).join('')}</div>
     <p>${L('22 iş günü, günde 2 biniş.', '22 working days, 2 rides per day.')}${s.pay != null ? L(` Bu tutar asgari ücretin yüzde ${sayi((tutar / duz) * s.pay, 1)} oranındadır.`, ` This equals ${sayi((tutar / duz) * s.pay, 1)}% of the minimum wage.`) : ''}${yol !== 'tek' ? L(` Tek biniş ücretiyle toplam ${para(duz, s.pb)} olurdu. ${yol === 'kart' ? 'Aylık abonman' : 'Aylık harcama tavanı'} ${para(kazanc, s.pb)} tasarruf sağlar.`, ` Paying per ride would cost ${para(duz, s.pb)}. The ${yol === 'kart' ? 'monthly pass' : 'monthly fare cap'} saves ${para(kazanc, s.pb)}.`) : ''}${kartYazi}</p>`,
  )
}

function zam(s) {
  const g = s.gecmis
  if (g.length < 2 || !g[0][1]) return ''
  const W = 520
  const H = 230
  const t0 = +new Date(g[0][0])
  const t1 = +new Date(guncel)
  const enb = Math.max(...g.map((p) => p[1]))
  const x = (t) => 10 + ((+new Date(t) - t0) / (t1 - t0)) * (W - 20)
  const y = (v) => H - 34 - (v / enb) * (H - 84)
  let d = `M${x(g[0][0])} ${H - 34}V${y(g[0][1])}`
  g.slice(1).forEach((p) => (d += `H${x(p[0])}V${y(p[1])}`))
  const kat = g.at(-1)[1] / g[0][1]
  const y0 = g[0][0].slice(0, 4)
  const bas = y0 === '2026' ? L('Bu yıl içinde ücret', 'This year the fare') : L(`${y0} yılından bu yana ücret`, `Since ${y0} the fare`)
  const degisim =
    kat >= 2
      ? L(`${sayi(kat, kat < 10 ? 1 : 0)} katına çıktı`, `has risen ${sayi(kat, kat < 10 ? 1 : 0)}-fold`)
      : kat > 1.005
        ? L(`yüzde ${sayi((kat - 1) * 100)} arttı`, `has risen by ${sayi((kat - 1) * 100)}%`)
        : kat < 0.995
          ? L(`yüzde ${sayi((1 - kat) * 100)} azaldı`, `has fallen by ${sayi((1 - kat) * 100)}%`)
          : L('değişmedi', 'has not changed')
  const baslik = `${bas} ${degisim}`
  return panel(
    'zam',
    `<h3>${baslik}</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Tam bilet', 'Full fare')}, ${gun(g[0][0])}: ${para(g[0][1], s.pb)}, ${gun(g.at(-1)[0])}: ${para(g.at(-1)[1], s.pb)}">
      <path d="${d}H${W - 10}V${H - 34}Z" fill="#ffc60a"/><path d="${d}H${W - 10}" fill="none" stroke="#ff8fc4" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      ${g.map((p) => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="7" fill="#fff" stroke="#f0127a" stroke-width="4"/><circle cx="${x(p[0])}" cy="${y(p[1])}" r="18" fill="transparent" data-zam="${gun(p[0])}: ${para(p[1], s.pb)}"/>`).join('')}
      <text x="10" y="${H - 8}">${y0 === '2026' ? new Date(t0).toLocaleDateString(YEREL, { month: 'long' }) : y0}</text><text x="${W - 10}" y="${H - 8}" text-anchor="end">${y0 === '2026' ? L('Aralık', 'December') : '2026'}</text></svg>
      <p class="zam-ipucu">${L(`İlk kayıt ${para(g[0][1], s.pb)}, güncel ücret ${para(g.at(-1)[1], s.pb)}. Tarihleri görmek için noktaları seçin. Kaydına ulaşılamayan ara artışlar olabilir.`, `First record ${para(g[0][1], s.pb)}, current fare ${para(g.at(-1)[1], s.pb)}. Select a point to see its date. Some intermediate changes may be missing from the record.`)}</p>`,
  )
}
const zamGoster = (e) => {
  const z = e.target.dataset?.zam
  if (z) kok.querySelector('.zam-ipucu').innerHTML = `<b>${z}</b>`
}
kok.addEventListener('pointerover', zamGoster)

function yolcular(s) {
  const l = s.yolcular.filter((y) => y[1] != null || y[2]).sort((a, b) => YOLCU_SIRA.indexOf(a[0]) - YOLCU_SIRA.indexOf(b[0]))
  if (!l.length) return ''
  const bedava = l.filter((y) => y[2]).length
  const d = sehirDeseni(s.id)
  return panel(
    'yolcu',
    `<h3>${bedava ? L(`${bedava} yolcu grubu ücretsiz yararlanıyor`, `${bedava} passenger group${bedava === 1 ? ' travels' : 's travel'} free`) : L('Yolcu gruplarına göre ücretler', 'Fares by passenger group')}</h3>
     <div class="koltuklar">${[['', s.u, 0, L('Tam ücret', 'Full fare')], ...l.map((y) => [...y.slice(0, 3), y[3]])]
       .map((y) => `<button type="button" class="koltuk" data-kural="${kacir((YOLCU[y[0]] || L('Tam', 'Adult')) + ': ' + y[3])}">${koltuk(karoUrl(d.motif, d.renk))}<b>${YOLCU[y[0]] || L('Tam', 'Adult')}</b><em>${y[2] ? L('Ücretsiz', 'Free') : para(y[1], s.pb)}</em></button>`)
       .join('')}</div>
     <p class="kural" role="status">${L('Koşulları görmek için bir yolcu grubu seçin.', 'Select a passenger group to see the conditions.')}</p>`,
  )
}
kok.addEventListener('click', (e) => {
  const k = e.target.closest('.koltuk')
  if (k) {
    kok.querySelector('.kural').textContent = k.dataset.kural.replace(/[–—]/g, '-')
    kok.querySelectorAll('.koltuk').forEach((x) => x.setAttribute('aria-pressed', x === k))
  }
  const id = e.target.closest('[data-id]')?.dataset.id
  if (id) sehreGit(id)
  zamGoster(e)
})

function araclar(s) {
  const AD = L({ bus: 'Otobüs', metro: 'Metro', tram: 'Tramvay', ferry: 'Vapur' }, { bus: 'Bus', metro: 'Metro', tram: 'Tram', ferry: 'Ferry' })
  const var_ = Object.keys(AD).filter((k) => s.modlar[k]?.[0])
  const ray = s.ray > 0 ? L(`Raylı sistem uzunluğu ${sayi(s.ray, 0)} km.`, `The rail network is ${sayi(s.ray, 0)} km long.`) : s.ray === 0 ? L('Kent içi raylı sistem bulunmuyor.', 'There is no urban rail network.') : ''
  return panel(
    'arac',
    `<h3>${var_.length === 1 ? L(`Toplu taşıma türü: ${kucuk(AD[var_[0]])}`, `Available mode: ${kucuk(AD[var_[0]])}`) : L(`${var_.length} toplu taşıma türü bulunuyor`, `${var_.length} modes of public transport`)}</h3>
     <div class="araclar">${Object.keys(AD)
       .map((k) => `<div class="${s.modlar[k]?.[0] ? '' : 'yok'}">${ARAC[k]}<b>${AD[k]}</b><em>${s.modlar[k]?.[0] ? (s.modlar[k][1] != null ? para(s.modlar[k][1], s.pb) : L('Var', 'Available')) : L('Yok', 'None')}</em></div>`)
       .join('')}</div>
     <p>${ray}${s.yolcu ? L(` Yıllık yolculuk sayısı ${buyuk(s.yolcu)}${s.yolcuYil ? ` (${kacir(s.yolcuYil)})` : ''}.`, ` Annual ridership is ${buyuk(s.yolcu)}${s.yolcuYil ? ` (${kacir(s.yolcuYil)})` : ''}.`) : ''}${s.tpay ? L(` Toplu taşımanın yolculuklardaki payı yüzde ${sayi(s.tpay, 0)}.`, ` Public transport accounts for ${sayi(s.tpay, 0)}% of trips.`) : ''}</p>`,
  )
}

function cepte(s) {
  const m = []
  const a = s.aktarma.find((x) => x[0] === 'Tam') || s.aktarma[0]
  if (a) m.push([L('Aktarma', 'Transfer'), `${a[1] != null ? para(a[1], s.pb) : ''}${a[2] ? ` (${temiz(a[2])})` : ''}`])
  s.kart.filter((k) => k[2] > 0 || k[3] > 0).slice(0, 1).forEach((k) => m.push([k[0], `${k[2] > 0 ? L(`${para(k[2], s.pb)} kart ücreti`, `${para(k[2], s.pb)} card fee`) : ''}${k[3] > 0 ? L(` ${para(k[3], s.pb)} iade edilebilir depozito`, ` ${para(k[3], s.pb)} refundable deposit`) : ''}`]))
  s.kart.filter((k) => k[1] != null && k[1] !== s.u).forEach((k) => m.push([L(`${k[0]} ile biniş`, `Ride paid by ${kucuk(k[0]).replace('qr', 'QR')}`), para(k[1], s.pb)]))
  s.ozel.forEach((o) => o[2] != null && m.push([o[0], para(o[2], s.pb)]))
  if (s.km5 != null && s.km10 != null && s.km5 !== s.km10) m.push([L('5 km / 10 km yolculuk', '5 km / 10 km trip'), `${para(s.km5, s.pb)} / ${para(s.km10, s.pb)}`])
  s.urun.filter((u) => u[1] === 'Tam').slice(0, 4).forEach((u) => m.push([temiz(u[0]), para(u[2], s.pb)]))
  const g = new Set()
  const l = m.filter(([k, v]) => v.trim() && !g.has(k + v) && g.add(k + v)).slice(0, 8)
  return l.length < 2 ? '' : panel('cep', `<h3>${L('Ödeme ve tarife ayrıntıları', 'Payment and fare details')}</h3><dl>${l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`)
}

function komsu(s) {
  const g = sehirler.filter((x) => x.his != null && x.id !== s.id)
  const yakin = (f) => g.filter(f).sort((a, b) => Math.abs(a.his - s.his) - Math.abs(b.his - s.his)).slice(0, 3)
  const l = [...yakin((x) => x.plaka), ...yakin((x) => !x.plaka)]
  return panel(
    'komsu',
    `<h3>${L('Satın alma gücüne göre benzer şehirler', 'Cities with similar purchasing power fares')}</h3><div class="duraklar">${l.map((x) => `<button type="button" class="durak" data-id="${x.id}">${jeton(sinif(x, 'his'))}<b>${x.ad}</b><span>${x.plaka ?? x.ulke}</span><em>${para(x.u, x.pb)}</em></button>`).join('')}</div>`,
  )
}

function kunye(s) {
  return panel(
    'kunye',
    `<h3>${L('Nüfus', 'Population')}: ${buyuk(s.nufus)}</h3><p>${L(`${s.plaka ? 'İl yüzölçümü' : s.idari ? 'İdari kent alanı' : 'Kentsel alan'} ${sayi(s.alan)} km², nüfus yoğunluğu kilometrekare başına ${sayi(s.yog)} kişi.`, `${s.plaka ? 'Province area' : s.idari ? 'Administrative city area' : 'Urban area'} ${sayi(s.alan)} km², population density ${sayi(s.yog)} per km².`)}${s.enf != null ? L(` ${s.ulke} için 2026 yıllık enflasyonu yüzde ${sayi(s.enf, 1)}.`, ` Annual inflation for ${s.ulke} in 2026 is ${sayi(s.enf, 1)}%.`) : ''}</p>
     <p>${s.tarih ? L(`Tarife ${gun(s.tarih)} tarihinden beri geçerlidir.`, `The tariff has been in effect since ${gun(s.tarih)}.`) : L('Tarifenin yürürlük tarihi bulunamamıştır.', 'The effective date of the tariff could not be found.')} ${L('Kaynak türü', 'Source type')}: ${kucuk(KADEME[s.kademe])}.${s.link ? ` <a href="${kacir(s.link)}" target="_blank" rel="noopener">${L('Kaynağı aç', 'Open source')}</a>` : ''} <a href="./kaynaklar.html#${s.yol}">${L('Tüm kaynaklar', 'All sources')}</a></p>`,
  )
}

const secim = (ad, l, s) =>
  `<label class="secim"><span>${ad}</span><select><option value="">${L('Seçin', 'Select')}</option>${l.map((x) => `<option value="${x.id}"${x.id === s.id ? ' selected' : ''}>${x.ad}${x.plaka ? '' : `, ${x.ulke}`}</option>`).join('')}</select></label>`
const iller = sehirler.filter((x) => x.plaka).sort(tr)
const dunya = sehirler.filter((x) => !x.plaka).sort(tr)

function ciz() {
  const s = bul.get(durum.id)
  const d = sehirDeseni(s.id)
  const eski = kok.getBoundingClientRect()
  kok.style.setProperty('--desen', karoUrl(d.motif, d.renk))
  kok.style.setProperty('--zemin', d.renk[0])
  document.title = `${s.ad}: ${para(s.u, s.pb)} | İndi Bindi`
  kok.innerHTML = `<div class="sehir-zemin" aria-hidden="true"></div><div class="puskul" aria-hidden="true"></div><div class="kap">
    <div class="degistir"><button type="button" class="dugme d-koyu" data-bul>${L('Şehir ara', 'Search city')}</button>${secim(L('81 il', 'Türkiye'), iller, s)}${secim(L('Dünya', 'World'), dunya, s)}<button type="button" class="dugme d-limon" data-rastgele>${L('Rastgele şehir', 'Random city')}</button></div>
    ${bilet(s)}
    <div class="paneller">${eksen(s)}${ekonomi(s)}${emek(s)}${aySonu(s)}${zam(s)}${yolcular(s)}${araclar(s)}${cepte(s)}${komsu(s)}${kunye(s)}</div></div>`
  // Bazı şehirlerde veri eksik olduğu için panel sayısı değişir, genişlikler satır satır eşlenir.
  const p = [...kok.querySelectorAll('.panel:not(.p-eksen, .p-eko)')]
  const en = [5, 7, 7, 5, 6, 6, 7, 5]
  p.forEach((x, i) => (x.style.gridColumn = `span ${i === p.length - 1 && i % 2 === 0 ? 12 : en[i]}`))
  kovanCiz(s)
  sacilimCiz(kok, s)
  kok.querySelectorAll('select').forEach((x) => (x.onchange = () => x.value && sehreGit(x.value, false)))
  kok.querySelector('[data-rastgele]').onclick = () => sehreGit(rastgele())
  // Aşağıda bir bölüm okunurken bilet değişirse sayfa zıplamasın.
  if (eski.bottom < innerHeight / 2) scrollBy({ top: kok.offsetHeight - eski.height, behavior: 'instant' })
}
dinle((f) => {
  if (f.includes('id')) {
    ciz()
    kok.querySelector('.bilet').classList.add('yeni')
  } else if (f.includes('olcut')) {
    const p = kok.querySelector('.p-eksen')
    p.outerHTML = eksen(bul.get(durum.id))
    kovanCiz(bul.get(durum.id))
  }
})
let gen = innerWidth
addEventListener('resize', () => {
  if (gen !== innerWidth) {
    gen = innerWidth
    kovanCiz(bul.get(durum.id))
    sacilimCiz(kok, bul.get(durum.id))
  }
})
