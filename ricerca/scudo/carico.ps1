# Il processo osservatore resta aperto. Nessun nome, percorso o PID di terzi
# viene scritto su disco. Gli indici di processo esterni servono solo in RAM.
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
while ([Console]::ReadLine() -eq 'sample') {
  $ours = @()
  $other = @()
  $unknown = 0
  foreach ($p in [Diagnostics.Process]::GetProcesses()) {
    try {
      if ($p.Id -le 4 -or $p.Id -eq $PID) { continue }
      $name = $p.ProcessName.ToLowerInvariant()
      $cpu = $null
      try { $cpu = $p.TotalProcessorTime.TotalSeconds } catch { $unknown++ }
      if ($name -in @('fastchess','candidato','riferimento')) {
        $instance = 0
        foreach ($i in 1..4) {
          if ($p.Path -eq (Join-Path $root ("istanza-$i\" + $name + '.exe'))) { $instance = $i }
        }
        if ($instance) {
          $ours += @{ instance=$instance; role=$name; pid=$p.Id; priority=$p.PriorityClass.ToString() }
          continue
        }
      }
      $kind = if ($name -match 'motore|stockfish|candidato|riferimento|fastchess|andrea|lc0|berserk|ethereal|cutechess-cli') {
        'engine'
      } elseif ($name -match 'chess|scid|arena|fritz') { 'gui' } else { 'other' }
      if ($null -ne $cpu -or $kind -ne 'other') {
        $other += ,@($p.Id, $cpu, $kind)
      }
    } catch { $unknown++ } finally { $p.Dispose() }
  }
  $row = @{ ours=$ours; other=$other; unknown=$unknown }
  [Console]::WriteLine((ConvertTo-Json -InputObject $row -Depth 4 -Compress))
}
