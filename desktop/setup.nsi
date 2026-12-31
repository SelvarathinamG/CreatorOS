Unicode true
Name "CreatorOS"
OutFile "..\release\CreatorOS-1.1-Setup-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\CreatorOS"
SetCompressor zlib
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
 SetOutPath "$INSTDIR"
 File /r "..\release\CreatorOS\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\CreatorOS.lnk" "$INSTDIR\CreatorOS.exe"
 CreateShortcut "$DESKTOP\CreatorOS.lnk" "$INSTDIR\CreatorOS.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorOS" "DisplayName" "CreatorOS"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorOS" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\CreatorOS.lnk"
 Delete "$DESKTOP\CreatorOS.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorOS"
 RMDir /r "$INSTDIR\resources"
 RMDir /r "$INSTDIR\locales"
 Delete "$INSTDIR\*.dll"
 Delete "$INSTDIR\*.pak"
 Delete "$INSTDIR\*.bin"
 Delete "$INSTDIR\*.dat"
 Delete "$INSTDIR\LICENSE*"
 Delete "$INSTDIR\version"
 Delete "$INSTDIR\vk_swiftshader_icd.json"
 Delete "$INSTDIR\CreatorOS.exe"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
