#!/bin/sh
# בניית מאשר WiFi + תוכנית ההתקנה (Linux/macOS/WSL). דרוש: Go 1.21+, NSIS (makensis).
# NSIS ב-Linux קורס כשהוא סורק תיקייה עם שמות קבצים בעברית, ולכן ה-exe מועתק ל-stage/.
set -e
cd "$(dirname "$0")"
VERSION=$(grep -o 'const version = "[^"]*"' ../exe/main.go | cut -d'"' -f2)
( cd ../exe && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o CaptiveAutoAccept.exe . )
rm -rf stage && mkdir stage && cp ../exe/CaptiveAutoAccept.exe stage/
makensis -V2 -DVERSION="$VERSION" installer.nsi
# 3.2.0 (#97): גרסה ניידת — exe + portable.ini בתוך zip
mkdir -p stage/port && cp ../exe/CaptiveAutoAccept.exe stage/port/ && printf '; portable\r\n' > stage/port/portable.ini
( cd stage/port && rm -f ../../CaptiveAutoAccept-Portable.zip && zip -q -9 ../../CaptiveAutoAccept-Portable.zip CaptiveAutoAccept.exe portable.ini )
rm -rf stage
echo "OK: CaptiveAutoAccept-Setup.exe + CaptiveAutoAccept-Portable.zip ($VERSION)"
