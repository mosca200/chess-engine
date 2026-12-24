param([string]$Strumenti)
$ErrorActionPreference = 'Stop'
if ($Strumenti) {
    $tools = (Resolve-Path -LiteralPath $Strumenti).Path
} else {
    . "$PSScriptRoot\toolchain.ps1"
}
& node.exe "$PSScriptRoot\build-tools\compila.mjs" $tools
exit $LASTEXITCODE
