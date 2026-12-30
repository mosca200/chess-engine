export const modi = ['F', 'P']
export const note = [39, 127, 239, 312, 338]
export const radice = r => r.id + '/' + r.ply
const solo = (a, b) => a.filter(x => !b.includes(x))
const id = rows => [...new Set(rows.map(r => r.id))]
const somma = (rows, f) => rows.reduce((a, r) => a + f(r), 0)
const conteggi = (rows, f) => Object.fromEntries(Object.entries(Object.groupBy(rows, f))
  .map(([k, v]) => [k, v.length]))

export const fascia = r => r.finale.kind === 'mate' ? 'matto' : r.finale.value < -50 ? '<-50' : '>=-50'
export const gruppo = r => r.A !== r.giocata ? 'cambia' : r.finale.kind === 'mate' ? 'matto' : 'cp'
export const valida = (r, m) => r[m].allarme && gruppo(r) === 'cp' && r.giudizio.esito === 'difesa'

function misura(rows, m) {
  const prove = rows.filter(r => r[m].allarme)
  const verificate = rows.filter(r => !r.astensione)
  const nodi = somma(rows, r => r[m].nodi), ns = somma(rows, r => r[m].ns)
  const confermate = rows.filter(r => valida(r, m))
  const cp = prove.filter(r => gruppo(r) === 'cp')
  const costi = rows.map(r => r[m].nodi).sort((a, b) => a - b)
  const quantile = p => costi[Math.ceil(costi.length * p) - 1]
  return {
    verificate: verificate.length, ignote: verificate.length - prove.length,
    esaurite: rows.filter(r => r[m].limite).length, aTetto: rows.filter(r => r[m].nodi === 16384).length,
    allarmi: prove.length, partiteConAllarme: id(prove).length,
    gruppi: conteggi(prove, gruppo), fasce: conteggi(prove, fascia),
    incrocio: conteggi(prove, r => gruppo(r) + ' ' + fascia(r)),
    giudizi: conteggi(cp, r => r.giudizio.esito), confermate: confermate.map(radice),
    fasceConfermate: conteggi(confermate, fascia), partite: id(confermate),
    nodi, ordinamento: somma(rows, r => r[m].ordinamento), ns, nps: Math.round(nodi * 1e9 / ns),
    media: nodi / rows.length, percento: nodi * 100 / (rows.length * 262144),
    mediana: quantile(.5), p95: quantile(.95), massimo: costi.at(-1),
    scelteCambiate: rows.filter(r => r[m].cambio).length,
    decisioniRidotte: rows.filter(r => r[m].persi > 0).length,
    livelliPersi: somma(rows, r => r[m].persi), distribuzionePersi: conteggi(rows, r => r[m].persi)
  }
}

function confronto(rows) {
  const f = rows.filter(r => valida(r, 'F')), p = rows.filter(r => valida(r, 'P'))
  const guadagni = solo(id(p), id(f)), perdite = solo(id(f), id(p))
  const nuove = p.filter(r => !r.F.allarme)
  const necessarie = nuove.filter(r => r.giudizio.forzanti === 'escluso')
  return {
    F: id(f), P: id(p), guadagni, perdite,
    comuni: id(f).filter(n => id(p).includes(n)),
    radiciGuadagnate: nuove.map(radice), radiciPerse: f.filter(r => !r.P.allarme).map(radice),
    necessita: conteggi(nuove, r => r.giudizio.forzanti), necessarie: necessarie.map(radice),
    guadagniNecessari: id(necessarie).filter(n => guadagni.includes(n))
  }
}

export function sintesi(rows, giudizi, prove, regressioni) {
  const F = misura(rows, 'F'), P = misura(rows, 'P')
  const totale = confronto(rows)
  const note5 = confronto(rows.filter(r => note.includes(r.id)))
  const altre = confronto(rows.filter(r => !note.includes(r.id)))
  const seguito = P.partite.length > F.partite.length && totale.guadagniNecessari.length > 0 &&
    P.nodi * 100 <= rows.length * 262144 * 3
  const nodi = somma(giudizi, g => g.nodi), ns = somma(giudizi, g => g.ns)
  return {
    decisioni: rows.length, partite: id(rows).length,
    astensioni: conteggi(rows.filter(r => r.astensione), r => r.astensione),
    F, P, totale, note5, altre, seguito, guadagniSoloNoti: totale.guadagni.length > 0 && !altre.guadagni.length,
    giudice: { richieste: giudizi.length, esiti: conteggi(giudizi, g => g.esito),
      riusi: somma(rows, r => modi.filter(m => r[m].allarme && gruppo(r) === 'cp').length) - giudizi.length,
      esauriti: giudizi.filter(g => g.esaurito).map(radice),
      ignoti: giudizi.filter(g => g.esito === 'ignoto').map(radice),
      necessitaIgnota: giudizi.filter(g => g.forzanti === 'ignoto').map(radice),
      nodi, nodiForzanti: somma(giudizi, g => g.nodiForzanti), ns, nps: ns ? Math.round(nodi * 1e9 / ns) : 0 },
    prove: { allarmi: prove.length, nodi: somma(prove, p => p.controllo.nodi),
      foglie: somma(prove, p => p.controllo.foglie), tranquille: prove.filter(p => p.controllo.tranquille).length },
    regressioni: note.map(n => {
      const part = regressioni.filter(r => r.id === n)
      return { id: n, turni: part.length, riuso: part.filter(r => r.riuso).length,
        ...Object.fromEntries(modi.map(m => [m, part.filter(r => r[m].prova).map(r => r.ply)])) }
    })
  }
}