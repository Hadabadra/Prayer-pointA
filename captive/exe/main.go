// מאשר WiFi — תוכנה ל-Windows שמאשרת לבד את דף תנאי השימוש ברשתות ציבוריות (רכבת, אוטובוס).
// הפעלה רגילה (לחיצה כפולה): מתקין את עצמו ומאשר עכשיו. בכל התחברות לרשת Windows מריץ אותו שוב ברקע.
//
//	CaptiveAutoAccept.exe            התקנה + בדיקה עכשיו
//	CaptiveAutoAccept.exe --check    בדיקה בלבד (מה שהמשימה המתוזמנת מריצה)
//	CaptiveAutoAccept.exe --uninstall
//	CaptiveAutoAccept.exe --admin    חלון הניהול (הגדרות, רשתות, יומן, אודות)
//	CaptiveAutoAccept.exe --install  רישום המשימות המתוזמנות בלבד (מה שתוכנית ההתקנה מריצה)
package main

import (
	"fmt"
	"html"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

var probe = envOr("CAPTIVE_PROBE", "http://www.msftconnecttest.com/connecttest.txt")

func envOr(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

const task = "CaptiveAutoAccept"
const version = "3.2.0"

var okWords = regexp.MustCompile(`(?i)אישור|מאשר|מאשרת|מסכים|מסכימה|קראתי|התחבר|התחברות|כניסה|המשך|לגלישה|accept|agree|connect|continue|login|log in|start|get online|free wifi`)
var private = regexp.MustCompile(`(?i)type\s*=\s*["']?password|name\s*=\s*["']?(phone|tel|mobile|sms|otp|code)`)

var dir = filepath.Join(os.Getenv("LOCALAPPDATA"), "CaptiveAutoAccept")

// 3.2.0 (#97): גרסה ניידת — קובץ portable.ini ליד ה-exe (או שם קובץ שמכיל Portable).
// במצב נייד: ההגדרות והיומן בתיקייה data ליד ה-exe, בלי משימות מתוזמנות, בלי רישום ובלי קיצורי דרך.
var portable = func() bool {
	self, err := os.Executable()
	if err != nil {
		return false
	}
	if strings.Contains(strings.ToLower(filepath.Base(self)), "portable") {
		return true
	}
	_, err = os.Stat(filepath.Join(filepath.Dir(self), "portable.ini"))
	return err == nil
}()

func init() {
	if portable {
		if self, err := os.Executable(); err == nil {
			dir = filepath.Join(filepath.Dir(self), "data")
		}
	}
}
var logf *os.File
var client *http.Client

func logln(a ...any) {
	line := time.Now().Format("2006-01-02 15:04:05") + "  " + fmt.Sprint(a...) + "\r\n"
	if logf != nil {
		logf.WriteString(line)
	}
}

func online() bool {
	c := &http.Client{Timeout: 8 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	r, err := c.Get(probe)
	if err != nil {
		return false
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(r.Body, 4096))
	return r.StatusCode == 200 && strings.Contains(string(b), "Microsoft Connect Test")
}

func get(u string) (string, string) {
	r, err := client.Get(u)
	if err != nil {
		return "", ""
	}
	defer r.Body.Close()
	b, _ := io.ReadAll(io.LimitReader(r.Body, 2<<20))
	return string(b), r.Request.URL.String()
}

func abs(base, href string) string {
	if href == "" {
		return base
	}
	b, err := url.Parse(base)
	if err != nil {
		return href
	}
	h, err := url.Parse(html.UnescapeString(strings.TrimSpace(href)))
	if err != nil {
		return href
	}
	return b.ResolveReference(h).String()
}

func attr(tag, name string) string {
	m := regexp.MustCompile(`(?is)\b` + name + `\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))`).FindStringSubmatch(tag)
	if m == nil {
		return ""
	}
	return html.UnescapeString(m[1] + m[2] + m[3])
}

var reForm = regexp.MustCompile(`(?is)<form\b[^>]*>.*?</form>`)
var reFormOpen = regexp.MustCompile(`(?is)<form\b[^>]*>`)
var reInput = regexp.MustCompile(`(?is)<input\b[^>]*>`)
var reButton = regexp.MustCompile(`(?is)<button\b[^>]*>.*?</button>`)
var reLink = regexp.MustCompile(`(?is)<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>(.*?)</a>`)
var reTags = regexp.MustCompile(`<[^>]+>`)
var reMeta = regexp.MustCompile(`(?is)<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*content\s*=\s*["'][^"']*url\s*=\s*([^"']+)`)
var reJS = regexp.MustCompile(`(?is)(?:window\.|document\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']`)

// שלב אחד: שולח טופס אישור או פותח קישור אישור. מחזיר false אם לא היה מה לעשות.
func step(page, u string) (string, string, bool) {
	forms := reForm.FindAllString(page, -1)
	// טפסים עם מילת אישור קודם
	ordered := []string{}
	for _, f := range forms {
		if okWords.MatchString(f) {
			ordered = append(ordered, f)
		}
	}
	for _, f := range forms {
		if !okWords.MatchString(f) {
			ordered = append(ordered, f)
		}
	}
	for _, f := range ordered {
		if private.MatchString(f) {
			logln("הטופס מבקש סיסמה, טלפון או קוד — לא ממולא אוטומטית")
			continue
		}
		open := reFormOpen.FindString(f)
		action := abs(u, attr(open, "action"))
		method := strings.ToUpper(attr(open, "method"))
		vals := url.Values{}
		for _, in := range reInput.FindAllString(f, -1) {
			n := attr(in, "name")
			if n == "" {
				continue
			}
			t := strings.ToLower(attr(in, "type"))
			v := attr(in, "value")
			switch t {
			case "checkbox", "radio":
				if !vals.Has(n) {
					if v == "" {
						v = "on"
					}
					vals.Set(n, v)
				}
			case "submit", "image", "button":
				if okWords.MatchString(v) || !vals.Has(n) {
					vals.Set(n, v)
				}
			default:
				if t == "hidden" || v != "" {
					vals.Set(n, v)
				}
			}
		}
		for _, b := range reButton.FindAllString(f, -1) {
			if n := attr(b, "name"); n != "" && okWords.MatchString(b) {
				vals.Set(n, attr(b, "value"))
			}
		}
		logln("שולח טופס (", method, ") אל ", action)
		var r *http.Response
		var err error
		if method == "POST" {
			r, err = client.PostForm(action, vals)
		} else {
			sep := "?"
			if strings.Contains(action, "?") {
				sep = "&"
			}
			r, err = client.Get(action + sep + vals.Encode())
		}
		if err != nil {
			logln("שליחת הטופס נכשלה: ", err)
			continue
		}
		b, _ := io.ReadAll(io.LimitReader(r.Body, 2<<20))
		r.Body.Close()
		return string(b), r.Request.URL.String(), true
	}
	for _, m := range reLink.FindAllStringSubmatch(page, -1) {
		if okWords.MatchString(reTags.ReplaceAllString(m[2], "")) {
			nu := abs(u, m[1])
			logln("פותח קישור אישור: ", nu)
			if p, fu := get(nu); fu != "" {
				return p, fu, true
			}
		}
	}
	return page, u, false
}

func openBrowser(u string) { exec.Command("rundll32", "url.dll,FileProtocolHandler", u).Start() }

func check(interactive bool) {
	if online() {
		logln("מחובר — אין צורך באישור")
		if interactive {
			msg("יש חיבור לאינטרנט. אין כרגע דף אישור.")
		}
		return
	}
	page, u := get(probe)
	if u == "" {
		logln("אין רשת, או שהבדיקה נכשלה")
		if interactive {
			msg("אין כרגע חיבור לרשת. כשתתחברו ל-WiFi התוכנה תפעל לבד.")
		}
		return
	}
	for i := 0; i < 2; i++ { // הפניה ב-meta refresh או ב-JavaScript פשוט
		m := reMeta.FindStringSubmatch(page)
		if m == nil {
			m = reJS.FindStringSubmatch(page)
		}
		if m == nil {
			break
		}
		u = abs(u, m[1])
		if page, u = get(u); u == "" {
			break
		}
	}
	portal := u
	logln("פורטל: ", portal)
	for s := 1; s <= 4; s++ {
		var did bool
		page, u, did = step(page, u)
		time.Sleep(1500 * time.Millisecond)
		if online() {
			logln("אושר בהצלחה")
			if interactive {
				msg("תנאי השימוש אושרו. יש חיבור לאינטרנט.")
			}
			return
		}
		if !did {
			break
		}
	}
	logln("לא הצלחתי לאשר אוטומטית — פותח את דף האישור בדפדפן")
	openBrowser(portal)
}

const taskXML = `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Triggers>
    <EventTrigger><Enabled>true</Enabled><Delay>PT5S</Delay>
      <Subscription>&lt;QueryList&gt;&lt;Query Id="0" Path="Microsoft-Windows-NetworkProfile/Operational"&gt;&lt;Select Path="Microsoft-Windows-NetworkProfile/Operational"&gt;*[System[(EventID=10000)]]&lt;/Select&gt;&lt;/Query&gt;&lt;/QueryList&gt;</Subscription>
    </EventTrigger>
  </Triggers>
  <Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><ExecutionTimeLimit>PT2M</ExecutionTimeLimit></Settings>
  <Actions><Exec><Command>%s</Command><Arguments>--check</Arguments></Exec></Actions>
</Task>`

func utf16le(s string) []byte {
	out := []byte{0xFF, 0xFE}
	for _, r := range s {
		if r > 0xFFFF {
			r = '?'
		}
		out = append(out, byte(r), byte(r>>8))
	}
	return out
}

func fileExists(p string) bool { _, err := os.Stat(p); return err == nil }

// install: copy=true כשמריצים את הקובץ לבד (בלי תוכנית ההתקנה) — מעתיק את עצמו לתיקיית הנתונים.
func install(copy bool) bool {
	self, _ := os.Executable()
	dst := self
	if copy {
		dst = filepath.Join(dir, "CaptiveAutoAccept.exe")
	}
	if !strings.EqualFold(self, dst) {
		b, err := os.ReadFile(self)
		if err == nil {
			err = os.WriteFile(dst, b, 0755)
		}
		if err != nil {
			logln("העתקה נכשלה: ", err)
			return false
		}
	}
	x := filepath.Join(os.TempDir(), "captive-task.xml")
	os.WriteFile(x, utf16le(fmt.Sprintf(taskXML, html.EscapeString(dst))), 0644)
	defer os.Remove(x)
	if err := hidden("schtasks", "/Create", "/TN", task, "/XML", x, "/F"); err != nil {
		logln("יצירת המשימה המתוזמנת נכשלה: ", err)
		return false
	}
	logln("הותקן: ", dst)
	return true
}

func uninstall(quiet bool) {
	hidden("schtasks", "/Delete", "/TN", task, "/F")
	setStartup(false)
	os.Remove(filepath.Join(os.Getenv("USERPROFILE"), "Desktop", "מאשר WiFi - ניהול.lnk"))
	logln("הוסר")
	if !quiet {
		msg("מאשר ה-WiFi הוסר. אפשר למחוק את התיקייה:\n" + dir)
	}
}

func main() {
	os.MkdirAll(dir, 0755)
	logf, _ = os.OpenFile(filepath.Join(dir, "log.txt"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0644)
	jar, _ := cookiejar.New(nil)
	client = &http.Client{Jar: jar, Timeout: 15 * time.Second}
	arg := ""
	if len(os.Args) > 1 {
		arg = os.Args[1]
	}
	switch arg {
	case "--check":
		c := loadCfg()
		if c.AutoConnect && !online() {
			autoConnect()
		}
		if c.AutoAccept {
			check(false)
		}
	case "--admin", "--gui":
		gui()
	case "--install": // מתוכנית ההתקנה: רק המשימות, בלי הודעות
		install(false)
		if c := loadCfg(); c.OnStartup {
			setStartup(true)
		}
		saveCfg(loadCfg())
	case "--uninstall":
		uninstall(len(os.Args) > 2 && os.Args[2] == "--quiet")
	default:
		if portable { // נייד: בודק ומאשר עכשיו ופותח את החלון — בלי להתקין דבר במחשב
			check(true)
			gui()
			return
		}
		if install(true) {
			msg("מאשר ה-WiFi הותקן.\n\nמעכשיו, בכל התחברות לרשת, הוא בודק אם יש דף תנאי שימוש ומאשר אותו לבד.\nדף שמבקש טלפון, קוד או סיסמה נפתח בדפדפן למילוי ידני.\n\nלהתקנה מלאה (תפריט התחל, הסרה מ״אפליקציות״) מומלץ להשתמש ב-CaptiveAutoAccept-Setup.exe.")
		}
		if c := loadCfg(); c.OnStartup {
			setStartup(true)
		}
		saveCfg(loadCfg())
		check(true)
		shortcut()
		gui()
	}
}
