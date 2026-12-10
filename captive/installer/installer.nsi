; תוכנית התקנה למאשר WiFi (Prayer-pointA#85) — התקנה למשתמש הנוכחי, בלי הרשאות מנהל.
; בנייה: ./build.sh (בונה את ה-exe, מעתיק ל-stage/ ומריץ makensis)
Unicode true
!ifndef VERSION
  !define VERSION "3.2.0"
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
!include "nsDialogs.nsh"
!include "LogicLib.nsh"
Var Mode        ; 0 = התקנה רגילה, 1 = גרסה ניידת
Var RbFull
Var RbPort

; 3.2.0 (#97): בחירה בין התקנה רגילה לגרסה ניידת
Function ModePage
  !insertmacro MUI_HEADER_TEXT "סוג ההתקנה" "איך להתקין את ${APP}?"
  nsDialogs::Create 1018
  Pop $0
  ${NSD_CreateRadioButton} 0 0 100% 14u "התקנה רגילה (מומלץ) — פועל ברקע בכל התחברות לרשת, תפריט התחל, הסרה מ״אפליקציות״"
  Pop $RbFull
  ${NSD_CreateLabel} 12u 16u 95% 20u "מתאים למחשב שלך. דורש משימה מתוזמנת של Windows (בלי הרשאות מנהל)."
  Pop $0
  ${NSD_CreateRadioButton} 0 44u 100% 14u "גרסה ניידת — קובץ אחד בתיקייה שתבחרו, בלי להתקין דבר"
  Pop $RbPort
  ${NSD_CreateLabel} 12u 60u 95% 30u "מתאים לדיסק-און-קי או למחשב שאינו שלך. אין פעולה ברקע: מפעילים את הקובץ כשמתחברים לרשת, והוא מאשר ופותח את החלון. ההגדרות נשמרות בתיקייה data לידו."
  Pop $0
  ${If} $Mode == 1
    ${NSD_Check} $RbPort
  ${Else}
    ${NSD_Check} $RbFull
  ${EndIf}
  nsDialogs::Show
FunctionEnd
Function ModeLeave
  ${NSD_GetState} $RbPort $0
  ${If} $0 == ${BST_CHECKED}
    StrCpy $Mode 1
    StrCpy $INSTDIR "$DESKTOP\${APP} נייד"
  ${Else}
    StrCpy $Mode 0
    StrCpy $INSTDIR "$LOCALAPPDATA\Programs\CaptiveAutoAccept"
  ${EndIf}
FunctionEnd

!insertmacro MUI_PAGE_WELCOME
Page custom ModePage ModeLeave
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Hebrew"

Section "install"
  ; עצירת עותק פתוח (אם יש) לפני החלפת הקובץ
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  Sleep 800
  SetOutPath "$INSTDIR"
  ; 3.2.0 (#97): עדכון מעל גרסה קודמת — אם הקובץ הישן עדיין נעול, משנים את שמו ומחליפים (במקום להיכשל בשקט)
  Delete "$INSTDIR\${EXE}.old"
  IfFileExists "$INSTDIR\${EXE}" 0 +2
    Rename "$INSTDIR\${EXE}" "$INSTDIR\${EXE}.old"
  SetOverwrite on
  File "stage/${EXE}"
  Delete "$INSTDIR\${EXE}.old"
  ${If} $Mode == 1
    ; גרסה ניידת: הקובץ + סימון portable.ini + קיצור דרך בשולחן העבודה. בלי משימות, רישום והסרה.
    FileOpen $0 "$INSTDIR\portable.ini" w
    FileWrite $0 "; קובץ זה מסמן גרסה ניידת של מאשר WiFi — ההגדרות נשמרות בתיקייה data$\r$\n"
    FileClose $0
    CreateShortcut "$DESKTOP\${APP} (נייד).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
    Return
  ${EndIf}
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
