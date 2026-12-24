param([string]$Id, [string]$Strumenti)
$ErrorActionPreference = 'Stop'
$options = @()
if ($Id) { $options += @('--id', $Id) }
if ($Strumenti) { $options += @('--tools', (Resolve-Path -LiteralPath $Strumenti).Path) }
& node.exe "$PSScriptRoot\tests\verifica.mjs" @options
exit $LASTEXITCODE
