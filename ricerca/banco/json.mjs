import assert from 'node:assert/strict'

// In un JSON valido ogni ':' fuori da una stringa introduce un membro.
// JSON.parse conserva solo l'ultimo valore di chiavi uguali, anche se
// scritte con escape diversi. Ogni duplicato riduce il numero di membri.
function fields(text) {
  let count = 0, quoted = false
  for (let i = 0; i < text.length; ++i) {
    if (text[i] === '\\') ++i
    else if (text[i] === '"') quoted = !quoted
    else if (!quoted && text[i] === ':') ++count
  }
  return count
}

export function parseUnique(text, source) {
  const data = JSON.parse(text)
  assert.equal(fields(text), fields(JSON.stringify(data)), 'Chiavi duplicate in ' + source)
  return data
}
