// Solo su copia temporanea dei sorgenti d5894d7. Il tempo virtuale avanza
// alla visita finale di d1. La politica di arresto resta quella originale.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { temporary, tree, extract, tools } from './origine.mjs'

await temporary(async temp => {
  extract(temp, tree(['ricerca/src']))
  const src = join(temp, 'ricerca/src')
  const searchFile = join(src, 'search.cpp')
  const code = readFileSync(searchFile, 'utf8')
  writeFileSync(searchFile, code
    .replace('using detail::Candidate;', 'Clock::time_point tick(std::uint64_t);\nusing detail::Candidate;')
    .replace('Clock::now() >= limits.deadline', 'tick(info.nodes) >= limits.deadline')
    .replace('Clock::now() - limits.start', 'tick(info.nodes) - limits.start'))
  writeFileSync(join(src, 'clock.cpp'), `#include "search.hpp"
#include <iostream>
using namespace chess;
using namespace std::chrono_literals;
std::uint64_t last;
namespace chess {
Clock::time_point tick(std::uint64_t visited) {
    return Clock::time_point{} + (visited >= last ? 1ms : 0ms);
}
}
int main() {
    const Board b("4q3/8/8/4k3/8/8/8/R6K w - - 0 1");
    const std::atomic_bool stop{false};
    Search engine;
    for (auto mode : {SearchMode::AlphaBeta, SearchMode::PVS, SearchMode::Soglia}) {
        Limits l{.depth = 1, .mode = mode, .start = Clock::time_point{}};
        const auto full = engine.run(b, l, stop);
        last = l.nodes = full.nodes;
        const auto exact = engine.run(b, l, stop);
        l.nodes = UINT64_MAX;
        l.deadline = l.start + 1ms;
        const auto timed = engine.run(b, l, stop);
        std::cout << (mode == SearchMode::PVS ? "PVS" : mode == SearchMode::Soglia ? "Soglia" : "AlphaBeta")
                  << " esatto=" << last << " d" << exact.depth << " " << exact.best.uci()
                  << " scadenza=" << timed.ms << "ms alla visita " << timed.nodes << " d" << timed.depth
                  << " " << timed.best.uci() << " interrotte=" << timed.interruptedQuestions << std::endl;
        if (exact.depth != 1 || timed.ms < 1 || timed.nodes != last ||
            timed.depth != (mode == SearchMode::Soglia ? 0 : 1)) return 1;
    }
}
`)
  const bin = join(tools, 'llvm-mingw-20261215-ucrt-x86_64/bin')
  const options = { cwd: src, windowsHide: true, env: { ...process.env, PATH: bin + ';' + process.env.PATH } }
  execFileSync(join(bin, 'clang++.exe'), ['-std=c++20', '-O3', '-DNDEBUG', '-static',
    'board.cpp', 'search.cpp', 'clock.cpp', '-o', 'clock.exe'], options)
  process.stdout.write(execFileSync(join(src, 'clock.exe'), [], { ...options, timeout: 10000 }))
})
