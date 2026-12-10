// netsh.go — הגדרות, סריקת רשתות, חיבור, חיבור אוטומטי והפעלה בעלייה (Prayer-pointA#80, #85).
// התוכנה אינה מציגה ואינה קוראת סיסמאות שמורות.
package main

import (
	"encoding/json"
	"fmt"
	"html"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
)

const repoURL = "https://github.com/Hadabadra/Prayer-pointA/tree/captive-portal"

type Config struct {
	AutoAccept  bool `json:"autoAccept"`  // אישור דף תנאי השימוש
	AutoConnect bool `json:"autoConnect"` // חיבור לבד לרשת פתוחה / מוכרת כשאין חיבור
	OnStartup   bool `json:"onStartup"`   // בדיקה גם בכניסה ל-Windows
	// 3.1.0 (#95): המשתמש אישר את הודעת הסרת האחריות (מוצגת פעם אחת, בפתיחה הראשונה של החלון)
	DisclaimerOK bool `json:"disclaimerOk"`
	// 3.1.0 (#95): מיון רשימת הרשתות — 0 עוצמת אות · 1 פתוחות קודם · 2 מאובטחות קודם · 3 לפי שם
	SortMode int `json:"sortMode"`
}

func cfgPath() string { return filepath.Join(dir, "config.json") }
func loadCfg() Config {
	c := Config{AutoAccept: true, AutoConnect: false, OnStartup: true}
	if b, err := os.ReadFile(cfgPath()); err == nil {
		json.Unmarshal(b, &c)
	}
	return c
}
func saveCfg(c Config) { b, _ := json.MarshalIndent(c, "", "  "); os.WriteFile(cfgPath(), b, 0644) }

type Net struct {
	SSID   string `json:"ssid"`
	Auth   string `json:"auth"`
	Open   bool   `json:"open"`
	Signal int    `json:"signal"`
	Known  bool   `json:"known"`
}

// 3.1.0 (#95): מיון הרשתות. בכל מצב, בתוך אותה קבוצה — לפי עוצמת האות.
var sortModes = []string{"לפי עוצמת אות", "לפי סוג — פתוחות קודם", "לפי סוג — מאובטחות קודם", "לפי שם"}

func sortNets(n []Net, mode int) {
	sort.SliceStable(n, func(i, j int) bool {
		a, b := n[i], n[j]
		switch mode {
		case 1, 2:
			if a.Open != b.Open {
				return a.Open == (mode == 1)
			}
		case 3:
			if x, y := strings.ToLower(a.SSID), strings.ToLower(b.SSID); x != y {
				return x < y
			}
		}
		return a.Signal > b.Signal
	})
}

var reSSID = regexp.MustCompile(`(?m)^SSID \d+ : (.*)$`)

// netsh בעברית ובאנגלית: השדות נקראים לפי הסדר, לא לפי השם המתורגם.
func scan() []Net {
	out, _ := hiddenOut("netsh", "wlan", "show", "networks", "mode=bssid")
	known := map[string]bool{}
	for _, p := range profiles() {
		known[p] = true
	}
	var nets []Net
	blocks := reSSID.FindAllStringSubmatchIndex(out, -1)
	for i, b := range blocks {
		end := len(out)
		if i+1 < len(blocks) {
			end = blocks[i+1][0]
		}
		body := out[b[1]:end]
		n := Net{SSID: strings.TrimSpace(out[b[2]:b[3]])}
		if n.SSID == "" {
			continue
		}
		lines := strings.Split(body, "\n")
		vals := []string{}
		for _, l := range lines {
			if k := strings.Index(l, ":"); k > 0 {
				vals = append(vals, strings.TrimSpace(l[k+1:]))
			}
		}
		if len(vals) >= 2 {
			n.Auth = vals[1]
		}
		n.Open = regexp.MustCompile(`(?i)^(open|פתוח)`).MatchString(n.Auth) && !regexp.MustCompile(`(?i)wpa|wep`).MatchString(n.Auth)
		if m := regexp.MustCompile(`(\d+)%`).FindStringSubmatch(body); m != nil {
			n.Signal, _ = strconv.Atoi(m[1])
		}
		n.Known = known[n.SSID]
		nets = append(nets, n)
	}
	sort.Slice(nets, func(i, j int) bool { return nets[i].Signal > nets[j].Signal })
	return nets
}

var reProf = regexp.MustCompile(`(?m):\s*(.+?)\s*$`)

func profiles() []string {
	out, _ := hiddenOut("netsh", "wlan", "show", "profiles")
	var ps []string
	for _, l := range strings.Split(out, "\n") {
		if strings.Contains(strings.ToLower(l), "profile") || strings.Contains(l, "פרופיל") {
			if m := reProf.FindStringSubmatch(l); m != nil && m[1] != "" {
				ps = append(ps, m[1])
			}
		}
	}
	return ps
}

const openProfile = `<?xml version="1.0"?><WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1"><name>%[1]s</name><SSIDConfig><SSID><name>%[1]s</name></SSID></SSIDConfig><connectionType>ESS</connectionType><connectionMode>manual</connectionMode><MSM><security><authEncryption><authentication>open</authentication><encryption>none</encryption><useOneX>false</useOneX></authEncryption></security></MSM></WLANProfile>`

func connect(n Net) error {
	if !n.Known {
		if !n.Open {
			return fmt.Errorf("הרשת מוגנת בסיסמה ואינה שמורה במחשב")
		}
		x := filepath.Join(os.TempDir(), "captive-open.xml")
		os.WriteFile(x, []byte(fmt.Sprintf(openProfile, html.EscapeString(n.SSID))), 0644)
		defer os.Remove(x)
		if err := hidden("netsh", "wlan", "add", "profile", "filename="+x, "user=current"); err != nil {
			return err
		}
	}
	return hidden("netsh", "wlan", "connect", "name="+n.SSID, "ssid="+n.SSID)
}

// חיבור אוטומטי: כשאין חיבור — קודם רשת מוכרת, אחר כך הרשת הפתוחה החזקה ביותר
func autoConnect() bool {
	nets := scan()
	for _, pass := range []bool{true, false} {
		for _, n := range nets {
			if (pass && n.Known) || (!pass && n.Open) {
				logln("חיבור אוטומטי ל-", n.SSID)
				if connect(n) == nil {
					time.Sleep(6 * time.Second)
					return true
				}
			}
		}
	}
	return false
}

func setStartup(on bool) {
	if on {
		self, _ := os.Executable()
		hidden("schtasks", "/Create", "/TN", task+"-Logon", "/TR", `"`+self+`" --check`, "/SC", "ONLOGON", "/F")
	} else {
		hidden("schtasks", "/Delete", "/TN", task+"-Logon", "/F")
	}
}

func shortcut() error {
	self, _ := os.Executable()
	lnk := filepath.Join(os.Getenv("USERPROFILE"), "Desktop", "מאשר WiFi - ניהול.lnk")
	ps := fmt.Sprintf(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%s');$s.TargetPath='%s';$s.Arguments='--admin';$s.Save()`,
		strings.ReplaceAll(lnk, "'", "''"), strings.ReplaceAll(self, "'", "''"))
	return hidden("powershell", "-NoProfile", "-Command", ps)
}
