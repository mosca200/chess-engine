import assert from 'node:assert/strict'
import { ora, sha } from '../pilota/archivio.mjs'
import { limiti as pilota } from '../pilota/partite.mjs'

export const limiti = Object.freeze({ ...pilota, flussi: 12, ponder: false })
export const versioni = fase => fase === 1 ? ['C', 'G1'] : ['C', 'G1', 'G2', 'R']
export const digest = x => sha(JSON.stringify(x))

export function faseDi(calendario) {
  const fase = calendario[0].fase
  assert([1, 2].includes(fase))
  const avversari = fase === 1 ? ['C'] : ['G1', 'C', 'R']
  const candidato = fase === 1 ? 'G1' : 'G2'
  assert.equal(calendario.length, avversari.length * 128)
  const radici = new Set()
  for (const [i, r] of calendario.entries()) {
    const j = Math.floor(i / (2 * avversari.length))
    const prima = calendario[2 * avversari.length * j]
    assert.equal(r.id, (fase === 1 ? 1 : 129) + i)
    assert.equal(r.fase, fase)
    assert.equal(r.coppia, j + 1)
    assert.equal(r.avversario, avversari[(i >> 1) % avversari.length])
    assert.deepEqual([r.bianco, r.nero].sort(), [candidato, r.avversario].sort())
    if (i % 2) assert.equal(r.bianco, calendario[i - 1].nero)
    assert.deepEqual(r.mosse, prima.mosse)
    assert.equal(r.fen, prima.fen)
    assert.equal(r.famiglia, prima.famiglia)
    radici.add(r.fen)
  }
  assert.equal(radici.size, 64)
  return fase
}

// Ogni slot ha i propri processi e può avere un solo ID attivo. Il successore
// viene assegnato nella stessa transizione sincrona che chiude il precedente.
export function coda(calendario) {
  let prossimo = 0, concluse = 0, sessione = 0, fermata = false, ultimo = ''
  const attive = new Map(), eventi = [], complete = new Set()
  function assegna(flusso) {
    if (attive.has(flusso)) return attive.get(flusso)
    if (prossimo === calendario.length || fermata) return null
    const id = calendario[prossimo++].id
    attive.set(flusso, id)
    return id
  }
  function annota(evento) {
    assert(Number.isFinite(Date.parse(evento.utc)) && evento.utc >= ultimo)
    ultimo = evento.utc
    eventi.push({ ...evento, sessione })
  }
  function avvia(processi, utc = ora()) {
    assert(concluse < calendario.length)
    const precedente = eventi.at(-1)?.tipo
    const modo = !sessione ? 'inizio' : precedente === 'pausa' ? 'ripresa' : 'interruzione'
    const pid = new Set()
    assert.equal(processi.length, limiti.flussi)
    const nomi = versioni(calendario[0].fase)
    for (const gruppo of processi) {
      assert.deepEqual(Object.keys(gruppo).sort(), nomi)
      for (const m of Object.values(gruppo)) {
        assert(Number.isSafeInteger(m.pid) && m.pid > 0 && !pid.has(m.pid))
        assert(Date.parse(m.avvioUTC) <= Date.parse(utc))
        pid.add(m.pid)
      }
    }
    ++sessione
    fermata = false
    for (let i = 1; i <= limiti.flussi; i++) assegna(i)
    annota({ tipo: 'avvio', utc, modo, processi, attive: Object.fromEntries(attive) })
  }
  function registra(g, stop, recupero = false, utc = ora()) {
    const { id, flusso } = g
    assert(sessione && g.inizio <= g.fine && g.fine <= utc)
    assert.equal(attive.get(flusso), id, 'Gioco non prenotato su questo flusso')
    assert(!complete.has(id))
    assert(typeof stop === 'boolean' && (!fermata || stop) && (!recupero || stop))
    if (prossimo < calendario.length && !fermata) assert.equal(attive.size, limiti.flussi)
    fermata = stop
    complete.add(id)
    concluse++
    attive.delete(flusso)
    const nuova = assegna(flusso)
    annota({ tipo: 'chiusura', utc, id, flusso, stop, recupero, nuova, digest: digest(g) })
  }
  function pausa(utc = ora()) {
    assert(sessione && concluse < calendario.length && eventi.at(-1)?.tipo !== 'pausa')
    fermata = true
    annota({ tipo: 'pausa', utc, attive: Object.fromEntries(attive) })
  }
  return { eventi, attive, complete, avvia, registra, pausa,
    sessione: () => sessione, concluse: () => concluse }
}

export function ripercorri(calendario, eventi, partite) {
  const x = coda(calendario)
  for (const e of eventi) {
    if (e.tipo === 'avvio') x.avvia(e.processi, e.utc)
    else if (e.tipo === 'pausa') x.pausa(e.utc)
    else {
      const g = partite.get(e.id)
      assert(g && g.result)
      x.registra(g, e.stop, e.recupero, e.utc)
    }
    assert.deepEqual(x.eventi.at(-1), e, 'Cronologia di gioco incoerente')
  }
  for (const [id, g] of partite) assert(x.complete.has(id) || x.attive.get(g.flusso) === id)
  return x
}

// Il completamento di una partita non aspetta mai la fine di un'altra.
// Una pausa resta attiva fino al riavvio. Si chiudono solo le ricerche già inviate.
export async function distribuisci(x, turno, persisti, fermo) {
  let errore, pausa = false
  function stop() {
    pausa ||= Boolean(errore || fermo())
    return pausa
  }
  async function flusso(i) {
    try {
      while (x.attive.has(i) && !stop()) {
        const g = await turno(i, x.attive.get(i), stop)
        if (!g) {
          assert(stop())
          return
        }
        x.registra(g, stop())
        persisti()
      }
    } catch (e) { errore ??= e }
  }
  await Promise.all(Array.from({ length: limiti.flussi }, (_, j) => flusso(j + 1)))
  if (errore) throw errore
}

// Le finestre UCI servono a distinguere una coda piena sulla carta dalla
// sovrapposizione effettiva di ricerche in processi distinti. Ogni sessione
// usa il proprio orologio monotono, perciò non si sommano pause o riavvii.
export function simultaneita(calendario, eventi, partite, contesto) {
  const x = ripercorri(calendario, eventi, partite)
  assert.equal(x.concluse(), calendario.length)
  assert.equal(x.attive.size, 0)
  const attive = new Map(), finestre = new Map(), avvii = new Map(), attese = []
  let massimoPartite = 0, massimoRicerche = 0, ricambi = 0, turni = 0, pause = 0, ripreseBrusche = 0
  let recuperi = 0
  let nsDodici = 0, nsFinestra = 0, finestreNulle = 0
  for (const e of eventi) {
    if (e.tipo === 'avvio') {
      if (e.modo === 'interruzione') ripreseBrusche++
      avvii.set(e.sessione, e)
      finestre.set(e.sessione, { punti: [], inizio: Infinity, fine: 0 })
      for (const [i, id] of Object.entries(e.attive))
        attive.set(e.sessione + '/' + id, { flusso: +i, inizio: 0 })
      massimoPartite = Math.max(massimoPartite, Object.keys(e.attive).length)
    } else if (e.tipo === 'pausa') pause++
    else if (e.recupero) recuperi++
    else if (e.nuova != null) {
      const g = partite.get(e.id)
      const [sessione, , fine] = g.tempi.at(-1)
      assert.equal(sessione, e.sessione)
      attive.set(sessione + '/' + e.nuova, { flusso: e.flusso, inizio: fine })
      ricambi++
    }
  }
  const confronti = {}
  for (const r of calendario) {
    const g = partite.get(r.id)
    confronti[g.avversario] = (confronti[g.avversario] ?? 0) + 1
    assert.equal(g.tempi.length, g.replies.length)
    let prima = 0, ultimo = 0
    for (const [i, [s, inizio, fine]] of g.tempi.entries()) {
      const posto = attive.get(s + '/' + g.id)
      assert.equal(posto?.flusso, g.flusso)
      assert(s > prima || (s === prima && inizio >= ultimo))
      assert(Number.isSafeInteger(inizio) && inizio >= posto.inizio)
      const { engine, ns } = g.replies[i]
      assert(avvii.get(s).processi[g.flusso - 1][engine])
      assert(Number.isSafeInteger(ns) && ns > 0 && Number.isSafeInteger(fine) && inizio + ns <= fine)
      if (!i && posto.inizio) attese.push(inizio - posto.inizio)
      // L'intervallo di durata ns è interamente racchiuso fra invio e
      // barriera. Intersechiamo tutte le collocazioni possibili per avere
      // un limite inferiore anche in presenza di ritardi del processo Node.
      const f = finestre.get(s)
      f.inizio = Math.min(f.inizio, inizio)
      f.fine = Math.max(f.fine, fine)
      if (fine - ns < inizio + ns)
        f.punti.push([fine - ns, 1, g.flusso], [inizio + ns, -1, g.flusso])
      else finestreNulle++
      prima = s
      ultimo = fine
      turni++
    }
  }
  for (const { punti, inizio, fine } of finestre.values()) {
    if (fine) nsFinestra += fine - inizio
    punti.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const inCorso = new Set()
    let prec = punti[0]?.[0]
    for (const [t, delta, flusso] of punti) {
      if (inCorso.size === limiti.flussi) nsDodici += t - prec
      assert.equal(inCorso.has(flusso), delta < 0, 'Ricerche sovrapposte sullo stesso flusso')
      if (delta > 0) inCorso.add(flusso)
      else inCorso.delete(flusso)
      massimoRicerche = Math.max(massimoRicerche, inCorso.size)
      prec = t
    }
    assert.equal(inCorso.size, 0)
  }
  assert.equal(massimoPartite, limiti.flussi)
  assert.equal(massimoRicerche, limiti.flussi)
  assert(nsDodici > 0)
  attese.sort((a, b) => a - b)
  return { contesto, flussi: limiti.flussi, massimoPartite, massimoRicerche,
    ricambi, partite: partite.size, turni, sessioni: avvii.size, pause, ripreseBrusche, recuperi,
    anomalie: 0, confronti, nsDodici, nsFinestra, finestreNulle,
    intervalloFineInizioNs: { osservazioni: attese.length, mediana: attese[Math.floor(attese.length / 2)] ?? null,
      massimo: attese.at(-1) ?? null } }
}
