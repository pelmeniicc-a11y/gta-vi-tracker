Stop-ScheduledTask -TaskName 'Pelmeniicc Printer Bridge' -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName 'Pelmeniicc Printer Bridge' -Confirm:$false
