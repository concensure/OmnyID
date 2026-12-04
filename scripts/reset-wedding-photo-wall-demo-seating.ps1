[CmdletBinding()]
param(
    [ValidatePattern('^https://[^/]+/?$')]
    [string]$ApiBase = 'https://api.omnyid.com',

    [ValidatePattern('^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$DemoEmail = 'photo-wall-demo@omnyid.example',

    [string]$CredentialPath = (Join-Path $env:LOCALAPPDATA 'OmnyID\private\wedding-photo-wall-demo.credential.clixml'),

    [switch]$Apply
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# This tool has one purpose: append the reserved, non-customer demo's latest
# seating revision with no assignments and no furniture. It never accepts an
# arbitrary account or Wedding scope.
$planId = 'wedding_plan:omnyid-photo-wall-demo-v1'
$workspaceId = 'response_workspace:omnyid-photo-wall-demo-v1'

function Invoke-Json {
    param([ValidateSet('GET', 'POST')][string]$Method, [string]$Path, [object]$Body, [string]$BearerToken)
    $headers = @{ Accept = 'application/json'; Authorization = "Bearer $BearerToken" }
    try {
        if ($PSBoundParameters.ContainsKey('Body')) {
            return Invoke-RestMethod -Method $Method -Uri "$($ApiBase.TrimEnd('/'))$Path" -Headers $headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 16)
        }
        return Invoke-RestMethod -Method $Method -Uri "$($ApiBase.TrimEnd('/'))$Path" -Headers $headers
    } catch {
        $detail = if ($_.ErrorDetails) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        throw "$Method $Path failed: $detail"
    }
}

function Get-TransportUlid {
    param([string]$Seed)
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Seed)
    $hash = [System.Security.Cryptography.SHA256]::HashData($bytes)
    return ('0' + [Convert]::ToHexString($hash).Substring(0, 25))
}

if (-not (Test-Path -LiteralPath $CredentialPath)) { throw "The dedicated demo credential was not found at $CredentialPath." }
$credential = Import-Clixml -LiteralPath $CredentialPath
if ($credential -isnot [System.Management.Automation.PSCredential] -or $credential.UserName -ne $DemoEmail) {
    throw 'The supplied credential does not belong to the reserved Photo Wall demo account.'
}
$login = Invoke-Json -Method POST -Path '/auth/login' -Body @{ email = $DemoEmail; password = $credential.GetNetworkCredential().Password } -BearerToken ''
$token = [string]$login.token
if ([string]::IsNullOrWhiteSpace($token)) { throw 'The reserved demo account could not start a verified session.' }

$query = "?wedding_plan_id=$([uri]::EscapeDataString($planId))&response_workspace_id=$([uri]::EscapeDataString($workspaceId))"
$existing = Invoke-Json -Method GET -Path "/wedding/seating/projections$query" -BearerToken $token
$currentRevision = @($existing.messages | ForEach-Object {
    $value = $_.metadata.seatingRevision
    if ($value -is [int] -or $value -is [long]) { [int]$value } else { 0 }
} | Measure-Object -Maximum).Maximum
if ($null -eq $currentRevision) { $currentRevision = 0 }

if (-not $Apply) {
    [pscustomobject]@{ demo_email = $DemoEmail; expected_revision = $currentRevision; action = 'dry_run_only'; customer_scope = $false } | ConvertTo-Json
    return
}

$now = [DateTime]::UtcNow.ToString('o')
$message = @{
    id = Get-TransportUlid -Seed 'wedding-photo-wall-demo-blank-seating-v1'
    thread_id = Get-TransportUlid -Seed 'wedding-photo-wall-demo-seating-thread-v1'
    parent_id = $null
    from = 'system://wedding-planning'
    to = @('agent://wedding-planning','agent://knowledge-graph','agent://topology','agent://decision-queue')
    timestamp = $now
    type = 'ledger'
    kind = 'wedding_seating_optimization'
    subtype = 'wedding_seating_optimization'
    content = @{
        ledger_kind = 'wedding_seating_optimization'; assignment_count = 0; assignments = @(); table_layout = @(); floor_features = @(); venue_plan = $null
        total_score = 0; hard_violations = @(); soft_signals = @(); proactive_issues = @(); explanation_labels = @('Reserved demo starts with a blank room and every fictional guest unseated.')
        apply_label = 'Save visual seating plan'; alternative_label = 'Show another option'; created_at = $now; assignment_fingerprint = 'demo-blank-room-v1'
        markdown = "# Seating draft`n`nReserved demo blank room; no guest is seated."
    }
    views = @(); attachments = @()
    references = @(
        @{ type = 'wedding_plan'; target = $planId; label = 'Wedding plan' },
        @{ type = 'response_workspace'; target = $workspaceId; label = 'Wedding workspace' }
    )
    supertags = @('template:wedding_planning','event:wedding','response_workspace','wedding','wedding_seating','wedding_seating:optimization','topology:wedding_guest_graph','decisionos:wedding_seating','demo_fixture','private')
    metadata = @{
        weddingPlanId = $planId; responseWorkspaceId = $workspaceId; wedding_plan_id = $planId; response_workspace_id = $workspaceId
        seating_optimization = $true; e2ee_required = $true; demo_fixture = 'photo_wall_demo_v2'; logical_message_id = 'demo-blank-seating-v1'
    }
    store_in_relational = $true
    signature = ''
}
$saved = Invoke-Json -Method POST -Path '/wedding/seating/projections' -Body @{ wedding_plan_id = $planId; response_workspace_id = $workspaceId; expected_revision = [int]$currentRevision; message = $message } -BearerToken $token
$after = Invoke-Json -Method GET -Path "/wedding/seating/projections$query" -BearerToken $token
$latest = @($after.messages | Sort-Object { [int]$_.metadata.seatingRevision } | Select-Object -Last 1)[0]
if ($null -eq $latest -or @($latest.content.assignments).Count -ne 0 -or @($latest.content.table_layout).Count -ne 0) {
    throw 'The reserved demo seating reset could not be verified as a blank, unseated plan.'
}
[pscustomobject]@{ demo_email = $DemoEmail; revision = $saved.revision; assigned_guests = 0; table_count = 0; customer_scope = $false } | ConvertTo-Json
