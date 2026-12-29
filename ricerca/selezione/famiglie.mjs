import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = path => readFileSync(new URL('../runs/' + path, import.meta.url), 'utf8')

// La chiave base viene sempre dal titolo prima dei due punti. Le etichette
// dopo la virgola (es. "with e6") e Accepted / Declined non creano famiglie.
// Anche "Van't", "Vant", "Réti", "Reti" e i separatori dei vecchi tag
// Lichess vengono confrontati nella stessa grafia.
function key(text) {
  return text.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')
}

const alias = new Map([
  ['russiangame', 'petrovsdefense'],
  ['robatschdefense', 'moderndefense'],
  ['queenspawn', 'queenspawngame'],
  ['kingspawnopening', 'kingspawngame'],
  ['viennagambit', 'viennagame'],
  ['queensindianaccelerated', 'queensindiandefense'],
  ['pseudoqueensindiandefense', 'queensindiandefense'],
  ['neogrunfelddefense', 'grunfelddefense'],
  ['semislavdefense', 'slavdefense'],
  ['slavindian', 'slavdefense'],
  ['englishorangutan', 'englishopening'],
  ['rapportjobavasystem', 'londonsystem'],
  ['yusupovrubinsteinsystem', 'rubinsteinopening']
])

export function family(name) {
  const [title, detail = ''] = name.split(':')
  const main = key(title.split(',')[0]).replace(/(?:accepted|declined)$/, '')
  // Nella revisione 468fab6 il Budapest del pilota è censito sotto il
  // titolo generico Indian Defense. Questi rinvii servono soltanto a
  // escludere linee note. Le altre indiane condividono un solo limite.
  if (main === 'indiandefense') {
    const variant = key(detail)
    if (variant.startsWith('budapestgambit')) return 'budapestgambit'
    if (variant.includes('londonsystem')) return 'londonsystem'
    if (variant.includes('blackmardiemergambit')) return 'blackmardiemergambit'
    if (variant.startsWith('pseudobenko')) return 'benkogambit'
    if (variant.startsWith('antigrunfeld')) return 'grunfelddefense'
    if (variant.startsWith('antinimzoindian')) return 'nimzoindiandefense'
  }
  return alias.get(main) ?? main
}

// Solo le radici e il libro preregistrato. Nessun dato di partita del pilota.
const sample = JSON.parse(load('20261229T164709580Z-P02-02/campione.json'))
const known = sample.map(p => p.family).filter(Boolean)
const pilot = [...load('P02-06/aperture.pgn').matchAll(/^\[Family "([^"]+)"\]$/gm)].map(m => m[1])
assert.equal(known.length, 240)
assert.equal(pilot.length, 64)
export const blocked = new Set([...known, ...pilot].map(family))
assert.equal(blocked.size, 41)
