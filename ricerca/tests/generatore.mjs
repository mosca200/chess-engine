// Oracolo indipendente per gli insiemi di mosse. Le soluzioni tattiche del
// laboratorio non vengono lette dal motore e non entrano nella metrica.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { verifySequence } from './sequenza/verifica.mjs';

const [, , program, run] = process.argv;
assert(program, 'Uso: node generatore.mjs regole.exe [cartella-run]');
const lab = new URL('../../laboratorio/', import.meta.url);
const requireLab = createRequire(new URL('tattica/package.json', lab));
const { Chess } = requireLab('chess.js');
const { version } = requireLab('chess.js/package.json');
assert.equal(version, '1.4.0');

const seed = 23122026;
let state = seed;
function choose(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(n * state / 2 ** 32);
}
const sample = new Map();
const counts = { w: 0, b: 0 };
const target = 512;
function add(fen, source) {
    const key = fen.split(' ').slice(0, 4).join(' ');
    const turn = fen.split(' ')[1];
    if (sample.has(key) || counts[turn] >= target) return false;
    sample.set(key, { fen, source });
    counts[turn]++;
    return true;
}

for (const fen of [
    'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
    'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
    '4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1',
    '4k3/8/8/8/4r3/8/8/R3K2R w KQ - 0 1',
    'k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 2',
    'k7/8/8/r4pPK/8/8/8/8 w - f6 0 2',
    'k7/8/8/3pP3/4K3/8/8/8 w - d6 0 2',
    '8/8/8/4k3/3Pp3/8/8/K7 b - d3 0 2',
    '1r5k/P7/8/8/8/8/8/7K w - - 0 1',
    '7k/8/8/8/8/8/p7/1R5K b - - 0 1',
    '7k/6Q1/5K2/8/8/8/8/8 b - - 150 76',
    '7k/5K2/6Q1/8/8/8/8/8 b - - 0 1',
]) assert(add(fen, 'mirata'));
const targeted = sample.size;

for (const group of ['breve', 'lunga']) {
    const path = new URL('risultati/sfida-' + group + '-4096.jsonl.gz', lab);
    const rows = gunzipSync(readFileSync(path)).toString().trim().split('\n');
    assert.equal(rows.length, 160);
    for (const row of rows) {
        const { fen, id } = JSON.parse(row);
        assert(add(fen, 'sfida-' + group + '/' + id), 'FEN ripetuto ' + id);
    }
}
const pilot = sample.size - targeted;

// Partite casuali create esclusivamente da chess.js. Limite per evitare
// blocchi in caso di regressione dello strumento di campionamento.
for (let game = 0; game < 64 && sample.size < 2 * target; ++game) {
    const board = new Chess();
    for (let ply = 0; ply < 96 && sample.size < 2 * target; ++ply) {
        add(board.fen(), 'casuale/' + game + '/' + ply);
        if (board.isGameOver()) break;
        const legal = board.moves();
        board.move(legal[choose(legal.length)]);
    }
}
assert.deepEqual(counts, { w: target, b: target });

const cases = [...sample.values()];
const child = spawnSync(program, ['--legal'], {
    input: cases.map(c => c.fen + '\n').join(''),
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    timeout: 30000,
});
if (child.error) throw child.error;
assert.equal(child.status, 0, child.stderr || 'regole --legal non completato');
const lines = child.stdout.split(/\r?\n/);
assert.equal(lines.pop(), '');
assert.equal(lines.length, cases.length);
let total = 0;
for (const [i, test] of cases.entries()) {
    const board = new Chess(test.fen);
    const expected = board.moves({ verbose: true }).map(m => m.lan).sort();
    const actual = lines[i] === '' ? [] : lines[i].split(' ').sort();
    assert.deepEqual(actual, expected, 'Differenza ' + test.source + ' ' + test.fen);
    test.moves = actual;
    total += actual.length;
}
if (run) writeFileSync(join(run, 'generatore.jsonl'), cases.map(c => JSON.stringify(c) + '\n').join(''));
console.log(`chess.js ${version} seed=${seed} posizioni=${cases.length} bianche=${counts.w} nere=${counts.b} ` +
            `mirate=${targeted} pilota=${pilot} casuali=${cases.length - targeted - pilot} mosse=${total} differenze=0`);

// Nello stesso gruppo della suite, senza cambiare il controllo degli insiemi.
verifySequence(program);
