[CmdletBinding()]
param(
    [ValidatePattern('^https://[^/]+/?$')]
    [string]$ApiBase = 'https://api.omnyid.com',

    [ValidatePattern('^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$DemoEmail = 'photo-wall-demo@omnyid.example',

    [string]$CredentialPath = (Join-Path $env:LOCALAPPDATA 'OmnyID\private\wedding-photo-wall-demo.credential.clixml'),

    [ValidateRange(1, 100)]
    [int]$StartOrdinal = 1,

    [switch]$SkipHouseholds,

    [ValidatePattern('^v[0-9]+$')]
    [string]$FixtureRevision = 'v2',

    [switch]$PrepareOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Canonical guest-boundary records make this reserved fixture visible to both the
# Guest and Seating views. They are deliberately contact-free fictional data.
$planId = 'wedding_plan:omnyid-photo-wall-demo-v1'
$workspaceId = 'response_workspace:omnyid-photo-wall-demo-v1'
$workspaceSlug = 'response-workspace-omnyid-photo-wall-demo-v1'
$eventId = "wedding_event:$workspaceSlug`:main_wedding"
$threadId = '01M8Q2D59QBQBY1PV20DN3XNNC'

function Invoke-Json {
    param([ValidateSet('GET', 'POST')][string]$Method, [string]$Path, [object]$Body, [string]$BearerToken)
    $headers = @{ Accept = 'application/json' }
    if ($BearerToken) { $headers.Authorization = "Bearer $BearerToken" }
    try {
        if ($PSBoundParameters.ContainsKey('Body')) {
            return Invoke-RestMethod -Method $Method -Uri "$($ApiBase.TrimEnd('/'))$Path" -Headers $headers -ContentType 'application/json' -Body ($Body | ConvertTo-Json -Depth 14)
        }
        return Invoke-RestMethod -Method $Method -Uri "$($ApiBase.TrimEnd('/'))$Path" -Headers $headers
    } catch {
        $detail = if ($_.ErrorDetails) { $_.ErrorDetails.Message } else { $_.Exception.Message }
        throw "$Method $Path failed: $detail"
    }
}

function Get-TransportUlid {
    param([string]$Seed)
    # Keep transport ids stable for a logical fixture record. This makes a
    # repeat after an interrupted run replay-safe instead of appending a second
    # copy of the same boundary object. A leading zero and 25 upper hex
    # characters satisfy the Crockford-ULID shape used by the AFP HTTP contract.
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Seed)
    $hash = [System.Security.Cryptography.SHA256]::HashData($bytes)
    return ('0' + [Convert]::ToHexString($hash).Substring(0, 25))
}

function Get-DemoToken {
    if (-not (Test-Path -LiteralPath $CredentialPath)) { throw "The dedicated demo credential was not found at $CredentialPath." }
    $credential = Import-Clixml -LiteralPath $CredentialPath
    if ($credential -isnot [System.Management.Automation.PSCredential] -or $credential.UserName -ne $DemoEmail) { throw 'The supplied credential does not belong to the reserved Photo Wall demo account.' }
    $login = Invoke-Json -Method POST -Path '/auth/login' -Body @{ email = $DemoEmail; password = $credential.GetNetworkCredential().Password }
    if ([string]::IsNullOrWhiteSpace([string]$login.token)) { throw 'The reserved demo account could not start a verified session.' }
    return [string]$login.token
}

function New-DemoGuests {
    $first = @('Amelia','Noah','Olivia','Leo','Charlotte','Jack','Isla','Henry','Mia','Lucas','Ava','Ethan','Grace','Oscar','Zoe','Oliver','Ruby','William','Ella','James','Sophie','Thomas','Hannah','Liam','Chloe')
    $last = @('Hart','Nguyen','Patel','Williams','Jones','Brown','Taylor','Martin','Wilson','Clark','Kim','Singh','Murray','Lewis','Reed','Bennett','Kelly','Morgan','Evans','Hughes','Baker','Carter','Davis','Wright','Robinson')
    $roles = @('Parent','Relative','Friend','Classmate','Colleague','Neighbour','Wedding party')
    $guests = for ($index = 0; $index -lt 100; $index++) {
        $householdNumber = [int]([math]::Floor($index / 4) + 1)
        [pscustomobject]@{
            ordinal = $index + 1
            name = "$($first[$index % $first.Count]) $($last[[int]([math]::Floor($index / 4) % $last.Count)])"
            household = "Demo household {0:D2}" -f $householdNumber
            role = $roles[$index % $roles.Count]
            rsvp = if ($index -lt 60) { 'rsvp_yes' } elseif ($index -lt 90) { 'invited' } else { 'rsvp_no' }
        }
    }
    if (($guests | Select-Object -ExpandProperty name | Sort-Object -Unique).Count -ne 100) { throw 'The fictional guest generator must produce 100 unique names.' }
    return $guests
}

function New-References([string]$ObjectType, [string]$ObjectId, [string]$ParentId) {
    $references = @(
        @{ type = 'wedding_plan'; target = $planId; label = 'Wedding plan' },
        @{ type = 'response_workspace'; target = $workspaceId; label = 'Wedding workspace' }
    )
    if ($ObjectType -eq 'wedding_boundary_guest_profile') { $references += @{ type = 'member_of_household'; target = $ParentId; label = 'Guest household' } }
    if ($ObjectType -eq 'wedding_boundary_event_invitation') {
        $references += @{ type = 'invited_to_event'; target = $eventId; label = 'Event invitation'; metadata = @{ status = if ($ParentId -eq 'rsvp_yes') { 'rsvp_yes' } elseif ($ParentId -eq 'rsvp_no') { 'rsvp_no' } else { 'invited' } } }
        $references += @{ type = 'request_targets_guest'; target = $ObjectId; label = 'Invited guest' }
    }
    return $references
}

function Send-BoundaryObject([hashtable]$Content, [string]$Kind, [string]$LogicalId, [string]$Token, [object[]]$References) {
    $now = [DateTime]::UtcNow.ToString('o')
    $message = @{
        id = Get-TransportUlid -Seed "wedding-demo-guest-${FixtureRevision}:$LogicalId"
        thread_id = $threadId
        parent_id = $null
        from = 'system://wedding-planning'
        to = @('agent://wedding-planning','agent://knowledge-graph','agent://topology')
        timestamp = $now
        type = 'ledger'
        kind = $Kind
        subtype = $Kind
        content = $Content
        views = @()
        attachments = @()
        references = $References
        # Workspace refresh is intentionally scoped by these two inherited
        # planning tags before it reads the record-level plan/workspace ids.
        supertags = @('template:wedding_planning','event:wedding','response_workspace','wedding','wedding_boundary',$Kind,'demo_fixture','private')
        metadata = @{
            logical_message_id = $LogicalId
            logical_thread_id = "wedding_boundary:$workspaceSlug"
            weddingPlanId = $planId
            responseWorkspaceId = $workspaceId
            wedding_plan_id = $planId
            response_workspace_id = $workspaceId
            boundary_object_id = $LogicalId
            boundary_kind = $Kind
            demo_fixture = "photo_wall_demo_$FixtureRevision"
        }
        store_in_relational = $true
        signature = ''
    }
    Invoke-Json -Method POST -Path '/send' -Body $message -BearerToken $Token | Out-Null
    # /send is deliberately rate-limited. Stay below the 60 request/minute
    # allowance while this fixture creates 225 canonical boundary messages.
    Start-Sleep -Milliseconds 1100
}

$guests = @(New-DemoGuests)
$households = @(1..25 | ForEach-Object {
    $number = $_
    $members = @($guests | Where-Object { $_.household -eq ("Demo household {0:D2}" -f $number) })
    [pscustomobject]@{ number = $number; label = "Demo household {0:D2}" -f $number; members = $members }
})

if ($PrepareOnly) {
    [pscustomobject]@{
        guest_count = $guests.Count
        household_count = $households.Count
        attending_count = @($guests | Where-Object rsvp -eq 'rsvp_yes').Count
        pending_count = @($guests | Where-Object rsvp -eq 'invited').Count
        declined_count = @($guests | Where-Object rsvp -eq 'rsvp_no').Count
        roles = @($guests.role | Sort-Object -Unique)
    } | ConvertTo-Json
    return
}

$token = Get-DemoToken
if (-not $SkipHouseholds) {
    foreach ($household in $households) {
        $householdId = "wedding_household:$workspaceSlug`:demo-$('{0:D2}' -f $household.number)"
        $personIds = @($household.members | ForEach-Object { "wedding_guest:$workspaceSlug`:demo-$('{0:D3}' -f $_.ordinal)" })
        $content = @{
            ledger_kind = 'wedding_boundary_household'; boundary_object_id = $householdId; title = $household.label; status = $null; visibility = 'approved_shared'
            household_id = $householdId; display_name = $household.label; primary_contact_person_id = $personIds[0]; member_person_ids = $personIds; family_side = 'shared'; family_group_id = $null; family_group_label = $null; invitation_allocation = 4; request_deadline = $null; revision = 1
            markdown = "# $($household.label)`n`nFictional non-customer Photo Wall demo household."
        }
        Send-BoundaryObject -Content $content -Kind 'wedding_boundary_household' -LogicalId $householdId -Token $token -References (New-References 'wedding_boundary_household' $householdId '')
    }
}
foreach ($guest in @($guests | Where-Object { $_.ordinal -ge $StartOrdinal })) {
    $suffix = '{0:D3}' -f $guest.ordinal
    $personId = "wedding_guest:$workspaceSlug`:demo-$suffix"
    $householdOrdinal = [int][math]::Ceiling([double]$guest.ordinal / 4)
    $householdId = "wedding_household:$workspaceSlug`:demo-$('{0:D2}' -f $householdOrdinal)"
    $profile = @{
        ledger_kind = 'wedding_boundary_guest_profile'; boundary_object_id = $personId; title = $guest.name; status = $null; visibility = 'couple_only'
        person_id = $personId; display_name = $guest.name; household_id = $householdId; age_band = 'adult'; relationship_label = $guest.role; contact_label = $null; rsvp_reminder_permission = $false; meal_preference = $null; dietary_note = $null; accessibility_note = $null; family_side = 'shared'; private_notes_encrypted = $false
        markdown = "# $($guest.name)`n`nFictional $($guest.role) in the non-customer Photo Wall demo."
    }
    Send-BoundaryObject -Content $profile -Kind 'wedding_boundary_guest_profile' -LogicalId $personId -Token $token -References (New-References 'wedding_boundary_guest_profile' $personId $householdId)
    $invitationId = "wedding_invitation:$workspaceSlug`:demo-$suffix`:main_wedding"
    $responseSource = if ($guest.rsvp -eq 'invited') { $null } else { 'import' }
    $invitation = @{
        ledger_kind = 'wedding_boundary_event_invitation'; boundary_object_id = $invitationId; title = "$($guest.name) invitation"; status = $null; visibility = 'approved_shared'
        invitation_id = $invitationId; event_id = $eventId; person_id = $personId; invitation_status = $guest.rsvp; response_source = $responseSource; viewed_at = $null; responded_at = $null; locked_at = $null; previous_invitation_status = $null; response_revision = 1; plus_one_allowed = $false; children_invited = $false; guest_role = 'primary'; companion_to_person_id = $null; name_pending = $false; seat_requirement = 'standard'; meal_requirement = 'adult'; visible_to_guest = $true
        markdown = "# $($guest.name) invitation`n`nFictional demo RSVP: $($guest.rsvp)."
    }
    Send-BoundaryObject -Content $invitation -Kind 'wedding_boundary_event_invitation' -LogicalId $invitationId -Token $token -References (New-References 'wedding_boundary_event_invitation' $personId $guest.rsvp)
}

[pscustomobject]@{ demo_email = $DemoEmail; guest_profiles = $guests.Count; households = $households.Count; invitations = $guests.Count; sharing_changed = $false } | ConvertTo-Json
