#!/bin/sh
# בניית מאשר WiFi + תוכנית ההתקנה (Linux/macOS/WSL). דרוש: Go 1.21+, NSIS (makensis).
# NSIS ב-Linux קורס כשהוא סורק תיקייה עם שמות קבצים בעברית, ולכן ה-exe מועתק ל-stage/.
set -e
cd "$(dirname "$0")"
VERSION=$(grep -o 'const version = "[^"]*"' ../exe/main.go | cut -d'"' -f2)
( cd ../exe && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o CaptiveAutoAccept.exe . )
rm -rf stage && mkdir stage && cp ../exe/CaptiveAutoAccept.exe stage/
makensis -V2 -DVERSION="$VERSION" installer.nsi
rm -rf stage
echo "OK: CaptiveAutoAccept-Setup.exe ($VERSION)"
