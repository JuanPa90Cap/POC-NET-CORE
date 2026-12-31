<#
.SYNOPSIS
    Seeds the PocNet API with demo products owned by a demo user. Development only.

.DESCRIPTION
    Logs in as the demo user (registering it on first run) and creates products through
    POST /api/products, so every domain validation applies. Products always belong to the
    signed-in user, so log in to the web app with the demo credentials to see them.

    Idempotent: if the demo user already has products, nothing is created. To reload, delete
    them (bulk delete in the UI) and run the script again.

    The default password is a published development credential. Never use it outside local
    development.

.EXAMPLE
    ./scripts/seed-demo-data.ps1
    ./scripts/seed-demo-data.ps1 -BaseUrl http://localhost:3000 -Count 50
#>
[CmdletBinding()]
param(
    [string] $BaseUrl = 'http://localhost:8080',
    [string] $Email = 'demo@pocnet.local',
    [string] $Password = 'Demo-Passw0rd',
    [ValidateRange(1, 1000)]
    [int] $Count = 200
)

$ErrorActionPreference = 'Stop'
$api = "$($BaseUrl.TrimEnd('/'))/api"

function Get-StatusCode($ErrorRecord) {
    $response = $ErrorRecord.Exception.Response
    if ($null -eq $response) { return $null }
    return [int] $response.StatusCode
}

function Invoke-Api([string] $Method, [string] $Path, $Body, [string] $Token) {
    $params = @{ Method = $Method; Uri = "$api$Path"; ContentType = 'application/json' }
    if ($null -ne $Body) { $params.Body = ($Body | ConvertTo-Json -Compress) }
    if ($Token) { $params.Headers = @{ Authorization = "Bearer $Token" } }
    return Invoke-RestMethod @params
}

function Get-DemoToken {
    $credentials = @{ email = $Email; password = $Password }
    try {
        return (Invoke-Api POST '/auth/login' $credentials).accessToken
    } catch {
        if ((Get-StatusCode $_) -ne 401) { throw }
    }
    try {
        $token = (Invoke-Api POST '/auth/register' $credentials).accessToken
        Write-Host "Registered demo user $Email"
        return $token
    } catch {
        if ((Get-StatusCode $_) -eq 409) {
            throw "User $Email exists but the password was rejected (or the account is locked out). Pass -Password."
        }
        throw
    }
}

# Deterministic catalog: the same names, prices and stock on every run.
$categories = @(
    @{ Noun = 'Mouse';      Min = 15;  Max = 120 },
    @{ Noun = 'Keyboard';   Min = 30;  Max = 250 },
    @{ Noun = 'Monitor';    Min = 120; Max = 900 },
    @{ Noun = 'Headset';    Min = 25;  Max = 350 },
    @{ Noun = 'Webcam';     Min = 30;  Max = 220 },
    @{ Noun = 'Laptop Stand'; Min = 20; Max = 110 },
    @{ Noun = 'USB-C Hub';  Min = 18;  Max = 140 },
    @{ Noun = 'SSD';        Min = 45;  Max = 400 },
    @{ Noun = 'Desk Lamp';  Min = 15;  Max = 160 },
    @{ Noun = 'Microphone'; Min = 40;  Max = 450 }
)
$adjectives = @('Wireless', 'Ergonomic', 'Compact', 'Pro', 'Silent', 'Gaming', 'Ultra', 'Travel',
                'Mechanical', 'Studio', 'Slim', 'Premium', 'Budget', 'Smart', 'Classic', 'Mini',
                'Portable', 'Modular', 'Rugged', 'Eco')
$colors = @('black', 'white', 'graphite', 'silver', 'blue', 'red', 'green', 'sand')
$random = [System.Random]::new(42)
$culture = [System.Globalization.CultureInfo]::InvariantCulture

$token = Get-DemoToken
$existing = (Invoke-Api GET '/products?page=1&pageSize=1' $null $token).totalCount
if ($existing -gt 0) {
    Write-Host "$Email already has $existing products; nothing to seed. Delete them to reload."
    exit 0
}

$created = 0
for ($i = 0; $i -lt $Count; $i++) {
    $category = $categories[$i % $categories.Count]
    $adjective = $adjectives[[int][Math]::Floor($i / $categories.Count) % $adjectives.Count]
    $color = $colors[$random.Next($colors.Count)]
    $series = [int][Math]::Floor($i / ($categories.Count * $adjectives.Count)) + 1
    $name = "$adjective $($category.Noun)" + $(if ($series -gt 1) { " S$series" } else { '' })
    $price = [Math]::Round($category.Min + $random.NextDouble() * ($category.Max - $category.Min), 2)
    # About one in ten is out of stock and one in five is low, to exercise the stock labels.
    $roll = $random.Next(10)
    $stock = if ($roll -eq 0) { 0 } elseif ($roll -le 2) { $random.Next(1, 6) } else { $random.Next(6, 250) }
    $description = if ($random.Next(5) -eq 0) { $null } else { "$adjective $($category.Noun.ToLower($culture)) in $color. Demo product #$($i + 1)." }

    $product = @{ name = $name; description = $description; price = $price; stock = $stock }
    Invoke-Api POST '/products' $product $token | Out-Null
    $created++
    if ($created % 50 -eq 0) { Write-Host "Created $created/$Count" }
}

Write-Host "Seeded $created products for $Email (password: $Password)."
