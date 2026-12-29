import assert from 'node:assert/strict'

// Cataloghi Ricerca 0.1. I nomi nel piano identificano queste righe esatte,
// inclusi ordine, valori iniziali e alternative di ciascuna opzione.
const base = [
  'id name Ricerca 0.1',
  'id author Progetto Ricerca',
  'option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma',
  'option name TraceQuestions type check default false',
  'option name ReuseDefense type check default false'
]
const profile = 'option name ProfileSearch type combo default Off var Off var Summary var Detail'
const lines = { legacy: [...base, 'uciok'], modern: [...base, profile, 'uciok'] }

// Identità dei binari nei manifesti R01 (parita, finale) e R01-REV1.
const known = new Map([
  ['decf26760a5f1fbe4844e1da386c5e5bd69756d8b697a9f6eb4aa7f8d241817e', 'legacy'],
  ['56e5426158c590ac78f6a1d931a63641457ace6c2dba2e3f2648cb30a9c64324', 'legacy'],
  ['d75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d', 'modern'],
  ['583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3', 'modern']
])

function compatible({ old, new: candidate }, profiling) {
  if (old === 'modern' || profiling)
    assert.equal(candidate, 'modern', 'Catalogo UCI moderno richiesto per new')
}

export function validateCatalogs(plan, executables) {
  const { catalogs } = plan
  assert.deepEqual(Object.keys(catalogs ?? {}).sort(), ['new', 'old'], 'Cataloghi UCI per eseguibile')
  for (const [role, name] of Object.entries(catalogs)) {
    assert(typeof name === 'string' && Object.hasOwn(lines, name), 'Catalogo UCI sconosciuto per ' + role)
    const saved = known.get(executables?.[role].sha256)
    if (saved) assert.equal(name, saved, 'Catalogo UCI incompatibile con il binario ' + role)
  }
  compatible(catalogs, Object.values(plan.phases).some(phases => phases.includes('profile')))
}

// Solo in rilettura v1/v2, per un binario non censito, il primo annuncio
// disponibile vincola quel ruolo in tutte le sessioni successive.
export function historicalCatalogs(executables, greetings) {
  function resolve(role) {
    const saved = known.get(executables[role].sha256)
    if (saved) return saved
    const first = Object.values(greetings).find(session => session[role])
    return first?.[role].includes(profile) ? 'modern' : 'legacy'
  }
  const expected = { old: resolve('old'), new: resolve('new') }
  compatible(expected, greetings.profile)
  return expected
}

export function checkGreeting(group, hello, expected) {
  const roles = group === 'profile' ? ['new'] : ['old', 'new']
  assert.deepEqual(Object.keys(hello), roles, 'Ruoli UCI in ' + group)
  for (const role of roles) {
    const catalog = expected[role]
    assert(Object.hasOwn(lines, catalog), 'Catalogo UCI mancante per ' + role)
    assert.deepEqual(hello[role], lines[catalog], 'Annuncio UCI ' + group + '/' + role + ' atteso ' + catalog)
  }
}
