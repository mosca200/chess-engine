import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { acquire } from '../../selezione/gioca.mjs'
import * as settings from './base.mjs'
import { openings } from './aperture.mjs'

assert(process.argv.length === 3 && process.argv[2] === 'acquisisci')
const git = (...args) => execFileSync('git', args, { cwd: settings.dir, encoding: 'utf8' }).trim()
assert.equal(git('branch', '--show-current'), 'esperimenti/p04-04')
assert.equal(git('rev-parse', 'HEAD^'), settings.plan.merge)
assert.equal(git('rev-parse', 'HEAD:ORCHESTRATORE.md'), git('rev-parse', settings.plan.mandate + ':ORCHESTRATORE.md'))
assert.equal(git('status', '--porcelain'), '')
settings.checkEnvironment()
await acquire(settings, openings)
