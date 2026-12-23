$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot '.tools'
New-Item -ItemType Directory -Force -Path $tools | Out-Null

function Install-LocalArchive([string]$url, [string]$sha256, [string]$check) {
    if (Test-Path -LiteralPath (Join-Path $tools $check)) { return }
    $archive = Join-Path $tools ([System.IO.Path]::GetFileName($url))
    if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive).Hash -ne $sha256) {
        & curl.exe -fLSs --retry 2 -o $archive $url
        if ($LASTEXITCODE -ne 0) { throw "Download fallito $url" }
    }
    if ((Get-FileHash -LiteralPath $archive).Hash -ne $sha256) { throw "SHA-256 errato $archive" }
    Write-Host "Estrazione verificata $archive"
    & tar.exe -xf $archive -C $tools
    if ($LASTEXITCODE -ne 0) { throw "Estrazione fallita $archive" }
}

Install-LocalArchive 'https://github.com/mstorsjo/llvm-mingw/releases/download/20261215/llvm-mingw-20261215-ucrt-x86_64.zip' '3a8a99a53ba23f48e8f9c41214e3170a97aeb1b0b7d9dd2eb4e2c514669a2797' 'llvm-mingw-20261215-ucrt-x86_64\bin\clang++.exe'
Install-LocalArchive 'https://github.com/Kitware/CMake/releases/download/v4.5.2/cmake-4.5.2-windows-x86_64.zip' '146cb18047db605762c0ac1297fc52236d6d03ac0b866a40bbd680534d96d01d' 'cmake-4.5.2-windows-x86_64\bin\cmake.exe'
Install-LocalArchive 'https://github.com/ninja-build/ninja/releases/download/v1.13.2/ninja-win.zip' '07fc8261b42b20e71d1720b39068c2e14ffcee6396b76fb7a795fb460b78dc65' 'ninja.exe'
