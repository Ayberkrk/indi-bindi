import { karo } from './desen.js'

const ic = (motif, renk) => karo(motif, renk).replace(/^<svg[^>]*>|<\/svg>$/g, '')

// Önden görünen süslü otobüs. Tabela, cam yazısı ve plaka HTML olarak üstüne oturur.
export function otobus() {
  const cicek = (x, y) => `<g transform="translate(${x} ${y})" class="far">
    ${Array.from({ length: 10 }, (_, i) => `<ellipse rx="13" ry="30" cy="-34" fill="${i % 2 ? '#ffc60a' : '#fff'}" transform="rotate(${i * 36})"/>`).join('')}
    <circle r="33" fill="#3b0a45"/><circle r="27" fill="#fff6c2" class="far-isik"/><circle r="12" fill="#ffc60a"/></g>`
  const kivrim = (d) => `<path d="${d}" fill="none" stroke="#3b0a45" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffc60a" stroke-width="8" stroke-linecap="round"/>`
  const sol = `${kivrim('M236 470c-30-34-84-30-92 4-5 24 26 34 36 14')}${kivrim('M236 510c-26 34-70 44-100 22')}
    <circle cx="180" cy="486" r="9" fill="#fff"/><circle cx="136" cy="532" r="9" fill="#fff"/>`
  return `<svg viewBox="0 0 800 640">
  <defs>
    <pattern id="o-kusak" width="46" height="46" patternUnits="userSpaceOnUse"><g transform="scale(.575)">${ic('yildiz', ['#2a25c9', '#ffc60a', '#ff4fa3'])}</g></pattern>
    <pattern id="o-tampon" width="36" height="36" patternUnits="userSpaceOnUse"><g transform="scale(.45)">${ic('dama', ['#fff', '#3b0a45', '#f0127a'])}</g></pattern>
    <pattern id="o-cati" width="44" height="44" patternUnits="userSpaceOnUse"><g transform="scale(.55)">${ic('pul', ['#ffc60a', '#00a88d', '#fff'])}</g></pattern>
    <clipPath id="o-cam"><path d="M112 172q0-26 26-26h524q26 0 26 26v206q0 22-22 22H134q-22 0-22-22Z"/></clipPath>
  </defs>
  <g fill="#3b0a45"><rect x="118" y="560" width="104" height="76" rx="20"/><rect x="578" y="560" width="104" height="76" rx="20"/></g>
  <g fill="#8c6a9c"><rect x="134" y="604" width="72" height="8"/><rect x="594" y="604" width="72" height="8"/></g>
  <path d="M70 214C30 206 14 226 14 262v48q0 22 20 22t20-22v-50q0-14 18-14Z" fill="#3b0a45"/><rect x="21" y="252" width="26" height="66" rx="11" fill="#9be7ff"/>
  <path d="M730 214c40-8 56 12 56 48v48q0 22-20 22t-20-22v-50q0-14-18-14Z" fill="#3b0a45"/><rect x="753" y="252" width="26" height="66" rx="11" fill="#9be7ff"/>
  <path d="M60 120Q64 10 178 10h444q114 0 118 110l12 430q0 34-34 34H82q-34 0-34-34Z" fill="#3b0a45"/>
  <path d="M74 122Q78 24 180 24h440q102 0 106 98l12 426q0 22-22 22H84q-22 0-22-22Z" fill="#f0127a"/>
  <path d="M88 124Q92 38 182 38h436q90 0 94 86l11 420q0 12-12 12H89q-12 0-12-12Z" fill="#ffc60a"/>
  <path d="M98 126Q102 48 184 48h432q82 0 86 78l11 414q0 6-6 6H93q-6 0-6-6Z" fill="#f0127a"/>
  <path d="M112 112q6-54 74-54h428q68 0 74 54Z" fill="url(#o-cati)"/>
  <rect x="150" y="52" width="500" height="82" rx="26" fill="#3b0a45" stroke="#fff" stroke-width="6"/>
  <path d="M112 172q0-26 26-26h524q26 0 26 26v206q0 22-22 22H134q-22 0-22-22Z" fill="#7fdcff" stroke="#3b0a45" stroke-width="12"/>
  <g clip-path="url(#o-cam)">
    <path d="M100 330q90-60 180-10t200-14 240 10v100H100Z" fill="#00a88d" opacity=".55"/>
    <path d="M180 140 92 400h70l88-260ZM300 140l-88 260h26l88-260Z" fill="#fff" opacity=".3"/>
    <g class="o-puskul">${Array.from({ length: 15 }, (_, i) => `<g transform="translate(${118 + i * 40} 146)"><path d="M-20 0h40q0 24-20 24T-20 0Z" fill="${['#f0127a', '#ffc60a', '#2a25c9'][i % 3]}"/><path d="M0 22v20" stroke="#3b0a45" stroke-width="4"/><circle cy="43" r="6" fill="#fff"/></g>`).join('')}</g>
  </g>
  <g class="nazar" style="transform-origin:620px 150px"><path d="M620 150v66" stroke="#3b0a45" stroke-width="4"/><circle cx="620" cy="240" r="27" fill="#2a25c9"/><circle cx="620" cy="240" r="18" fill="#fff"/><circle cx="620" cy="240" r="11" fill="#39b7f2"/><circle cx="620" cy="240" r="5" fill="#3b0a45"/></g>
  <rect x="94" y="410" width="612" height="24" fill="url(#o-kusak)"/>
  ${sol}<g transform="translate(800 0) scale(-1 1)">${sol}</g>
  <g class="kalp"><path d="M400 506c-58-34-50-72-22-72 12 0 19 8 22 16 3-8 10-16 22-16 28 0 36 38-22 72Z" fill="#fff" stroke="#3b0a45" stroke-width="6"/></g>
  ${cicek(126, 480)}${cicek(674, 480)}
  <rect x="52" y="540" width="696" height="42" rx="18" fill="url(#o-tampon)" stroke="#3b0a45" stroke-width="7"/>
  </svg>`
}

const govde = (renk, iciyle) => `<svg viewBox="0 0 100 100" aria-hidden="true">${iciyle(renk)}</svg>`
export const ARAC = {
  bus: govde('', () => `<rect x="20" y="80" width="14" height="14" rx="5" fill="#3b0a45"/><rect x="66" y="80" width="14" height="14" rx="5" fill="#3b0a45"/><rect x="12" y="10" width="76" height="76" rx="16" fill="#f0127a"/><rect x="28" y="15" width="44" height="10" rx="5" fill="#ffc60a"/><rect x="19" y="30" width="62" height="30" rx="7" fill="#bdf0ff"/><circle cx="26" cy="72" r="6" fill="#fff"/><circle cx="74" cy="72" r="6" fill="#fff"/><path d="M38 70h24v5H38z" fill="#3b0a45"/>`),
  metro: govde('', () => `<path d="M10 96h80M20 88l-8 8m68-8 8 8" stroke="#3b0a45" stroke-width="5" stroke-linecap="round"/><path d="M16 36Q16 8 50 8t34 28v40q0 12-12 12H28q-12 0-12-12Z" fill="#2a25c9"/><path d="M24 38q0-20 26-20t26 20v16H24Z" fill="#bdf0ff"/><path d="M48 18h4v36h-4z" fill="#2a25c9"/><circle cx="30" cy="72" r="6" fill="#ffc60a"/><circle cx="70" cy="72" r="6" fill="#ffc60a"/><path d="M16 60h68v4H16z" fill="#ff8fc4"/>`),
  tram: govde('', () => `<path d="M34 12 50 2l16 10M50 2v10" stroke="#3b0a45" stroke-width="4" fill="none" stroke-linejoin="round"/><path d="M14 96h72" stroke="#3b0a45" stroke-width="5" stroke-linecap="round"/><rect x="18" y="12" width="64" height="76" rx="12" fill="#00a88d"/><rect x="25" y="28" width="50" height="28" rx="6" fill="#e9fbff"/><path d="M18 62h64v8H18z" fill="#ffc60a"/><circle cx="50" cy="78" r="6" fill="#fff"/><rect x="36" y="16" width="28" height="8" rx="4" fill="#3b0a45"/>`),
  ferry: govde('', () => `<rect x="44" y="4" width="14" height="20" rx="3" fill="#d6004c"/><path d="M44 10h14v5H44z" fill="#fff"/><rect x="26" y="22" width="50" height="18" rx="5" fill="#ffc60a"/><rect x="17" y="38" width="68" height="20" rx="5" fill="#fff"/><g fill="#2a25c9"><circle cx="28" cy="48" r="4"/><circle cx="43" cy="48" r="4"/><circle cx="58" cy="48" r="4"/><circle cx="73" cy="48" r="4"/></g><path d="M6 56h88L82 82H20Z" fill="#f0127a"/><path d="M2 84q8-8 16 0t16 0 16 0 16 0 16 0 16 0v10H2Z" fill="#39b7f2"/>`),
}

export const koltuk = (url) => `<span class="koltuk-sirt" style="background-image:${url.replace(/"/g, "'")}"></span>`
