# Instala, abre, grava, atualiza e desinstala numa máquina limpa, conferindo que os dados nunca se perdem.
param([string]$Instalador)
$ErrorActionPreference = 'Stop'
$app = Join-Path $env:TEMP "Teste d'agua finanças"
$dado = Join-Path $app 'dados\lancamentos.json'
$url = 'http://127.0.0.1:4827'
function Conferir($nome, $ok) { if ($ok) { "ok      $nome" } else { throw "FALHOU  $nome" } }
function Instalar { $p = Start-Process $Instalador -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/DIR=`"$app`"" -Wait -PassThru; Conferir 'instalador terminou sem erro' ($p.ExitCode -eq 0) }
function Abrir {
  $env:SEM_JANELA = '1'
  Start-Process (Join-Path $app 'sistema\motor\node.exe') -ArgumentList 'servidor.js' -WorkingDirectory (Join-Path $app 'sistema') -WindowStyle Hidden
  for ($i = 0; $i -lt 40; $i++) { try { return (Invoke-RestMethod "$url/api/ping") } catch { Start-Sleep -Milliseconds 500 } }
  throw 'o programa não abriu'
}
Instalar
$atalho = Join-Path ([Environment]::GetFolderPath('Programs')) 'Saldo Verde.lnk'
Conferir 'atalho no menu Iniciar' (Test-Path $atalho)
$l = (New-Object -ComObject WScript.Shell).CreateShortcut($atalho)
Conferir 'atalho com ícone e alvo certos' (($l.IconLocation -like '*saldo-verde.ico*') -and (Test-Path $l.TargetPath))
Conferir 'motor de 32 bits, serve em todo Windows' ((& (Join-Path $app 'sistema\motor\node.exe') -p process.arch) -eq 'ia32')
Abrir | Out-Null
Conferir 'página abre' ((Invoke-WebRequest "$url/" -UseBasicParsing).StatusCode -eq 200)
foreach ($a in 'salario.js', 'fixas.js', 'perfil.js', 'holerite.js') { Conferir "tem $a" ((Invoke-WebRequest "$url/$a" -UseBasicParsing).StatusCode -eq 200) }
$corpo = '{"gravar":[{"id":"t1","data":"2026-12-01","tipo":"ganho","natureza":"Teste","instituicao":"","centavos":100}]}'
Invoke-RestMethod "$url/api/mudancas" -Method Post -ContentType 'application/json' -Body $corpo | Out-Null
Conferir 'gravou' (Test-Path $dado)
$antes = (Get-FileHash $dado).Hash
Instalar
Conferir 'reinstalar com o programa aberto mantém os dados' ((Get-FileHash $dado).Hash -eq $antes)
Abrir | Out-Null
$p = Start-Process (Join-Path $app 'unins000.exe') -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru
Start-Sleep -Seconds 3
Conferir 'desinstalou' (-not (Test-Path (Join-Path $app 'sistema\servidor.js')))
Conferir 'motor removido' (-not (Test-Path (Join-Path $app 'sistema\motor\node.exe')))
Conferir 'desinstalar mantém os dados' ((Get-FileHash $dado).Hash -eq $antes)
