const fmt = (n, decimals = 3) => n.toFixed(decimals).replace('.', ',')
const line = data => '| ' + data.join(' | ') + ' |'
const names = {
  anderssensopening: "Anderssen's Opening", canardopening: 'Canard Opening',
  carrdefense: 'Carr Defense', dorydefense: 'Döry Defense', gunderamdefense: 'Gunderam Defense',
  laskersimulspecial: 'Lasker Simul Special', lemmingdefense: 'Lemming Defense',
  palefaceattack: 'Paleface Attack', saragossaopening: 'Saragossa Opening',
  valenciaopening: 'Valencia Opening', wadedefense: 'Wade Defense', waredefense: 'Ware Defense',
  australiandefense: 'Australian Defense', barnesdefense: 'Barnes Defense', basqueopening: 'Basque Opening',
  clemenzopening: 'Clemenz Opening', durasgambit: 'Duras Gambit', eastindiandefense: 'East Indian Defense',
  goldsmithdefense: 'Goldsmith Defense', montevideodefense: 'Montevideo Defense', zukertortdefense: 'Zukertort Defense'
}
const counts = s => [s.wins, s.draws, s.losses].join(' / ')

export function overview(r, plan, title) {
  const { audit: a, bootstrap: b } = r
  const lines = [
    '# ' + plan.id + ' · Risultati del candidato', '',
    title + ' **' + r.verdict + '**. Serie completa di 288 coppie. Il candidato ha raccolto **' +
      fmt(r.points, 1) + ' punti su 576** (' + fmt(r.percent) + '%). Intervallo al 95% da **' +
      fmt(r.ci[0]) + '%** a **' + fmt(r.ci[1]) + '%** con ricampionamento per famiglia.',
    '', '![Punteggio per famiglia e intervallo complessivo](famiglie.svg)', '',
    '## Punteggi', '',
    '| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |',
    '|---|---:|---:|---:|---:|---:|---:|'
  ]
  for (const [label, t] of [['Bianco', r.white], ['Nero', r.black], ['Totale', r]])
    lines.push(line([label, t.n, t.wins, t.draws, t.losses, fmt(t.points, 1), fmt(t.percent)]))
  lines.push('', 'Ogni riga comprende ' + plan.blocks + ' coppie. Le terne riportano vittorie, patte e sconfitte del candidato.',
    '', '| Famiglia | V / P / S | Punti su ' + 2 * plan.blocks + ' | % | Bianco V / P / S | Punti su ' + plan.blocks + ' | Nero V / P / S | Punti su ' + plan.blocks + ' |',
    '|---|---:|---:|---:|---:|---:|---:|---:|')
  for (const f of r.families)
    lines.push(line([names[f.family], counts(f), fmt(f.points, 1), fmt(f.percent),
      counts(f.white), fmt(f.white.points, 1), counts(f.black), fmt(f.black.points, 1)]))
  lines.push('', '| Punti per coppia | 0 | ½ | 1 | 1½ | 2 |', '|---|---:|---:|---:|---:|---:|',
    line(['Coppie', ...r.distribution]), '', '[Tutte le coppie](coppie.csv) · [Dati e dettagli delle partite](risultati.json)',
    '', '## Unico criterio di ' + title.toLowerCase(), '',
    'Bootstrap con ' + b.generator + ', seme ' + b.seed + '. Per ciascuno dei 10.000 campioni si estraggono con reinserimento ' +
    b.draws + ' famiglie intere nell’ordine di chiavi indicato nel [piano](piano.json). Entrambi i colori e tutte le ripetizioni sono inclusi.',
    '', 'I ranghi 250 e 9.750 dal più piccolo valgono ' + b.boundsHalfPoints.join(' e ') +
    ' mezzi punti su 1.152. Il verdetto usa gli estremi prima di arrotondare. Un intervallo degenere o che comprende il 50% è inconcludente.',
    '', '[Campioni in ordine di generazione](bootstrap.csv) · [Procedura](comandi.md)',
    '', '## Verifica tecnica', '',
    'Durata esterna ' + fmt(a.wallMs / 1000) + ' secondi. ' + a.plies + ' semimosse totali, di cui ' +
    a.bookPlies + ' nel libro e ' + a.moves + ' ricercate in PVS. Residuo minimo ' + a.minMs +
    ' ms. I ' + a.summaries + ' riepiloghi concordano con il ricalcolo. Nessuna anomalia tecnica riscontrata.',
    '', '| Motivo verificato | Partite |', '|---|---:|')
  for (const [reason, n] of Object.entries(a.reasons)) lines.push(line([reason, n]))
  return lines.join('\n') + '\n'
}

// La scala è comune a tutte le famiglie. L'intervallo riguarda il solo totale.
export function chart(r, plan, title) {
  const x = pct => +(270 + 6 * pct).toFixed(2)
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1020" height="712" viewBox="0 0 1020 712" role="img">',
    '<title>Punti del candidato nelle ' + r.families.length + ' famiglie e intervallo di ' + title.toLowerCase() + '</title>',
    '<rect width="1020" height="712" fill="#ffffff"/>',
    '<g font-family="Segoe UI, sans-serif" fill="#14324a" font-size="17">'
  ]
  function label(left, y, text, anchor = 'start', more = '') {
    svg.push('<text x="' + left + '" y="' + y + '" text-anchor="' + anchor + '" ' + more + '>' + text + '</text>')
  }
  label(32, 39, 'Quota dei punti del candidato', 'start', 'font-size="25" font-weight="bold"')
  label(984, 39, plan.blocks + ' coppie per famiglia', 'end')
  for (const value of [0, 25, 50, 75, 100]) {
    const color = value === 50 ? '#566d7e' : '#dfe6ea'
    label(x(value), 84, value + '%', 'middle')
    svg.push('<path d="M' + x(value) + ' 96V635" stroke="' + color + '" stroke-width="1.5"/>')
  }
  for (const [i, f] of r.families.entries()) {
    const y = 116 + 429 * i / (r.families.length - 1), dot = x(f.percent)
    label(32, y + 6, names[f.family])
    label(984, y + 6, fmt(f.percent, 2) + '%', 'end')
    svg.push('<path d="M570 ' + y + 'H' + dot + '" stroke="#8bb4d3" stroke-width="5"/>',
      '<circle cx="' + dot + '" cy="' + y + '" r="6" fill="#185983"/>')
  }
  const [lo, hi] = r.ci.map(x)
  svg.push('<path d="M32 575H984" stroke="#c2cfd7"/>',
    '<path d="M' + lo + ' 599v24m0 -12H' + hi + 'm0 -12v24" stroke="#126856" stroke-width="4"/>',
    '<circle cx="' + x(r.percent) + '" cy="611" r="7" fill="#126856" stroke="#fff" stroke-width="2"/>')
  label(32, 617, 'Totale · 576 partite', 'start', 'font-weight="bold"')
  label(984, 617, fmt(r.percent, 2) + '%', 'end', 'font-weight="bold"')
  label(32, 678, 'Intervallo al 95% sul totale, da ' + fmt(r.ci[0], 2) + '% a ' + fmt(r.ci[1], 2) + '%')
  label(984, 678, title + ' ' + r.verdict, 'end', 'font-weight="bold"')
  return [...svg, '</g>', '</svg>'].join('\n') + '\n'
}
