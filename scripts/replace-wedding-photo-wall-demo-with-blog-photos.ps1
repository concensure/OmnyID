[CmdletBinding()]
param(
    [ValidatePattern('^https://[^/]+/?$')]
    [string]$ApiBase = 'https://api.omnyid.com',

    [ValidatePattern('^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$DemoEmail = 'photo-wall-demo@omnyid.example',

    [ValidateRange(1, 100)]
    [int]$Count = 100,

    [ValidateRange(512, 4096)]
    [int]$MaxEdge = 3200,

    [string]$CredentialPath = (Join-Path $env:LOCALAPPDATA 'OmnyID\private\wedding-photo-wall-demo.credential.clixml'),

    [string]$BlogRoot = (Join-Path $PSScriptRoot '..\wedding'),

    [switch]$PrepareOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# This script replaces only the reserved, non-customer demo's active variants.
# It does not touch customer media, activate sharing, or write AFP rows directly.
$planId = 'wedding_plan:omnyid-photo-wall-demo-v1'
$workspaceId = 'response_workspace:omnyid-photo-wall-demo-v1'
$runDirectory = Join-Path ([System.IO.Path]::GetTempPath()) ('omnyid-blog-wall-replacement-' + [guid]::NewGuid().ToString('N'))
$manifestDirectory = Split-Path -Parent $CredentialPath

function Invoke-Json {
    param([ValidateSet('GET', 'POST')][string]$Method, [string]$Path, [object]$Body, [string]$BearerToken)
    $headers = @{ Accept = 'application/json' }
    if ($BearerToken) { $headers.Authorization = "Bearer $BearerToken" }
    $uri = "$($ApiBase.TrimEnd('/'))$Path"
    try {
        if ($PSBoundParameters.ContainsKey('Body')) {
            return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 12)
        }
        return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
    } catch {
        $detail = if ($_.ErrorDetails) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        throw "$Method $Path failed: $detail"
    }
}

function Get-DemoToken {
    if (-not (Test-Path -LiteralPath $CredentialPath)) {
        throw "The dedicated demo credential was not found at $CredentialPath. Run the original demo seed first; no data was changed."
    }
    $credential = Import-Clixml -LiteralPath $CredentialPath
    if ($credential -isnot [System.Management.Automation.PSCredential] -or $credential.UserName -ne $DemoEmail) {
        throw 'The supplied credential does not belong to the reserved Photo Wall demo account.'
    }
    $login = Invoke-Json -Method POST -Path '/auth/login' -Body @{
        email = $DemoEmail
        password = $credential.GetNetworkCredential().Password
    }
    if ([string]::IsNullOrWhiteSpace([string]$login.token)) { throw 'The reserved demo account could not start a verified session.' }
    return [string]$login.token
}

function Get-BlogPhotoPaths {
    $blogDirectory = Join-Path $BlogRoot 'blog'
    $imageDirectory = Join-Path $BlogRoot 'assets\images'
    if (-not (Test-Path -LiteralPath $blogDirectory) -or -not (Test-Path -LiteralPath $imageDirectory)) {
        throw "The Wedding blog assets were not found beneath $BlogRoot."
    }
    $pages = @((Get-ChildItem -LiteralPath $blogDirectory -Filter '*.html' -File).FullName, (Join-Path $BlogRoot 'blog.html')) | Where-Object { Test-Path -LiteralPath $_ }
    $names = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($page in $pages) {
        $content = Get-Content -LiteralPath $page -Raw
        foreach ($match in [regex]::Matches($content, 'assets/images/([^"''?#]+\.(?:jpe?g|png|webp))', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)) {
            [void]$names.Add($match.Groups[1].Value)
        }
    }
    $paths = @($names | ForEach-Object { Join-Path $imageDirectory $_ } | Where-Object { Test-Path -LiteralPath $_ })
    if ($paths.Count -eq 0) { throw 'No local images referenced by the Wedding blog were found.' }
    return $paths | Sort-Object
}

function Convert-ToZoomWebp {
    param([string]$SourcePath, [int]$Ordinal)
    $target = Join-Path $runDirectory ("blog-wall-{0:d3}.webp" -f $Ordinal)
    $filter = "scale='min($MaxEdge,iw)':'min($MaxEdge,ih)':force_original_aspect_ratio=decrease"
    & ffmpeg -hide_banner -loglevel error -y -i $SourcePath -vf $filter -frames:v 1 -c:v libwebp -q:v 85 -compression_level 6 $target
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $target)) { throw "Could not prepare blog image $SourcePath." }
    $dimensions = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 $target).Trim() -split 'x'
    if ($dimensions.Count -ne 2 -or [int64]$dimensions[0] * [int64]$dimensions[1] -gt 24000000) { throw "Prepared blog image $SourcePath exceeds the 24 MP Photo Wall zoom limit." }
    if ((Get-Item -LiteralPath $target).Length -gt 10000000) { throw "Prepared blog image $SourcePath exceeds the 10 MB Photo Wall zoom limit." }
    return [pscustomobject]@{ Path = $target; Width = [uint32]$dimensions[0]; Height = [uint32]$dimensions[1] }
}

function Upload-ZoomRendition {
    param([string]$Path, [string]$Token)
    $client = [System.Net.Http.HttpClient]::new()
    try {
        $client.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $Token)
        $form = [System.Net.Http.MultipartFormDataContent]::new()
        try {
            $form.Add([System.Net.Http.StringContent]::new('wedding_photo_wall_zoom'), 'purpose')
            $file = [System.Net.Http.ByteArrayContent]::new([System.IO.File]::ReadAllBytes($Path))
            $file.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::Parse('image/webp')
            $form.Add($file, 'file', (Split-Path -Leaf $Path))
            $reply = $client.PostAsync("$($ApiBase.TrimEnd('/'))/api/files/upload", $form).GetAwaiter().GetResult()
            $content = $reply.Content.ReadAsStringAsync().GetAwaiter().GetResult()
            if (-not $reply.IsSuccessStatusCode) { throw "Photo Wall zoom upload failed ($($reply.StatusCode)): $content" }
            $value = $content | ConvertFrom-Json
            if (-not $value.attachment_id -or -not $value.size_bytes) { throw 'Photo Wall zoom upload did not return an attachment identity and size.' }
            return $value
        } finally { $form.Dispose() }
    } finally { $client.Dispose() }
}

function Send-Replacement {
    param([object]$Current, [object]$Photo, [object]$Upload, [object]$Prepared, [string]$Token, [int]$Ordinal)
    return Invoke-Json -Method POST -Path '/wedding/photo-wall' -BearerToken $Token -Body @{
        wedding_plan_id = $planId
        response_workspace_id = $workspaceId
        expected_revision = [uint64]$Current.wall.revision
        idempotency_key = ('demo-blog-photo-replace-{0:d3}-v1' -f $Ordinal)
        kind = @{
            kind = 'photo_replaced'
            photo_id = [string]$Photo.photo_id
            variant = @{
                object_ref = [string]$Upload.attachment_id
                charged_bytes = [uint64]$Upload.size_bytes
                width = [uint32]$Prepared.Width
                height = [uint32]$Prepared.Height
                format = 'image/webp'
                quality = 'zoom'
            }
        }
    }
}

try {
    if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue) -or -not (Get-Command ffprobe -ErrorAction SilentlyContinue)) {
        throw 'ffmpeg and ffprobe are required to prepare bounded, metadata-free blog WebP renditions.'
    }
    [System.IO.Directory]::CreateDirectory($runDirectory) | Out-Null
    $sources = @(Get-BlogPhotoPaths)
    $prepared = for ($index = 0; $index -lt $Count; $index++) {
        $source = $sources[$index % $sources.Count]
        $rendition = Convert-ToZoomWebp -SourcePath $source -Ordinal ($index + 1)
        [pscustomobject]@{
            ordinal = $index + 1
            source_path = $source
            source_sha256 = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
            rendition = $rendition
            rendition_bytes = (Get-Item -LiteralPath $rendition.Path).Length
        }
    }
    if ($PrepareOnly) {
        $prepared | Select-Object ordinal,source_path,source_sha256,rendition_bytes | ConvertTo-Json -Depth 4
        return
    }
    $token = Get-DemoToken
    $query = "?wedding_plan_id=$([uri]::EscapeDataString($planId))&response_workspace_id=$([uri]::EscapeDataString($workspaceId))"
    $current = Invoke-Json -Method GET -Path "/wedding/photo-wall$query" -BearerToken $token
    if (-not $current.wall -or @($current.wall.photos).Count -ne $Count -or $current.sharing_available -ne $false -or $current.zoom_available -ne $true) {
        throw 'The reserved demo wall must have exactly 100 private photos, zoom enabled and sharing disabled before replacements begin.'
    }
    $photos = @($current.wall.photos | Sort-Object position, photo_id)
    for ($index = 0; $index -lt $Count; $index++) {
        $item = $prepared[$index]
        $upload = Upload-ZoomRendition -Path $item.rendition.Path -Token $token
        $current = Send-Replacement -Current $current -Photo $photos[$index] -Upload $upload -Prepared $item.rendition -Token $token -Ordinal $item.ordinal
    }
    $final = Invoke-Json -Method GET -Path "/wedding/photo-wall$query" -BearerToken $token
    $zoomCount = @($final.wall.photos | Where-Object { $_.active_variant.quality -eq 'zoom' }).Count
    if (@($final.wall.photos).Count -ne $Count -or $zoomCount -ne $Count -or $final.sharing_available -ne $false) {
        throw 'Final verification failed: expected 100 private blog-photo zoom renditions and public sharing disabled.'
    }
    [System.IO.Directory]::CreateDirectory($manifestDirectory) | Out-Null
    $manifestPath = Join-Path $manifestDirectory 'wedding-photo-wall-demo-blog-photo-sources.json'
    $prepared | Select-Object ordinal,source_path,source_sha256,rendition_bytes | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $manifestPath -Encoding utf8
    [pscustomobject]@{
        demo_email = $DemoEmail
        wedding_plan_id = $planId
        response_workspace_id = $workspaceId
        photo_count = @($final.wall.photos).Count
        zoom_rendition_count = $zoomCount
        sharing_available = $final.sharing_available
        source_manifest = $manifestPath
    } | ConvertTo-Json
} finally {
    if (Test-Path -LiteralPath $runDirectory) { [System.IO.Directory]::Delete($runDirectory, $true) }
}
