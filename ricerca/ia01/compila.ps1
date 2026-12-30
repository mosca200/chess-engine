param([string]$Strumenti = (Join-Path $PSScriptRoot '..\.tools'))
$ErrorActionPreference = 'Stop'
$bin = (Resolve-Path (Join-Path $Strumenti 'llvm-mingw-20261215-ucrt-x86_64\bin')).Path
$env:PATH = $bin + ';' + $env:PATH
$env:SOURCE_DATE_EPOCH = '0'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    New-Item -ItemType Directory -Force -Path build | Out-Null
    $compiler = Join-Path $bin 'clang++.exe'
    $version = & $compiler --version
    if ($LASTEXITCODE) { throw 'Compilatore' }
    $version[0]
    $board = @('src/board.cpp','src/position/legal.cpp','src/position/notation.cpp','src/position/result.cpp')
    foreach ($tool in @('verifica','giudice')) {
        & $compiler -O3 -DNDEBUG -std=c++20 -Wall -Wextra -Wpedantic -static -Isrc "ia01/$tool.cpp" @board -o "build/ia01-$tool.exe"
        if ($LASTEXITCODE) { throw "Compilazione $tool fallita" }
        & ".\build\ia01-$tool.exe" --test
        if ($LASTEXITCODE) { throw "Test $tool fallito" }
    }
} finally {
    Pop-Location
}