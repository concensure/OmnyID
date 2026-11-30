[CmdletBinding()]
param(
    [ValidatePattern('^https://[^/]+/?$')]
    [string]$ApiBase = 'https://api.omnyid.com',

    [ValidatePattern('^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$DemoEmail = 'photo-wall-demo@omnyid.example',

    [ValidateRange(1, 100)]
    [int]$Count = 100,

    [string]$OracleConfigPath = (Join-Path $PSScriptRoot 'oracle-config.local.ps1'),

    [string]$CredentialPath = (Join-Path $env:LOCALAPPDATA 'OmnyID\private\wedding-photo-wall-demo.credential.clixml'),

    [switch]$KeepSourceManifest,

    [switch]$PrepareOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# This reserved-domain account and its stable IDs make retries safe: a retry
# resumes the dedicated fixture instead of creating another production plan.
$planId = 'wedding_plan:omnyid-photo-wall-demo-v1'
$workspaceId = 'response_workspace:omnyid-photo-wall-demo-v1'
$wallTitle = 'OmnyID Photo Wall — Demo'
$chapterId = 'chapter:omnyid-photo-wall-demo-all-memories'
$credentialDirectory = Split-Path -Parent $CredentialPath
$assetDirectory = Join-Path ([System.IO.Path]::GetTempPath()) ('omnyid-photo-wall-demo-' + [guid]::NewGuid().ToString('N'))
$manifestPath = Join-Path $credentialDirectory 'wedding-photo-wall-demo-sources.json'

function New-PrivateCredential {
    param([string]$Email, [string]$Path)

    if (Test-Path -LiteralPath $Path) {
        $saved = Import-Clixml -LiteralPath $Path
        if ($saved -is [System.Management.Automation.PSCredential] -and $saved.UserName -eq $Email) {
            return $saved
        }
        throw "The existing credential file does not belong to $Email. Choose a different -CredentialPath."
    }

    $bytes = [byte[]]::new(32)
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $password = [Convert]::ToBase64String($bytes).TrimEnd('=') + '!a9'
    $credential = [System.Management.Automation.PSCredential]::new(
        $Email,
        (ConvertTo-SecureString -String $password -AsPlainText -Force)
    )
    [System.IO.Directory]::CreateDirectory((Split-Path -Parent $Path)) | Out-Null
    # DPAPI ties this file to the local Windows user. It stays out of the repo
    # and this script never prints the password.
    $credential | Export-Clixml -LiteralPath $Path -Force
    return $credential
}

function Invoke-Json {
    param(
        [ValidateSet('GET', 'POST')][string]$Method,
        [string]$Path,
        [object]$Body,
        [string]$BearerToken
    )

    $headers = @{ Accept = 'application/json' }
    if ($BearerToken) { $headers.Authorization = "Bearer $BearerToken" }
    $uri = "$($ApiBase.TrimEnd('/'))$Path"
    try {
        if ($PSBoundParameters.ContainsKey('Body')) {
            return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 12)
        }
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    }
    catch {
        $detail = if ($_.ErrorDetails) { $_.ErrorDetails.Message } else { $null }
        if ([string]::IsNullOrWhiteSpace($detail)) { $detail = $_.Exception.Message }
        throw "$Method $Path failed: $detail"
    }
}

function Confirm-OracleDemoEmail {
    param([string]$Email, [string]$ConfigPath)

    if (-not (Test-Path -LiteralPath $ConfigPath)) {
        throw "Oracle config was not found at $ConfigPath. This production-only operation needs the local Oracle connection config."
    }
    . $ConfigPath
    foreach ($name in 'ORACLE_HOST', 'ORACLE_USER', 'ORACLE_KEY', 'ORACLE_DIR') {
        if (-not (Get-Variable -Name $name -ValueOnly -ErrorAction SilentlyContinue)) {
            throw "Oracle config did not define $name."
        }
    }
    if ($Email -notmatch '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+$') {
        throw 'The demo email is not safe to pass to the narrow verification command.'
    }

    # Registration never creates a session until email ownership is verified. For
    # this known reserved demo account only, make the same narrow state transition
    # as verification. No plan, AFP event, attachment or customer data is written
    # with SQL; all Wedding/media mutations below use authenticated app routes.
    $remote = @'
set -euo pipefail
cd '__ORACLE_DIR__'
set -a
. ./.env.oracle
set +a
docker compose -f docker-compose.oracle.yml exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "UPDATE users SET email_verified=TRUE WHERE email='\''__DEMO_EMAIL__'\'' AND auth_provider='\''password'\'';"'
'@
    $remote = $remote.Replace('__ORACLE_DIR__', $ORACLE_DIR).Replace('__DEMO_EMAIL__', $Email)
    $result = & ssh -i $ORACLE_KEY -o BatchMode=yes "$ORACLE_USER@$ORACLE_HOST" $remote 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Oracle demo-account verification failed: $result" }
    if ($result -notmatch 'UPDATE 1') {
        throw "Oracle did not verify exactly one reserved demo account (result: $result)."
    }
}

function Get-OpenverseAssets {
    param([int]$Needed, [string]$Directory)

    [System.IO.Directory]::CreateDirectory($Directory) | Out-Null
    $page = 1
    $candidates = [System.Collections.Generic.List[object]]::new()
    while ($candidates.Count -lt $Needed) {
        $catalog = Invoke-RestMethod -Uri "https://api.openverse.org/v1/images/?q=wedding&license=cc0,pdm&page_size=20&page=$page" -Headers @{ 'User-Agent' = 'OmnyID-Wedding-Demo-Seed/1.0 (operations)' }
        foreach ($candidate in @($catalog.results | Where-Object {
            $_.license -in @('cc0', 'pdm') -and -not [string]::IsNullOrWhiteSpace($_.thumbnail)
        })) {
            if ($candidates.Count -ge $Needed) { break }
            $candidates.Add($candidate)
        }
        if (@($catalog.results).Count -eq 0 -or $page -ge [int]$catalog.page_count) { break }
        $page++
    }
    if ($candidates.Count -lt $Needed) {
        throw "Openverse returned only $($candidates.Count) CC0/public-domain wedding images; need $Needed. No production data was changed."
    }

    $assets = [System.Collections.Generic.List[object]]::new()
    for ($index = 0; $index -lt $candidates.Count; $index++) {
        $candidate = $candidates[$index]
        $ordinal = $index + 1
        $sourcePath = Join-Path $Directory ("source-{0:d3}.jpg" -f $ordinal)
        $previewPath = Join-Path $Directory ("preview-{0:d3}.webp" -f $ordinal)
        try {
            Invoke-WebRequest -Uri $candidate.thumbnail -Headers @{ 'User-Agent' = 'OmnyID-Wedding-Demo-Seed/1.0 (operations)' } -OutFile $sourcePath
        }
        catch {
            throw "Could not download Openverse thumbnail $ordinal. No production data was changed. $($_.Exception.Message)"
        }

        $created = $false
        foreach ($edge in 96, 80, 64) {
            $filter = "scale=$($edge):$($edge):force_original_aspect_ratio=decrease,pad=$($edge):$($edge):(ow-iw)/2:(oh-ih)/2:color=white"
            & ffmpeg -hide_banner -loglevel error -y -i $sourcePath -vf $filter -frames:v 1 -c:v libwebp -q:v 25 -compression_level 6 $previewPath
            if ($LASTEXITCODE -eq 0 -and (Get-Item -LiteralPath $previewPath).Length -le 9000) {
                $created = $true
                break
            }
        }
        if (-not $created) {
            throw "Could not create a <= 9,000-byte WebP preview for Openverse image $ordinal. No production data was changed."
        }
        $assets.Add([pscustomobject]@{
            ordinal = $ordinal
            preview_path = $previewPath
            width = $edge
            height = $edge
            bytes = (Get-Item -LiteralPath $previewPath).Length
            title = [string]$candidate.title
            creator = [string]$candidate.creator
            license = [string]$candidate.license
            license_version = [string]$candidate.license_version
            source_url = [string]$candidate.url
            openverse_thumbnail = [string]$candidate.thumbnail
        })
    }
    if ((($assets | Measure-Object -Property bytes -Sum).Sum) -gt 900000) {
        throw 'Prepared previews exceed the 900,000-byte safety budget for the 1,000,000-byte preview Wall. No production data was changed.'
    }
    return $assets
}

function Send-PhotoWallEvent {
    param([object]$Current, [string]$Token, [hashtable]$Kind, [string]$Key)
    return Invoke-Json -Method POST -Path '/wedding/photo-wall' -BearerToken $Token -Body @{
        wedding_plan_id = $planId
        response_workspace_id = $workspaceId
        expected_revision = [uint64]$Current.wall.revision
        idempotency_key = $Key
        kind = $Kind
    }
}

function Upload-Preview {
    param([string]$Path, [string]$Token)

    $client = [System.Net.Http.HttpClient]::new()
    try {
        $client.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $Token)
        $form = [System.Net.Http.MultipartFormDataContent]::new()
        try {
            $form.Add([System.Net.Http.StringContent]::new('wedding_photo_wall_preview'), 'purpose')
            $file = [System.Net.Http.ByteArrayContent]::new([System.IO.File]::ReadAllBytes($Path))
            $file.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse('image/webp')
            $form.Add($file, 'file', (Split-Path -Leaf $Path))
            $reply = $client.PostAsync("$($ApiBase.TrimEnd('/'))/api/files/upload", $form).GetAwaiter().GetResult()
            $content = $reply.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            if (-not $reply.IsSuccessStatusCode) { throw "Photo preview upload failed ($($reply.StatusCode)): $content" }
            $value = $content | ConvertFrom-Json
            if (-not $value.attachment_id -or -not $value.size_bytes) { throw 'Photo preview upload did not return an attachment identity and size.' }
            return $value
        }
        finally { $form.Dispose() }
    }
    finally { $client.Dispose() }
}

try {
    if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
        throw 'ffmpeg is required to prepare bounded WebP previews. Install ffmpeg and retry; no production data was changed.'
    }
    $assets = Get-OpenverseAssets -Needed $Count -Directory $assetDirectory
    if ($PrepareOnly) {
        [pscustomobject]@{
            prepared_photo_count = $assets.Count
            prepared_preview_bytes = (($assets | Measure-Object -Property bytes -Sum).Sum)
            licenses = @($assets.license | Sort-Object -Unique)
        } | ConvertTo-Json
        return
    }
    $credential = New-PrivateCredential -Email $DemoEmail -Path $CredentialPath

    Invoke-Json -Method POST -Path '/auth/register' -Body @{
        email = $DemoEmail
        password = $credential.GetNetworkCredential().Password
        display_name = 'OmnyID Photo Wall Demo'
        source = 'wedding_site'
    } | Out-Null
    Confirm-OracleDemoEmail -Email $DemoEmail -ConfigPath $OracleConfigPath
    $login = Invoke-Json -Method POST -Path '/auth/login' -Body @{
        email = $DemoEmail
        password = $credential.GetNetworkCredential().Password
    }
    if ([string]::IsNullOrWhiteSpace([string]$login.token)) { throw 'The reserved demo account could not start a verified session.' }
    $token = [string]$login.token

    Invoke-Json -Method POST -Path '/wedding/onboarding-state' -BearerToken $token -Body @{
        wedding_plan_id = $planId
        intake_variant = 'wedding_site'
        entry_source = 'wedding_site'
        admin_data_consent = $false
    } | Out-Null

    $query = "?wedding_plan_id=$([uri]::EscapeDataString($planId))&response_workspace_id=$([uri]::EscapeDataString($workspaceId))"
    $current = Invoke-Json -Method GET -Path "/wedding/photo-wall$query" -BearerToken $token
    if (-not $current.wall) {
        $current = Send-PhotoWallEvent -Current ([pscustomobject]@{ wall = [pscustomobject]@{ revision = 0 } }) -Token $token -Key 'demo-wall-create-v1' -Kind @{
            kind = 'wall_created'; wall_id = 'wall:omnyid-photo-wall-demo-v1'; title = $wallTitle
        }
    }
    if ($current.wall.title -ne $wallTitle) { throw 'The reserved demo plan already contains a wall with an unexpected title; refusing to modify it.' }
    if (@($current.wall.chapters | Where-Object { $_.chapter_id -eq $chapterId }).Count -eq 0) {
        $current = Send-PhotoWallEvent -Current $current -Token $token -Key 'demo-chapter-create-v1' -Kind @{
            kind = 'chapter_created'; chapter_id = $chapterId; title = 'All memories'; position = 0
        }
    }

    $existing = @($current.wall.photos).Count
    if ($existing -gt $Count) { throw "The dedicated demo wall already has $existing photos; refusing to remove any data." }
    for ($index = $existing; $index -lt $Count; $index++) {
        $asset = $assets[$index]
        $upload = Upload-Preview -Path $asset.preview_path -Token $token
        $current = Send-PhotoWallEvent -Current $current -Token $token -Key ("demo-photo-{0:d3}-v1" -f $asset.ordinal) -Kind @{
            kind = 'photo_committed'
            photo = @{
                photo_id = ("photo:omnyid-photo-wall-demo-{0:d3}" -f $asset.ordinal)
                chapter_id = $chapterId
                caption = ("Demo wedding memory {0:d3}" -f $asset.ordinal)
                alt_text = ("Royalty-free Wedding Photo Wall demo image {0:d3}" -f $asset.ordinal)
                variant = @{
                    object_ref = [string]$upload.attachment_id
                    charged_bytes = [uint64]$upload.size_bytes
                    width = [uint32]$asset.width
                    height = [uint32]$asset.height
                    format = 'webp'
                    quality = 'preview'
                }
            }
        }
    }

    $final = Invoke-Json -Method GET -Path "/wedding/photo-wall$query" -BearerToken $token
    if (-not $final.wall -or @($final.wall.photos).Count -ne $Count -or $final.sharing_available -ne $false) {
        throw 'Final Photo Wall verification failed: expected exactly the requested private demo photos and sharing disabled.'
    }
    if ($KeepSourceManifest) {
        $assets | Select-Object ordinal,title,creator,license,license_version,source_url,openverse_thumbnail |
            ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifestPath -Encoding utf8
    }
    [pscustomobject]@{
        demo_email = $DemoEmail
        wedding_plan_id = $planId
        response_workspace_id = $workspaceId
        photo_count = @($final.wall.photos).Count
        sharing_available = $final.sharing_available
        credential_path = $CredentialPath
        source_manifest = if ($KeepSourceManifest) { $manifestPath } else { $null }
    } | ConvertTo-Json
}
finally {
    if (Test-Path -LiteralPath $assetDirectory) {
        [System.IO.Directory]::Delete($assetDirectory, $true)
    }
}
