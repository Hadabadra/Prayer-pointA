# אישור אוטומטי של "תנאי שימוש" ברשתות Wi-Fi ציבוריות (רכבת, אוטובוס, תחנות, מוסדות)
# בודק אם הרשת חוסמת עד אישור (Captive Portal), ואם כן — ממלא ושולח את טופס האישור.
# עובד בפורטלים פשוטים (טופס HTML עם תיבת סימון / כפתור "אישור"). פורטל שדורש קוד SMS,
# הרשמה או JavaScript מורכב — לא ניתן לאשר אוטומטית; הכלי רושם זאת ביומן ופותח את הדף.
param([switch]$Quiet, [int]$MaxSteps = 4)
$ErrorActionPreference = 'SilentlyContinue'
$log = Join-Path $env:LOCALAPPDATA 'CaptiveAutoAccept\log.txt'
New-Item -ItemType Directory -Force -Path (Split-Path $log) | Out-Null
function Log($m){ "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $m" | Add-Content -Encoding UTF8 $log; if(-not $Quiet){ Write-Host $m } }

$probe = 'http://www.msftconnecttest.com/connecttest.txt'
function Test-Online { try { $r = Invoke-WebRequest $probe -UseBasicParsing -TimeoutSec 8 -MaximumRedirection 0; return ($r.StatusCode -eq 200 -and $r.Content -match 'Microsoft Connect Test') } catch { return $false } }
if (Test-Online) { Log 'מחובר — אין צורך באישור'; exit 0 }

$ok = 'אישור|מאשר|מאשרת|מסכים|מסכימה|קראתי|התחבר|התחברות|כניסה|המשך|לגלישה|accept|agree|i agree|connect|continue|login|log in|start|get online|free wifi'
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
function Get-Page($url){ try { return Invoke-WebRequest $url -UseBasicParsing -WebSession $session -TimeoutSec 15 } catch { return $null } }
function Abs($base, $href){ if(-not $href){ return $base }; try { return ([Uri]::new([Uri]$base, [System.Net.WebUtility]::HtmlDecode($href))).AbsoluteUri } catch { return $href } }
function Attr($tag, $name){ if ($tag -match "(?is)\b$name\s*=\s*(?:`"([^`"]*)`"|'([^']*)'|([^\s>]+))"){ return ($Matches[1] + $Matches[2] + $Matches[3]) } ; return $null }

$page = Get-Page $probe
if (-not $page) { Log 'אין רשת או שהבדיקה נכשלה'; exit 1 }
$url = $page.BaseResponse.ResponseUri.AbsoluteUri
if (-not $url) { $url = $probe }
# הפניה ב-meta refresh או ב-JavaScript פשוט
for ($i = 0; $i -lt 2; $i++) {
  $h = $page.Content
  $next = $null
  if ($h -match '(?is)<meta[^>]+http-equiv\s*=\s*["'']?refresh[^>]*content\s*=\s*["''][^"'']*url\s*=\s*([^"'']+)') { $next = $Matches[1] }
  elseif ($h -match '(?is)(?:window\.|document\.)?location(?:\.href)?\s*=\s*["'']([^"'']+)["'']') { $next = $Matches[1] }
  if (-not $next) { break }
  $url = Abs $url $next; $page = Get-Page $url; if (-not $page) { break }
}
Log "פורטל: $url"

for ($step = 1; $step -le $MaxSteps; $step++) {
  if (Test-Online) { Log "אושר בהצלחה (שלב $step)"; exit 0 }
  $h = $page.Content; $done = $false
  # 1) טופס — מעדיפים טופס שיש בו מילת אישור
  $forms = [regex]::Matches($h, '(?is)<form\b[^>]*>.*?</form>') | ForEach-Object { $_.Value }
  $forms = @($forms | Sort-Object { if ($_ -match "(?i)$ok") { 0 } else { 1 } })
  foreach ($f in $forms) {
    if ($f -match '(?i)type\s*=\s*["'']?password|name\s*=\s*["'']?(phone|tel|mobile|sms|otp|code)') { Log 'הטופס דורש סיסמה/טלפון/קוד — לא ממולא אוטומטית'; continue }
    $open = [regex]::Match($f, '(?is)<form\b[^>]*>').Value
    $action = Abs $url (Attr $open 'action'); $method = (Attr $open 'method'); if (-not $method) { $method = 'GET' }
    $body = @{}
    foreach ($inp in [regex]::Matches($f, '(?is)<input\b[^>]*>') | ForEach-Object { $_.Value }) {
      $n = Attr $inp 'name'; if (-not $n) { continue }
      $t = (Attr $inp 'type'); if (-not $t) { $t = 'text' }; $v = Attr $inp 'value'
      switch -regex ($t.ToLower()) {
        'checkbox|radio' { if (-not $body.ContainsKey($n)) { $body[$n] = $(if ($v) { $v } else { 'on' }) } }
        'submit|image|button' { if (($v -match "(?i)$ok") -or -not $body.ContainsKey($n)) { $body[$n] = $v } }
        'hidden' { $body[$n] = $v }
        default { if ($v) { $body[$n] = $v } }
      }
    }
    foreach ($b in [regex]::Matches($f, '(?is)<button\b[^>]*>.*?</button>') | ForEach-Object { $_.Value }) {
      $n = Attr $b 'name'; if ($n -and ($b -match "(?i)$ok")) { $body[$n] = (Attr $b 'value') }
    }
    Log "שולח טופס ($method) אל $action"
    try {
      if ($method.ToUpper() -eq 'POST') { $page = Invoke-WebRequest $action -Method Post -Body $body -WebSession $session -UseBasicParsing -TimeoutSec 15 }
      else { $page = Invoke-WebRequest $action -Method Get -Body $body -WebSession $session -UseBasicParsing -TimeoutSec 15 }
      $url = $page.BaseResponse.ResponseUri.AbsoluteUri; $done = $true; break
    } catch { Log "שליחת הטופס נכשלה: $($_.Exception.Message)" }
  }
  # 2) בלי טופס — קישור או כפתור עם מילת אישור
  if (-not $done) {
    $links = [regex]::Matches($h, '(?is)<a\b[^>]*href\s*=\s*["'']([^"''#]+)["''][^>]*>(.*?)</a>')
    foreach ($m in $links) {
      if (($m.Groups[2].Value -replace '<[^>]+>','') -match "(?i)$ok") {
        $u = Abs $url $m.Groups[1].Value; Log "פותח קישור אישור: $u"
        $p = Get-Page $u; if ($p) { $page = $p; $url = $u; $done = $true; break }
      }
    }
  }
  if (-not $done) { break }
}
if (Test-Online) { Log 'אושר בהצלחה'; exit 0 }
Log 'לא הצלחתי לאשר אוטומטית — פותח את דף האישור בדפדפן ברירת המחדל'
if (-not $Quiet -or $true) { Start-Process $url }
exit 2
