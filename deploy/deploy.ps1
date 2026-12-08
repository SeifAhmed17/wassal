# Builds Wassal (API + app) and publishes it to MonsterASP with Web Deploy.
#   .\deploy\deploy.ps1             build and publish
#   .\deploy\deploy.ps1 -BuildOnly  build into %TEMP%\wassal-site and stop, to try it locally
# Publishing needs deploy\api-settings.json (copy api-settings.example.json and fill it in) and the
# site's .publishsettings file from the MonsterASP panel in deploy\. Both hold passwords: git
# ignores them, and they are never handed in or sent to anyone.
param([switch]$BuildOnly)
$ErrorActionPreference = 'Stop'

function Invoke-Step([scriptblock]$Command, [string]$Failure) {
    $ErrorActionPreference = 'Continue'
    $global:LASTEXITCODE = 0
    & $Command
    if (-not $? -or $LASTEXITCODE) { throw "$Failure (exit code $LASTEXITCODE)" }
}

$here = $PSScriptRoot
$repo = Split-Path $here
$out = Join-Path $env:TEMP 'wassal-site'
if (Test-Path $out) { Remove-Item $out -Recurse -Force }

# 1. The API
Invoke-Step { dotnet publish (Join-Path $repo 'backend') -c Release -o $out } 'dotnet publish failed'

# 2. The app, served from the API's wwwroot
Push-Location (Join-Path $repo 'frontend')
try {
    if (-not (Test-Path node_modules)) { Invoke-Step { npm ci } 'npm ci failed' }
    Invoke-Step { npm run build } 'npm run build failed'
} finally {
    Pop-Location
}
$wwwroot = Join-Path $out 'wwwroot'
New-Item -ItemType Directory -Force $wwwroot | Out-Null
Copy-Item (Join-Path $repo 'frontend\dist\*') $wwwroot -Recurse -Force

# 3. Stop here to try the site locally
if ($BuildOnly) { Write-Host "Built in $out"; return }

# 4. Check everything that can fail before any secret is written
$settingsPath = Join-Path $here 'api-settings.json'
if (-not (Test-Path $settingsPath)) {
    throw "Missing $settingsPath. Copy api-settings.example.json to api-settings.json and fill it in."
}
$profileFile = Get-ChildItem $here -Filter *.publishsettings | Select-Object -First 1
if (-not $profileFile) { throw "Put the site's .publishsettings file (MonsterASP panel) in $here." }
$publish = ([xml](Get-Content $profileFile.FullName -Raw)).publishData.publishProfile |
    Where-Object { $_.publishMethod -eq 'MSDeploy' } | Select-Object -First 1
if (-not $publish) { throw "$($profileFile.Name) has no MSDeploy publish profile." }
$msdeploy = 'C:\Program Files\IIS\Microsoft Web Deploy V3\msdeploy.exe'
if (-not (Test-Path $msdeploy)) { throw "Web Deploy is not installed: $msdeploy" }
$server = $publish.publishUrl
if ($server -notmatch ':\d+$') { $server = "${server}:8172" }
$site = $publish.msdeploySite

# 5. The server's secrets, written only into the publish folder and always removed afterwards
$settings = Get-Content $settingsPath -Raw | ConvertFrom-Json
foreach ($key in 'ConnectionString', 'FirstLeaderName', 'FirstLeaderEmail', 'FirstLeaderPassword') {
    if (-not $settings.$key) { throw "api-settings.json: $key is empty." }
}
if ($settings.JwtKey -and [Text.Encoding]::UTF8.GetByteCount($settings.JwtKey) -lt 32) {
    throw 'api-settings.json: JwtKey is shorter than 32 bytes. Use a longer one, or leave it empty to get a generated key.'
}
if (-not $settings.JwtKey) {
    $bytes = New-Object byte[] 48
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $settings.JwtKey = [Convert]::ToBase64String($bytes)
    $settings | ConvertTo-Json | Set-Content $settingsPath -Encoding utf8
    Write-Host 'Made a new JwtKey and saved it in api-settings.json.'
}
$production = @{
    ConnectionStrings        = @{ DefaultConnection = $settings.ConnectionString }
    Jwt                      = @{ Key = $settings.JwtKey }
    FirstLeader              = @{
        Name     = $settings.FirstLeaderName
        Email    = $settings.FirstLeaderEmail
        Password = $settings.FirstLeaderPassword
    }
    MigrateDatabaseOnStartup = $true
}
$productionFile = Join-Path $out 'appsettings.Production.json'

# 6. Web Deploy with the MonsterASP publish profile
try {
    $production | ConvertTo-Json -Depth 4 | Set-Content $productionFile -Encoding utf8
    Invoke-Step {
        & $msdeploy -verb:sync "-source:contentPath=$out" "-dest:contentPath=$site,computerName=https://$server/msdeploy.axd?site=$site,userName=$($publish.userName),password=$($publish.userPWD),authType=Basic" -allowUntrusted -enableRule:AppOffline
    } 'Web Deploy failed'
} finally {
    Remove-Item $productionFile -Force -ErrorAction SilentlyContinue
}
Write-Host "Deployed to $($publish.destinationAppUrl)"
