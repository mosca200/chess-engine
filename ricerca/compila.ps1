$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\toolchain.ps1"
$bin = Join-Path $tools 'llvm-mingw-20261215-ucrt-x86_64\bin'
$cmake = Join-Path $tools 'cmake-4.5.2-windows-x86_64\bin\cmake.exe'
$build = Join-Path $PSScriptRoot 'build'
$previous = $env:PATH
try {
    $env:PATH = "$bin;$tools;$previous"
    & "$bin\clang++.exe" --version
    if ($LASTEXITCODE) { throw 'Clang non disponibile' }
    & "$bin\ld.lld.exe" --version
    if ($LASTEXITCODE) { throw 'LLD non disponibile' }
    & $cmake --version
    if ($LASTEXITCODE) { throw 'CMake non disponibile' }
    & "$tools\ninja.exe" --version
    if ($LASTEXITCODE) { throw 'Ninja non disponibile' }
    & $cmake -S $PSScriptRoot -B $build -G Ninja '-DCMAKE_BUILD_TYPE=Release' "-DCMAKE_CXX_COMPILER=$bin\clang++.exe" "-DCMAKE_MAKE_PROGRAM=$tools\ninja.exe"
    if ($LASTEXITCODE) { throw 'Configurazione fallita' }
    & $cmake --build $build --parallel 1
    if ($LASTEXITCODE) { throw 'Compilazione fallita' }
    & "$bin\llvm-objdump.exe" -p "$build\motore.exe" | Select-String 'file format|DLL Name:'
    if ($LASTEXITCODE) { throw 'Ispezione eseguibile fallita' }
    Get-FileHash -LiteralPath "$build\motore.exe" | Format-List
} finally {
    $env:PATH = $previous
}
