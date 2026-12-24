// Da un clone con la storia di d5894d7. Richiede solo Git e Node.js 24.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyArchive, extract, reference, repo, temporary, tree } from './origine.mjs'

const reports = [
  ['misure', '20261223T214130553Z-T02-01C', 4],
  ['ordine', '20261223T222011512Z-T03-01-d4', 3],
  ['ordine', '20261223T224025893Z-T03-02-d4', 6],
  ['replica', '20261223T230937570Z-T03-03-d4', 6],
  ['difese', '20261223T233846980Z-T03-04-d4', 6]
]

await temporary(async temp => {
  const historical = tree(['ricerca/runs', 'ricerca/replica/dati', 'laboratorio'])
  const scripts = tree(['ricerca/misure', 'ricerca/ordine', 'ricerca/replica', 'ricerca/difese',
    'ricerca/CMakeLists.txt', 'ricerca/compila.ps1', 'ricerca/toolchain.ps1', 'ricerca/verifica.ps1'])
    .filter(f => !f.path.startsWith('ricerca/replica/dati/'))
  extract(temp, scripts)
  let bytes = 0
  for (const f of historical) bytes += await copyArchive(repo, temp, f)
  console.log('Git', reference, '·', scripts.length, 'strumenti originali')
  console.log('Copia di lavoro ·', historical.length, 'file storici verificati,', bytes, 'byte identici ai blob Git')
  for (const [family, id, count] of reports) {
    // --verifica ricalcola e confronta tutti i prodotti. Il processo Node
    // può leggere solo l'area temporanea, con scritture e subprocessi disabilitati.
    const stdout = execFileSync(process.execPath, ['--permission', '--allow-fs-read=' + temp,
      'ricerca/' + family + '/riepilogo.mjs', id, '--verifica'],
      { cwd: temp, windowsHide: true, encoding: 'utf8', timeout: 180000 })
    assert(stdout.startsWith(id + ' verificat'), 'Esito inatteso del riepilogo ' + id)
    console.log(id, '·', count, 'prodotti ricalcolati e verificati byte per byte')
  }
})
