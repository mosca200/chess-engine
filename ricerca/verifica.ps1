$ErrorActionPreference = 'Stop'
& node.exe "$PSScriptRoot\tests\verifica.mjs"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
exit 0
