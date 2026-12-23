const formats = new Map([0, 3, 4].map(digits => [digits,
  new Intl.NumberFormat('it-IT', { useGrouping: 'always', minimumFractionDigits: digits, maximumFractionDigits: digits })]))
const n = (value, digits = 0) => formats.get(digits).format(value)
const signed = (value, digits = 0) => (value > 0 ? '+' : '') + n(value, digits)
const pct = value => signed(value, 4) + '%'
const range = p => 'da ' + pct(p.ci95[0]) + ' a ' + pct(p.ci95[1])
const code = v => '`' + v + '`'
const label = { totale: 'Totale', breve: 'Brevi', lunga: 'Lunghe' }
const join = cells => '| ' + cells.join(' | ') + ' |'
const elapsed = (a, b) => n((Date.parse(b) - Date.parse(a)) / 1000, 3)

function decision(r) {
  const d = r.decision, p = r.primary, t = r.results[0].time[0]
  const perFen = r.comparisons[0].wallMs.perFen
  const pvs = r.comparisons.find(c => c.group === 'totale' && c.left === 'SogliaConferma' && c.right === 'PVS')
  const verdict = { risparmio: 'Risparmio replicato', aggravio: 'Aggravio in visite', inconcludente: 'Esito inconcludente' }
  const clock = d.timeEvidence === 'inconcludente'
    ? 'L’intervallo comprende zero. Il segno osservato non dimostra un vantaggio temporale.'
    : 'Secondo l’intervallo appaiato la variante è ' + d.timeEvidence + ' su queste FEN.'
  return [
    '## Esito e decisione', '',
    '**' + verdict[d.visits] + '.** Sulle sole ' + p.positions + ' nuove FEN, SogliaConferma usa ' +
      n(p.leftNodes) + ' visite al quarto livello contro ' + n(p.rightNodes) + ' di Soglia. ' +
      'La differenza è **' + signed(p.delta) + ' visite (' + pct(p.percent) + ', IC 95% ' + range(p) + ')**. ' +
      'La variante costa meno in ' + p.fewer + ' FEN, altrettanto in ' + p.equal + ' e di più in ' + p.more + '.', '',
    'Il tempo esterno totale fino a d4 varia di **' + signed((t.leftNs - t.rightNs) / 1e6, 3) + ' ms (' +
      pct(t.percent) + ', IC 95% ' + range(t) + ')**. ' + clock + ' Sulla media delle tre repliche la variante è ' +
      'più rapida in ' + perFen.fewer + ' FEN e più lenta in ' + perFen.more + '. ' +
      'Rispetto a PVS la variazione è ' + pct(pvs.incremental.percent) + ' per le visite del quarto livello e ' +
      pct(pvs.wallMs.percent) + ' per il tempo totale.', '',
    '**' + (d.proceed ? 'Raccomando' : 'Non raccomando') + ' di proseguire con questa variante.** ' +
      'Il campione è completo e i controlli sono superati. ' +
      (p.ci95[1] < 0 ? 'L’intervallo delle visite è interamente sotto zero. ' :
        'L’intervallo delle visite non è interamente sotto zero. ') +
      (d.noSlower ? 'Il tempo osservato soddisfa' : 'Il tempo osservato non soddisfa') +
      ' il vincolo sul totale. Il criterio usa il segno del totale osservato e richiede entrambi i risultati. ' +
      'SogliaConferma rimane disattivata in attesa del riesame. AlphaBeta resta predefinito.'
  ].join('\n')
}

function sample(run) {
  const { sampling: s, manifestHash, manifest } = run
  const { source, upperBound } = s
  const groups = [['Storico', s.previous], ['Brevi', s.breve], ['Lunghe', s.lunga], ['Nuove', s.total]]
  const excluded = {
    'storico.id': 'ID storico', 'storico.partita': 'partita storica', 'campione.partita': 'partita già scelta',
    lunghezza: 'lunghezza', temi: 'temi', 'quota.breve': 'quota brevi piena', 'quota.lunga': 'quota lunghe piena',
    pezzi: 'meno di dieci pezzi', mosse: 'meno di due mosse legali'
  }
  return [
    '## Campione congelato', '',
    'Dai dieci registri del laboratorio sono stati ricostruiti [i problemi storici](storico.jsonl.gz), con ' +
      n(s.previous.n) + ' ID distinti e le relative partite. Applicando la prima mossa del frammento originale ' +
      'si ritrovano tutte le FEN, incluse le ' + s.pilot.matched + ' di sviluppo. Tra le ' + n(s.originalRows) +
      ' righe complete, esclusi gli ID storici e applicati temi e lunghezza, rimanevano al massimo ' +
      upperBound.breve + ' brevi e ' + upperBound.lunga + ' lunghe.', '',
    'Il [database Lichess](' + source.source + ') è distribuito con licenza ' + source.license + '. ' +
      'Il [prefisso archiviato](../../' + source.file + ') di ' + n(source.bytes) + ' byte, acquisito il ' +
      code(source.responseUTC) + ', coincide nei primi ' + n(source.original.bytes) + ' byte con il file storico. ' +
      'SHA-256 ' + code(source.sha256) + '. [Metadati della risposta HTTP](../../replica/dati/fonte.json). ' +
      'Delle ' + n(s.completeRows) + ' righe complete, escluse intestazione e coda parziale, sono entrate nel ' +
      'bacino solo le prime ' + n(s.pool) + '. Nessuna estensione ulteriore.', '',
    'Ordine ASCII per ID e permutazione Fisher–Yates con Mulberry32, seme ' + code(s.sampleSeed) +
      '. Sono state esaminate ' + n(s.examined) + ' righe fino al riempimento di entrambe le quote. ' +
      'Le [esclusioni](esclusioni.jsonl.gz) riportano il primo motivo applicabile. ' +
      Object.entries(s.excluded).map(([k, v]) => n(v) + ' per ' + (excluded[k] ?? k)).join(', ') + '.', '',
    'I temi richiesti sono ' + code('middlegame') + ' e almeno uno fra ' + code('advantage') + ' e ' + code('crushing') +
      '. Sono esclusi i problemi con il tema ' + code('mate') + '. Si richiedono 4 semimosse originali per le brevi o ' +
      'almeno 6 per le lunghe. chess.js ' + s.version + ' ha verificato l’intera sequenza di ogni problema. ' +
      'La radice dopo la prima mossa ha almeno dieci pezzi e due mosse legali. ' +
      'Tutte le ' + n(s.legalMoves) + ' mosse sulle nuove FEN coincidono con ' +
      '[quelle del generatore C++](generatore.jsonl.gz). Al motore di ricerca arriva solo la FEN.', '',
    '| Gruppo | FEN | Bianco | Nero | Con apertura | Senza apertura | Famiglie note |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...groups.map(([name, p]) => join([name, n(p.n), n(p.turn.w), n(p.turn.b), n(p.known), n(p.missing), Object.keys(p.families).length])), '',
    'Le 960 radici provengono da 960 partite distinte. Nessuna sovrapposizione interna o con lo storico per ID, ' +
      'partita, FEN, primi quattro campi normalizzati o simmetrie ammesse. Si ignorano i contatori e si conserva ' +
      'l’en passant solo se legale. Si ammette la riflessione delle traverse con scambio di colori e tratto. ' +
      'Senza diritti di arrocco è ammessa anche la riflessione delle colonne. In assenza anche di pedoni ed ' +
      'en passant valgono le otto simmetrie ' +
      'della scacchiera con o senza scambio di colori e tratto.', '',
    'Il primo valore di OpeningTags approssima la famiglia. ' + s.sharedFamilies.length +
      ' famiglie note compaiono anche nello storico. Le aperture non sono un filtro. ' +
      'Il [registro di campionamento](campione.json) contiene conteggi per famiglia e controlli di sovrapposizione.', '',
    'Manifesto congelato il ' + code(manifest.frozen) + ', prima delle misure. SHA-256 ' +
      '[verificato](manifest.sha256) ' + code(manifestHash) + '. Nessuna FEN sostituita o esclusa dopo la scelta.'
  ].join('\n')
}

function coverage(run, c) {
  const { manifest, status } = run
  const { build, environment: env, protocol } = manifest
  return [
    '## Configurazione e controlli', '',
    'Il confronto Git con [' + build.approved.slice(0, 7) + '](https://github.com/mosca200/chess-engine/commit/' +
      build.approved + ') conferma sorgenti e configurazione invariati. Sono stati ricontrollati i ' +
      build.verifiedFiles + ' hash della [suite Release](../' + build.suite + '/verifica.json) già superata ' +
      'in tutti e cinque i gruppi. Riutilizzata la stessa build ' + build.flags + '. ' +
      'SHA-256 del resoconto della suite ' + code(build.suiteHash) + ', del motore ' + code(build.binary) + '.', '',
    env.cpu + ', ' + env.os + ' ' + env.version + ' ' + env.arch + ', Node.js ' + env.node +
      '. Un eseguibile, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni ' + code('go') +
      '. Sei [riscaldamenti](riscaldamento.jsonl.gz) su due FEN esterne. Tre repliche appaiate di ' +
      code(protocol.command) + ' con [rotazione](calendario.jsonl.gz) di T03-02 e seme ' + code(protocol.seed) +
      '. Ogni metodo occupa una volta ciascun posto in ogni FEN.', '',
    'Il tempo esterno monotono va dall’invio di ' + code('go') + ' alla ricezione di ' + code('bestmove') +
      ' e comprende le pipe UCI, la selezione e l’eventuale conferma. Preparazione della posizione, ' +
      'validazione e scritture su disco sono fuori intervallo. La [raccolta](raccolta.json) è iniziata il ' +
      code(status.start) + '. La fase cronometrata ha richiesto ' + elapsed(status.startTiming, status.endTiming) +
      ' s, incluse le verifiche fra ricerche. Il ciclo completo con tracce è durato ' +
      elapsed(status.start, status.end) + ' s.', '',
    'Le [misure grezze](misure.jsonl.gz) comprendono ' + n(c.completed) + ' ricerche complete e ' + n(c.levels) +
      ' livelli. Le visite e i contatori si ripetono nelle tre repliche. Nelle ' + n(c.pairedLevels) +
      ' terne per livello la mossa coincide e il punteggio PVS rientra in entrambi gli intervalli. In tutti gli ' +
      n(c.identicalPrefixLevels) + ' confronti fino a d3 coincidono anche nodi e limiti dei metodi a soglia. ' +
      'Le [tracce](tracce.jsonl.gz) di ' + n(c.traces) + ' ricerche successive, raccolte in un processo ' +
      'separato, riproducono i conteggi e le decisioni. I loro tempi sono esclusi. ' +
      '[Nessuna anomalia](anomalie.json) e nessuna ricerca incompleta.'
  ].join('\n')
}

function timing(results) {
  return [
    '## Incertezza sul tempo esterno totale', '',
    'Per ogni FEN si sommano in nanosecondi le tre repliche di ciascun metodo. I 10.000 campioni appaiati ' +
      'estraggono FEN intere con rimpiazzo, mantenendo insieme tutti e sei i tempi della coppia. ' +
      'Stesso ordine, generatore, seme e ranghi delle visite. Si ricalcola 100 × (ΣA − ΣB) / ΣB a ogni estrazione. ' +
      'Questo intervallo descrive la variabilità fra FEN nelle condizioni osservate.', '',
    '| Gruppo | A − B | FEN | Tempo A (ms) | Tempo B (ms) | Variazione | IC 95% |',
    '|---|---|---:|---:|---:|---:|---:|',
    ...results.flatMap(g => g.time.map(t => join([label[g.group], t.left + ' − ' + t.right, t.n,
      n(t.leftNs / 1e6, 3), n(t.rightNs / 1e6, 3), pct(t.percent), range(t)])))
  ].join('\n')
}

function margin(results) {
  const m = results[0].minimum
  const gap = m.residual > 0
    ? 'Anche con scelta perfetta restano **' + n(m.residual) + ' visite in più di PVS** (' + pct(m.costs.PVS.percent) + ').'
    : m.residual === 0 ? 'Con scelta perfetta si raggiunge PVS.' :
      'Con scelta perfetta si scende di ' + n(-m.residual) + ' visite sotto PVS.'
  return [
    '## Margine teorico della scelta binaria', '',
    'Si somma per FEN il minimo tra le visite d4 di Soglia e SogliaConferma. La scelta avviene a posteriori ' +
      'solo per questa diagnosi. Presuppone una previsione gratuita e sempre corretta. Nessuna informazione ' +
      'sugli esiti entra nel motore. I delta confrontano il minimo con ciascun metodo fisso.', '',
    '| Gruppo | Σ min | Δ da Soglia | Δ da SogliaConferma | Δ da PVS | Soglia − PVS |',
    '|---|---:|---:|---:|---:|---:|',
    ...results.map(({ group, minimum: x }) => join([label[group], n(x.best),
      ...['Soglia', 'SogliaConferma', 'PVS'].map(method => signed(x.costs[method].delta) +
        ' (' + pct(x.costs[method].percent) + ')'), signed(x.gap)])), '',
    'Il massimo risparmio rispetto a Soglia è **' + n(-m.costs.Soglia.delta) + '** visite, contro ' +
      n(m.gap) + ' di distacco iniziale da PVS. ' + gap +
      ' Questo limite riguarda soltanto la scelta fra i due metodi osservati sul quarto livello.'
  ].join('\n')
}

function byLength(costs) {
  return [
    '## Costo per lunghezza', '',
    'Saldo positivo per il risparmio C − Q − V. Le righe senza intervento riportano le parità sull’intero quarto livello.', '',
    '| Gruppo | Esito | FEN | C | Q | V | Risparmio | Meno / uguali / più visite |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
    ...Object.entries(costs).flatMap(([g, d]) => [
      ...[['Riuscita', d.success], ['Fallita', d.failure]].map(([outcome, b]) =>
        join([label[g], outcome, b.count, n(b.C), n(b.Q), n(b.V), signed(b.saved), [b.fewer, b.equal, b.more].join(' / ')])),
      join([label[g], 'Assente', d.noIntervention, '—', '—', '—', 0, '0 / ' + d.noIntervention + ' / 0'])
    ])
  ].join('\n')
}

export function render(run, results, stats, details) {
  const { manifest } = run
  const intro = [
    '# T03-03 · Replica della conferma su 960 nuove posizioni', '',
    code(manifest.id) + ' · [Incarico](https://github.com/mosca200/chess-engine/blob/' +
      manifest.build.directive + '/ORCHESTRATORE.md) · [Manifesto](manifest.json) · [Dati appaiati](coppie.csv) · ' +
      '[Tempi per replica](posizioni.csv) · [Risultati numerici](risultati.json) · ' +
      '[Comandi](../../README.md#t03-03--replica-su-960-posizioni)'
  ].join('\n')
  const limits = [
    '## Limiti', '',
    'Un unico campione tattico di mediogioco da un prefisso Lichess a profondità 4. I risultati storici ' +
      'sono separati e nessuna FEN storica contribuisce alle stime. Il ricampionamento tratta le FEN come ' +
      'indipendenti. La diversità delle partite non esclude correlazioni fra aperture o motivi tattici. ' +
      'I tempi risentono del carico della macchina e l’intervallo non misura la variazione fra sessioni o hardware. ' +
      'Nessuna conclusione sulla forza di gioco o su altre profondità.'
  ].join('\n')
  return [intro, decision(results), sample(run), coverage(run, results.coverage), stats,
    timing(results.results), margin(results.results), details, byLength(results.byLength), limits]
    .map(s => s.trim()).join('\n\n') + '\n'
}
