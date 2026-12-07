; תוכנית התקנה למאשר WiFi (Prayer-pointA#85) — התקנה למשתמש הנוכחי, בלי הרשאות מנהל.
; בנייה: ./build.sh (בונה את ה-exe, מעתיק ל-stage/ ומריץ makensis)
Unicode true
!ifndef VERSION
  !define VERSION "3.0.0"
!endif
!define APP "מאשר WiFi"
!define EXE "CaptiveAutoAccept.exe"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\CaptiveAutoAccept"

Name "${APP}"
OutFile "CaptiveAutoAccept-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\CaptiveAutoAccept"
InstallDirRegKey HKCU "${UNKEY}" "InstallLocation"
SetCompressor /SOLID lzma
BrandingText "חד בדרא"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1037 "ProductName" "${APP}"
VIAddVersionKey /LANG=1037 "FileDescription" "התקנת ${APP}"
VIAddVersionKey /LANG=1037 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1037 "CompanyName" "Hadabadra"
VIAddVersionKey /LANG=1037 "LegalCopyright" "חד בדרא"

!include "MUI2.nsh"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_PARAMETERS "--admin"
!define MUI_FINISHPAGE_RUN_TEXT "פתיחת חלון הניהול"
!define MUI_WELCOMEPAGE_TEXT "התוכנה מאשרת לבד את דף ״תנאי השימוש״ ברשתות WiFi ציבוריות (רכבת, אוטובוס, מוסדות).$\r$\n$\r$\nאחרי ההתקנה היא פועלת ברקע בכל התחברות לרשת. דף שמבקש טלפון, קוד או סיסמה נפתח בדפדפן למילוי ידני.$\r$\n$\r$\nאין צורך בהרשאות מנהל."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Hebrew"

Section "install"
  ; עצירת עותק פתוח (אם יש) לפני החלפת הקובץ
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  SetOutPath "$INSTDIR"
  File "stage/${EXE}"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  ; משימות מתוזמנות: בכל התחברות לרשת + בכניסה ל-Windows (לפי ההגדרות)
  nsExec::ExecToLog '"$INSTDIR\${EXE}" --install'
  ; קיצורי דרך
  CreateDirectory "$SMPROGRAMS\${APP}"
  CreateShortcut "$SMPROGRAMS\${APP}\${APP}.lnk" "$INSTDIR\${EXE}" "--admin" "$INSTDIR\${EXE}" 0
  CreateShortcut "$SMPROGRAMS\${APP}\בדיקה ואישור עכשיו.lnk" "$INSTDIR\${EXE}" "--check" "$INSTDIR\${EXE}" 0
  CreateShortcut "$SMPROGRAMS\${APP}\הסרת ${APP}.lnk" "$INSTDIR\uninstall.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${EXE}" "--admin" "$INSTDIR\${EXE}" 0
  ; רישום ב״אפליקציות״ / ״הוספה והסרה של תוכניות״
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "חד בדרא"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "URLInfoAbout" "https://github.com/Hadabadra/Prayer-pointA/tree/captive-portal"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\uninstall.exe" /S'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" 11000
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  ; מחיקת המשימות המתוזמנות וקיצור הדרך הישן
  nsExec::ExecToLog '"$INSTDIR\${EXE}" --uninstall --quiet'
  Delete "$DESKTOP\${APP}.lnk"
  RMDir /r "$SMPROGRAMS\${APP}"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  ; הגדרות ויומן (תיקיית הנתונים)
  RMDir /r "$LOCALAPPDATA\CaptiveAutoAccept"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
