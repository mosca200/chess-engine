import { genera } from './aperture.mjs'
import { programma } from './calendario.mjs'

// Il processo separato consente al cronometro di restare attivo anche
// durante la ricostruzione delle posizioni di tutte le campagne precedenti.
const aperture=genera()
process.stdout.write(JSON.stringify({aperture,calendario:programma(aperture)}))
