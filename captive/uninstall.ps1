Unregister-ScheduledTask -TaskName 'CaptiveAutoAccept' -Confirm:$false -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:LOCALAPPDATA 'CaptiveAutoAccept') -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'הוסר.'
