Unicode true
!define APPNAME "SIAE"
!define EXE "SIAE.exe"
!define INSTALL_DIR "$LOCALAPPDATA\SIAE"
Name "${APPNAME}"
OutFile "C:\Users\osita\OneDrive\Escritorio\Club-Systems_Nube\dist\SIAE-Instalador.exe"
InstallDir "${INSTALL_DIR}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails show

Page directory
Page instfiles

Section "Install"
  ; Cierra SIAE/node de ESTA instalacion para liberar runtime\node.exe.
  ; No toca PostgreSQL ni otros procesos Node fuera de SIAE.
  DetailPrint "Cerrando SIAE en ejecucion (si existe)..."
  ExecWait 'cmd /c taskkill /F /T /IM SIAE.exe >nul 2>nul'
  InitPluginsDir
  File /oname=$PLUGINSDIR\cerrar-siae.ps1 "C:\Users\osita\OneDrive\Escritorio\Club-Systems_Nube\herramientas\cerrar-siae.ps1"
  ExecWait 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$PLUGINSDIR\cerrar-siae.ps1" -InstallDir "$INSTDIR"'
  Sleep 1500

  ; Verificar que node.exe no quede bloqueado por una ejecucion anterior.
  IfFileExists "$INSTDIR\runtime\node.exe" 0 copy_files
retry_unlock:
  ClearErrors
  Delete "$INSTDIR\runtime\node.exe"
  IfErrors 0 copy_files
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "SIAE sigue abierto y no se puede actualizar.$\n$\nArchivo bloqueado:$\n$INSTDIR\runtime\node.exe$\n$\nCierra SIAE y pulsa Reintentar.$\nSi no funciona, reinicia la computadora y vuelve a abrir el instalador.$\n$\nNo se borrara la base de datos ni la configuracion." IDRETRY do_retry IDCANCEL do_cancel
do_retry:
    ExecWait 'cmd /c taskkill /F /T /IM SIAE.exe >nul 2>nul'
    ExecWait 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$PLUGINSDIR\cerrar-siae.ps1" -InstallDir "$INSTDIR"'
    Sleep 2000
    Goto retry_unlock
do_cancel:
    Abort "Instalacion cancelada. Cierra SIAE y vuelve a ejecutar el instalador."

copy_files:
  SetOverwrite on
  ClearErrors
  SetOutPath "$INSTDIR"
  File /r "C:\Users\osita\OneDrive\Escritorio\Club-Systems_Nube\release\siae-stage\*"

  CreateShortCut "$DESKTOP\SIAE.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\app\desktop\assets\club-systems.ico" 0
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortCut "$SMPROGRAMS\${APPNAME}\SIAE.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\app\desktop\assets\club-systems.ico" 0
  CreateShortCut "$SMPROGRAMS\${APPNAME}\Desinstalar SIAE.lnk" "$INSTDIR\Uninstall.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "UninstallString" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "DisplayIcon" "$INSTDIR\app\desktop\assets\club-systems.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}" "Publisher" "SIAE"
SectionEnd

Section "Uninstall"
  ; Cierra solo procesos SIAE de esta instalacion. No borra %APPDATA%\SIAE (config DB/red).
  ExecWait 'cmd /c taskkill /F /T /IM SIAE.exe >nul 2>nul'
  ExecWait 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$INSTDIR\app\herramientas\cerrar-siae.ps1" -InstallDir "$INSTDIR"'
  Sleep 1500
  Delete "$DESKTOP\SIAE.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPNAME}"
SectionEnd

