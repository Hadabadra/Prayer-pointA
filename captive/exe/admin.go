// ממשק ניהול (Prayer-pointA#80): דף מקומי בדפדפן — הגדרות, רשתות, חיבור אוטומטי, סיסמאות שמורות (באישור בלבד).
// נפתח ב-127.0.0.1 על פורט אקראי, עם אסימון חד-פעמי בכתובת, כך שאתר אחר לא יכול לפנות אליו.
package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"html"
	"net"
	"net/http"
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

// סיסמה שמורה של פרופיל במחשב הזה — רק אחרי אישור מפורש של בעל המחשב בממשק. לא נשלח לשום מקום.
func savedKey(name string) string {
	out, _ := hiddenOut("netsh", "wlan", "show", "profile", "name="+name, "key=clear")
	for _, l := range strings.Split(out, "\n") {
		ll := strings.ToLower(l)
		if strings.Contains(ll, "key content") || strings.Contains(l, "תוכן המפתח") {
			if k := strings.Index(l, ":"); k > 0 {
				return strings.TrimSpace(l[k+1:])
			}
		}
	}
	return ""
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

func admin() {
	b := make([]byte, 16)
	rand.Read(b)
	tok := hex.EncodeToString(b)
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		msg("לא הצלחתי לפתוח את ממשק הניהול: " + err.Error())
		return
	}
	mux := http.NewServeMux()
	guard := func(h http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Query().Get("t") != tok {
				http.Error(w, "forbidden", 403)
				return
			}
			w.Header().Set("Cache-Control", "no-store")
			h(w, r)
		}
	}
	js := func(w http.ResponseWriter, v any) { w.Header().Set("Content-Type", "application/json; charset=utf-8"); json.NewEncoder(w).Encode(v) }
	idle := time.Now()
	mux.HandleFunc("/", guard(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		fmt.Fprint(w, strings.ReplaceAll(strings.ReplaceAll(adminHTML, "{{TOK}}", tok), "{{REPO}}", repoURL))
	}))
	mux.HandleFunc("/api/state", guard(func(w http.ResponseWriter, r *http.Request) {
		idle = time.Now()
		lg, _ := os.ReadFile(filepath.Join(dir, "log.txt"))
		l := string(lg)
		if len(l) > 6000 {
			l = l[len(l)-6000:]
		}
		js(w, map[string]any{"cfg": loadCfg(), "online": online(), "log": l})
	}))
	mux.HandleFunc("/api/cfg", guard(func(w http.ResponseWriter, r *http.Request) {
		var c Config
		json.NewDecoder(r.Body).Decode(&c)
		old := loadCfg()
		saveCfg(c)
		if c.OnStartup != old.OnStartup {
			setStartup(c.OnStartup)
		}
		js(w, c)
	}))
	mux.HandleFunc("/api/nets", guard(func(w http.ResponseWriter, r *http.Request) { js(w, scan()) }))
	mux.HandleFunc("/api/connect", guard(func(w http.ResponseWriter, r *http.Request) {
		ssid := r.URL.Query().Get("ssid")
		for _, n := range scan() {
			if n.SSID == ssid {
				if err := connect(n); err != nil {
					js(w, map[string]string{"error": err.Error()})
					return
				}
				js(w, map[string]string{"ok": "1"})
				return
			}
		}
		js(w, map[string]string{"error": "הרשת לא נמצאה"})
	}))
	mux.HandleFunc("/api/accept", guard(func(w http.ResponseWriter, r *http.Request) { check(false); js(w, map[string]bool{"online": online()}) }))
	mux.HandleFunc("/api/keys", guard(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("consent") != "owner" {
			http.Error(w, "consent required", 403)
			return
		}
		logln("בעל המחשב אישר הצגת הסיסמאות השמורות")
		var out []map[string]string
		for _, p := range profiles() {
			out = append(out, map[string]string{"ssid": p, "key": savedKey(p)})
		}
		js(w, out)
	}))
	mux.HandleFunc("/api/shortcut", guard(func(w http.ResponseWriter, r *http.Request) {
		if err := shortcut(); err != nil {
			js(w, map[string]string{"error": err.Error()})
			return
		}
		js(w, map[string]string{"ok": "1"})
	}))
	mux.HandleFunc("/api/uninstall", guard(func(w http.ResponseWriter, r *http.Request) {
		setStartup(false)
		hidden("schtasks", "/Delete", "/TN", task, "/F")
		js(w, map[string]string{"ok": "1"})
	}))
	u := fmt.Sprintf("http://%s/?t=%s", ln.Addr().String(), tok)
	go func() { // נסגר לבד כשהדף לא פעיל 10 דקות
		for range time.Tick(time.Minute) {
			if time.Since(idle) > 10*time.Minute {
				os.Exit(0)
			}
		}
	}()
	logln("ממשק ניהול: ", u)
	openBrowser(u)
	http.Serve(ln, mux)
}

const adminHTML = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מאשר WiFi — ניהול</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#f6f4ef;--card:#fff;--ink:#1f1d1a;--dim:#6b665d;--pri:#8a6a2f;--soft:#efe6d3;--ok:#2e7d4f;--bad:#b3261e;--r:14px}
@media (prefers-color-scheme:dark){:root{--bg:#171614;--card:#22201d;--ink:#ece8df;--dim:#a39d92;--soft:#3a3226}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 "Segoe UI",system-ui,sans-serif;background:var(--bg);color:var(--ink)}
header{display:flex;align-items:center;gap:12px;padding:14px 22px;background:var(--card);border-bottom:1px solid #0001}
header h1{font-size:19px;margin:0;color:var(--pri)}#st{margin-inline-start:auto;padding:4px 12px;border-radius:99px;background:var(--soft);font-size:13px}
main{max-width:900px;margin:0 auto;padding:18px;display:grid;gap:16px}
.card{background:var(--card);border-radius:var(--r);padding:16px 18px;box-shadow:0 1px 3px #0001}
.card h2{font-size:16px;margin:0 0 10px}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #0000000d}.row:first-of-type{border-top:0}
.sw{position:relative;width:44px;height:24px;flex:none}.sw input{display:none}.sw span{position:absolute;inset:0;border-radius:99px;background:#0002;cursor:pointer;transition:.2s}
.sw span:before{content:"";position:absolute;width:18px;height:18px;top:3px;right:3px;border-radius:50%;background:#fff;transition:.2s}
.sw input:checked+span{background:var(--pri)}.sw input:checked+span:before{right:23px}
button{font:inherit;border:0;border-radius:99px;padding:6px 14px;background:var(--soft);color:var(--ink);cursor:pointer}button.p{background:var(--pri);color:#fff}
.net{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #0000000d}.net b{flex:1}.tag{font-size:12px;padding:2px 8px;border-radius:99px;background:var(--soft);color:var(--dim)}
.bars{font-family:monospace;color:var(--pri)}pre{white-space:pre-wrap;max-height:220px;overflow:auto;background:var(--bg);padding:10px;border-radius:10px;font-size:12px}
.note{color:var(--dim);font-size:13px}a{color:var(--pri)}table{width:100%;border-collapse:collapse}td{padding:6px;border-top:1px solid #0000000d}
</style></head><body>
<header><h1>📶 מאשר WiFi</h1><span class="note">ניהול</span><span id="st">…</span></header>
<main>
<section class="card"><h2>הגדרות</h2>
 <div class="row"><div>אישור אוטומטי של דף תנאי השימוש<div class="note">ברשתות ציבוריות (רכבת, אוטובוס). דף שמבקש טלפון, קוד או סיסמה נפתח בדפדפן למילוי ידני.</div></div><label class="sw"><input type="checkbox" id="autoAccept"><span></span></label></div>
 <div class="row"><div>חיבור אוטומטי לרשת<div class="note">כשאין חיבור: קודם רשת ששמורה במחשב, אחר כך הרשת הפתוחה החזקה ביותר.</div></div><label class="sw"><input type="checkbox" id="autoConnect"><span></span></label></div>
 <div class="row"><div>הפעלה עם עליית Windows<div class="note">בדיקה גם בכניסה למחשב, ולא רק בהתחברות לרשת.</div></div><label class="sw"><input type="checkbox" id="onStartup"><span></span></label></div>
 <div class="row"><div>קיצור דרך לממשק הניהול בשולחן העבודה</div><button onclick="act('shortcut')">יצירה</button></div>
 <div class="row"><div>אישור עכשיו</div><button class="p" onclick="act('accept')">בדיקה ואישור</button></div>
</section>
<section class="card"><h2>רשתות זמינות <button onclick="nets()" style="float:left">רענון</button></h2><div id="nets" class="note">טוען…</div></section>
<section class="card"><h2>סיסמאות שמורות במחשב הזה</h2>
 <p class="note">התוכנה יכולה להציג את סיסמאות ה-WiFi ש-Windows כבר שמר <b>במחשב הזה</b> — למשל כדי לחבר מכשיר נוסף. היא אינה מפצחת רשתות ואינה שולחת דבר לשום מקום.</p>
 <label><input type="checkbox" id="consent"> אני בעל המחשב ומאשר להציג את הסיסמאות השמורות בו</label> <button onclick="keys()">הצגה</button><div id="keys"></div></section>
<section class="card"><h2>יומן</h2><pre id="log"></pre></section>
<section class="card note">קוד המקור והורדות: <a href="{{REPO}}" target="_blank">{{REPO}}</a> · <button onclick="if(confirm('להסיר את מאשר ה-WiFi מהפעלה אוטומטית?'))act('uninstall')">הסרה</button></section>
</main>
<script>
const T="{{TOK}}",q=(p,o)=>fetch(p+(p.includes("?")?"&":"?")+"t="+T,o).then(r=>r.json());
const ids=["autoAccept","autoConnect","onStartup"];
function load(){q("/api/state").then(s=>{ids.forEach(k=>document.getElementById(k).checked=!!s.cfg[k]);
 const st=document.getElementById("st");st.textContent=s.online?"מחובר לאינטרנט":"אין חיבור";st.style.color=s.online?"var(--ok)":"var(--bad)";
 document.getElementById("log").textContent=s.log||"";})}
ids.forEach(k=>document.getElementById(k).addEventListener("change",()=>{const c={};ids.forEach(i=>c[i]=document.getElementById(i).checked);q("/api/cfg",{method:"POST",body:JSON.stringify(c)}).then(load)}));
function bars(s){return "▂▄▆█".slice(0,Math.max(1,Math.round(s/25)))}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function nets(){document.getElementById("nets").textContent="סורק…";q("/api/nets").then(n=>{const el=document.getElementById("nets");
 if(!n||!n.length){el.textContent="לא נמצאו רשתות (או שאין כרטיס WiFi).";return}
 el.innerHTML=n.map(x=>'<div class="net"><span class="bars">'+bars(x.signal)+'</span><b>'+esc(x.ssid)+'</b>'+(x.open?'<span class="tag">פתוחה</span>':'')+(x.known?'<span class="tag">שמורה</span>':'')+
 ((x.open||x.known)?'<button data-s="'+esc(x.ssid)+'">התחברות</button>':'<span class="note">מוגנת בסיסמה</span>')+'</div>').join("");
 el.querySelectorAll("button[data-s]").forEach(b=>b.onclick=()=>q("/api/connect?ssid="+encodeURIComponent(b.dataset.s)).then(r=>{alert(r.error||"נשלחה בקשת התחברות");load()}))})}
function keys(){if(!document.getElementById("consent").checked){alert("סמנו קודם שאתם בעלי המחשב ומאשרים.");return}
 q("/api/keys?consent=owner").then(k=>{document.getElementById("keys").innerHTML='<table>'+(k||[]).map(x=>'<tr><td>'+esc(x.ssid)+'</td><td dir="ltr">'+esc(x.key||"— (רשת פתוחה או ארגונית)")+'</td></tr>').join("")+'</table>'})}
function act(a){q("/api/"+a).then(r=>{if(r&&r.error)alert(r.error);else if(a==="shortcut")alert("נוצר קיצור דרך בשולחן העבודה.");else if(a==="uninstall")alert("הוסר מההפעלה האוטומטית.");load()})}
load();nets();setInterval(load,15000);
</script></body></html>`
