import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, statfsSync } from 'node:fs'
import { freemem } from 'node:os'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { atomico, blocca, hash, invariato, json, leggi, ora, recupera, salva, sha } from '../pilota/archivio.mjs'
import { verificaCalendario } from './aperture.mjs'
import { coda } from './coda.mjs'
import { misura, controlla } from './costo.mjs'
import { raccolta } from './partite.mjs'
import { revisione, verificaPiano } from './piano.mjs'
import { apri, area, run, verificaFile } from './processi.mjs'
import { conclusione } from './rapporto.mjs'
import { verificaPGN } from './soglia.mjs'

const file = nome => join(run, nome)
const stato = join(area, 'sessione.gz'), archivioCosto = join(area, 'costo.json.gz')
const pausa = join(area, 'ARRESTA')
const leggibile = file('RAPPORTO.md')

function diagnostica(e, sessione) {
  const incidente = { utc: ora(), fase: sessione.fase, id: e.partita?.id ?? null,
    ply: e.richiesta?.ply ?? null, tipo: e.name, codice: e.code ?? null }
  sessione.incidente = incidente
  salva(stato, sessione)
  // Lo stack ed eventuali percorsi restano solo nella diagnosi locale.
  salva(join(area, 'diagnosi.gz'), { incidente, stack: e.stack, partita: e.partita,
    richiesta: e.richiesta, scambio: e.exchange, costo: e.datiCosto })
  atomico(file('incidente.json'), json(incidente))
  atomico(file('sessione.json'), json(sessione))
  atomico(leggibile, '# P03-01-SEL · Prova tecnicamente non valida\n\nIncidente nella fase ' +
    incidente.fase + '. Nessun risultato d’ufficio né sostituzione. [Diagnosi](incidente.json).\n')
}

async function esegui(offline) {
  const contesto = verificaPiano(offline)
  const { impronta } = contesto
  console.log(ora(), 'Verifica della separazione dal pilota')
  const calendario = verificaCalendario()
  if (!offline) {
    const stat = statfsSync(area)
    assert(stat.bavail * stat.bsize >= 2 ** 30 && freemem() >= 3 * 2 ** 30, 'Spazio o memoria insufficienti')
  }
  const sessione = offline ? leggi(file('sessione.json')) : existsSync(stato) ? recupera(stato) :
    { impronta, commit: revisione(), inizio: ora(), fase: 'preparazione', coda: coda(calendario).stato(),
      processi: [], interruzioni: [] }
  assert.equal(sessione.impronta, impronta, 'Piano diverso')
  assert(!sessione.incidente, 'Prova tecnicamente non valida')
  const salvaStato = () => salva(stato, sessione)
  let sospendi = false
  const fermo = () => sospendi || existsSync(pausa)
  const segnale = () => { sospendi = true }
  let timer
  if (!offline) {
    assert.equal(sessione.commit, revisione(), 'Revisione diversa')
    if (fermo()) return console.log('Pausa richiesta con ARRESTA')
    process.on('SIGINT', segnale)
    process.on('SIGTERM', segnale)
    if (existsSync(stato) && !sessione.fine) {
      sessione.interruzioni.push({ ripresa: ora(), tipo: sessione.pausa ? 'pulita' : 'brusca',
        sospensione: sessione.pausa ?? null, prenotate: sessione.coda.attive })
      delete sessione.pausa
    }
    salvaStato()
  }
  try {
    if (!offline && !existsSync(archivioCosto)) {
      assert.equal(sessione.fase, 'preparazione', 'Misura già iniziata e non recuperabile')
      sessione.fase = 'costo'
      salvaStato()
      console.log(ora(), 'Costo isolato, 100 posizioni')
      const prove = await misura(apri)
      verificaFile()
      atomico(archivioCosto, gzipSync(JSON.stringify(prove)))
    }
    const raw = readFileSync(offline ? file('costo.json.gz') : archivioCosto)
    if (!offline && !sessione.costoSHA256) {
      assert.equal(sessione.fase, 'costo')
      sessione.costoSHA256 = sha(raw)
      salvaStato()
    }
    assert.equal(sha(raw), sessione.costoSHA256)
    const tempiCosto = JSON.parse(gunzipSync(raw))
    const costo = controlla(tempiCosto)
    invariato(file('costo.json.gz'), raw, offline)
    invariato(file('costo.json'), json(costo), offline)
    console.log(ora(), 'Costo C/S - 1', costo.costo, 'ammesso', costo.passa)
    if (!offline && !sessione.fine) {
      if (costo.passa) {
        sessione.fase = 'selezione'
        salvaStato()
        function mostra() {
          const s = sessione.coda
          console.log(ora(), 'partite', s.concluse, 'coppie assegnate', s.assegnate,
            'flussi', Object.keys(s.attive).length, 'prefisso', s.esito.prefisso,
            'LLR', s.esito.llr.toFixed(5), s.esito.esito)
        }
        timer = setInterval(mostra, 20000)
        if (!fermo()) await raccolta({ calendario, contesto, sessione, salvaStato, fermo })
        clearInterval(timer)
        mostra()
        if (!sessione.coda.esito.stop) {
          assert(fermo())
          sessione.pausa = ora()
          salvaStato()
          return console.log('Pausa. Per riprendere usare lo stesso comando dopo aver tolto ARRESTA, se presente.')
        }
      }
      sessione.fine = ora()
      sessione.fase = 'controlli'
      salvaStato()
    }
    conclusione({ calendario, contesto, sessione, costo, tempiCosto, offline })
    assert.equal(hash(file('costo.json.gz')), sessione.costoSHA256)
  } catch (e) {
    if (!offline) diagnostica(e, sessione)
    throw e
  } finally {
    clearInterval(timer)
    process.off('SIGINT', segnale)
    process.off('SIGTERM', segnale)
  }
}

if (import.meta.main) {
  const modo = process.argv[2]
  assert(process.argv.length === 2 || (process.argv.length === 3 && ['verifica', 'pgn'].includes(modo)))
  if (modo === 'pgn') {
    const riscontro = verificaPGN(readFileSync(file('partite.pgn'), 'utf8'), leggi(file('calendario.json')))
    console.log('Prima decisione dai soli PGN e calendario', riscontro.decisione, 'extra', riscontro.extra.coppie)
    assert.deepEqual(riscontro, leggi(file('sprt.json')))
  } else if (modo === 'verifica') await esegui(true)
  else if (existsSync(leggibile)) console.log(readFileSync(leggibile, 'utf8'))
  else {
    mkdirSync(area, { recursive: true })
    const sblocca = await blocca(area)
    try { await esegui(false) } finally { await sblocca() }
  }
}
