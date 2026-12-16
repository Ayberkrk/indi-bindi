// Applies the site's English translations (site/src/ceviri.js) to a JSON list of Turkish strings.
// node scripts/site_ceviri.mjs girdi.json cikti.json  ->  cikti.json: {"Türkçe": "English"} for every string that changes
import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const depo = fs.existsSync(path.join(kok, 'indi-bindi')) ? path.join(kok, 'indi-bindi') : kok
const site = path.join(depo, 'site', 'src')
// Node cannot import JSON without an attribute; the module is loaded with the JSON read from disk instead.
const kod = fs.readFileSync(path.join(site, 'ceviri.js'), 'utf8').replace(
  "import { sehir, ulke, metin } from './ceviri.json'",
  `const { sehir, ulke, metin } = ${fs.readFileSync(path.join(site, 'ceviri.json'), 'utf8')}`)
const gecici = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'ceviri-')), 'ceviri.mjs')
fs.writeFileSync(gecici, kod + '\nexport { KURAL }\n')
const C = await import(pathToFileURL(gecici).href)
const { sehir, ulke, metin } = JSON.parse(fs.readFileSync(path.join(site, 'ceviri.json'), 'utf8'))

const sonuc = {}
for (const t of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
  // kural() falls back to matching the start of a rider rule; outside that column it would rename operators.
  const onek = C.KURAL.find(([b]) => t.startsWith(b))
  const kural = onek && C.kural(t) === onek[1] ? t : C.kural(t)
  const aday = [sehir[t], ulke[t], metin[t], C.baslik(t), C.grup(t), kural, C.parca(t), /^\d+\s*dk\b/.test(t) && t.length < 60 ? C.sure(t) : t]  // sure() is for transfer windows only
  const en = (aday.find((x) => x && x !== t) ?? t).replace(/(\d)\s*dk\b/g, '$1 min')
  if (en !== t) sonuc[t] = en
}
fs.writeFileSync(process.argv[3], JSON.stringify(sonuc, null, 1))
fs.rmSync(path.dirname(gecici), { recursive: true })
