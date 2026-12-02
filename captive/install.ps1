# התקנה: מעתיק את הכלי ל-%LOCALAPPDATA%\CaptiveAutoAccept ויוצר משימה מתוזמנת
# שרצה בכל התחברות לרשת (אירוע 10000 של NetworkProfile). הסרה: uninstall.ps1
$dir = Join-Path $env:LOCALAPPDATA 'CaptiveAutoAccept'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'auto-accept.ps1') $dir -Force
$ps = Join-Path $dir 'auto-accept.ps1'
$xml = @"
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Triggers>
    <EventTrigger><Enabled>true</Enabled><Delay>PT5S</Delay>
      <Subscription>&lt;QueryList&gt;&lt;Query Id="0" Path="Microsoft-Windows-NetworkProfile/Operational"&gt;&lt;Select Path="Microsoft-Windows-NetworkProfile/Operational"&gt;*[System[(EventID=10000)]]&lt;/Select&gt;&lt;/Query&gt;&lt;/QueryList&gt;</Subscription>
    </EventTrigger>
  </Triggers>
  <Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><ExecutionTimeLimit>PT2M</ExecutionTimeLimit></Settings>
  <Actions><Exec><Command>powershell.exe</Command><Arguments>-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "$ps" -Quiet</Arguments></Exec></Actions>
</Task>
"@
Register-ScheduledTask -TaskName 'CaptiveAutoAccept' -Xml $xml -Force | Out-Null
Write-Host 'הותקן. בכל התחברות לרשת ייבדק אם צריך לאשר תנאי שימוש. יומן: ' (Join-Path $dir 'log.txt')
