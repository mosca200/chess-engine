import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { hash } from '../build-tools/provenienza.mjs'
import { dir, path, save, text } from './base.mjs'

const mode = process.argv[2]
assert(process.argv.length === 3 && ['salva', 'verifica'].includes(mode))
const names = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile()).map(e => (e.parentPath.slice(dir.length) + '/' + e.name).slice(1).replaceAll('\\', '/'))
  .filter(f => f !== 'SHA256SUMS').sort()
const sums = names.map(name => hash(path(name)) + '  ' + name + '\n').join('')
if (mode === 'salva') save('SHA256SUMS', sums)
assert.equal(text(path('SHA256SUMS')), sums)
console.log('SHA-256 verificati', names.length, hash(path('SHA256SUMS')))
