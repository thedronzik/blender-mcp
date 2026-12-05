# -*- mode: powershell -*-
# Останавливает фоновый Blender, поднятый scripts/with-blender.mjs.
# Внимание: закрывает только процессы с background-blender.py в командной строке;
# открытый GUI Blender не трогает.
Get-CimInstance Win32_Process -Filter "Name = 'blender.exe'" |
  Where-Object { $_.CommandLine -like '*background-blender.py*' } |
  ForEach-Object {
    Write-Host "stop blender -b pid $($_.ProcessId) on port 9876"
    Stop-Process -Id $_.ProcessId -Force
  }
