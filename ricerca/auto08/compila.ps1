param([string] $Strumenti = (Join-Path $PSScriptRoot '..\.tools'))
$ErrorActionPreference = 'Stop'
$compilatore = Join-Path $Strumenti 'llvm-mingw-20261215-ucrt-x86_64\bin\clang++.exe'
$build = Join-Path $PSScriptRoot '..\build'
New-Item -ItemType Directory -Force -Path $build | Out-Null
$binario = Join-Path $build 'interprete.exe'
$prima = $env:SOURCE_DATE_EPOCH
try {
    $env:SOURCE_DATE_EPOCH = '0'
    & $compilatore -std=c++20 -O3 -Wall -Wextra -Werror -static -s '-Wl,--no-insert-timestamp' (Join-Path $PSScriptRoot 'interprete.cpp') -o $binario
    if ($LASTEXITCODE -ne 0) { throw 'Compilazione interprete fallita' }
    (Get-FileHash -LiteralPath $binario -Algorithm SHA256).Hash.ToLowerInvariant()
} finally {
    $env:SOURCE_DATE_EPOCH = $prima
}
