//go:build windows

// חלון הניהול של ״מאשר WiFi״ (Prayer-pointA#85) — חלון Windows רגיל (lxn/walk), מימין לשמאל.
// לשוניות: הגדרות · רשתות זמינות · סיסמאות שמורות (באישור בעל המחשב) · יומן · אודות.
package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/lxn/walk"
	. "github.com/lxn/walk/declarative"
)

type netModel struct {
	walk.TableModelBase
	items []Net
}

func (m *netModel) RowCount() int { return len(m.items) }
func (m *netModel) Value(row, col int) interface{} {
	n := m.items[row]
	switch col {
	case 0:
		return n.SSID
	case 1:
		return fmt.Sprintf("%d%%", n.Signal)
	case 2:
		t := []string{}
		if n.Open {
			t = append(t, "פתוחה")
		}
		if n.Known {
			t = append(t, "שמורה")
		}
		if len(t) == 0 {
			t = append(t, "מוגנת בסיסמה")
		}
		return strings.Join(t, " · ")
	}
	return ""
}

type keyRow struct{ SSID, Key string }
type keyModel struct {
	walk.TableModelBase
	items []keyRow
}

func (m *keyModel) RowCount() int { return len(m.items) }
func (m *keyModel) Value(row, col int) interface{} {
	if col == 0 {
		return m.items[row].SSID
	}
	if m.items[row].Key == "" {
		return "— (רשת פתוחה או ארגונית)"
	}
	return m.items[row].Key
}

func gui() {
	var mw *walk.MainWindow
	var status, sumLbl *walk.Label
	var cbAccept, cbConnect, cbStartup, cbConsent *walk.CheckBox
	var netTV, keyTV *walk.TableView
	var logTE *walk.TextEdit
	nets := &netModel{}
	keys := &keyModel{}
	cfg := loadCfg()

	refreshStatus := func() {
		go func() {
			on := online()
			mw.Synchronize(func() {
				if on {
					status.SetText("● מחובר לאינטרנט")
				} else {
					status.SetText("● אין חיבור לאינטרנט")
				}
			})
		}()
	}
	refreshNets := func() {
		sumLbl.SetText("סורק רשתות…")
		go func() {
			n := scan()
			mw.Synchronize(func() {
				nets.items = n
				nets.PublishRowsReset()
				if len(n) == 0 {
					sumLbl.SetText("לא נמצאו רשתות (או שאין במחשב כרטיס WiFi).")
				} else {
					sumLbl.SetText(fmt.Sprintf("נמצאו %d רשתות. בחרו רשת פתוחה או שמורה ולחצו ״התחברות״.", len(n)))
				}
			})
		}()
	}
	refreshLog := func() {
		b, _ := os.ReadFile(filepath.Join(dir, "log.txt"))
		s := string(b)
		if len(s) > 20000 {
			s = s[len(s)-20000:]
		}
		logTE.SetText(strings.ReplaceAll(s, "\n", "\r\n"))
	}
	saveFromUI := func() {
		c := Config{AutoAccept: cbAccept.Checked(), AutoConnect: cbConnect.Checked(), OnStartup: cbStartup.Checked()}
		if c.OnStartup != cfg.OnStartup {
			setStartup(c.OnStartup)
		}
		cfg = c
		saveCfg(c)
	}
	hint := func(t string) Widget { return Label{Text: t, TextColor: walk.RGB(100, 96, 88)} }

	err := MainWindow{
		AssignTo:           &mw,
		Title:              "מאשר WiFi",
		MinSize:            Size{Width: 560, Height: 520},
		Size:               Size{Width: 640, Height: 600},
		RightToLeftReading: true,
		Layout:             VBox{},
		Children: []Widget{
			Composite{Layout: HBox{MarginsZero: true}, Children: []Widget{
				Label{Text: "📶 מאשר WiFi", Font: Font{PointSize: 14, Bold: true}},
				HSpacer{},
				Label{AssignTo: &status, Text: "…"},
				PushButton{Text: "בדיקה ואישור עכשיו", OnClicked: func() {
					go func() { check(true); mw.Synchronize(func() { refreshStatus(); refreshLog() }) }()
				}},
			}},
			TabWidget{Pages: []TabPage{
				{Title: "הגדרות", Layout: VBox{}, Children: []Widget{
					CheckBox{AssignTo: &cbAccept, Text: "אישור אוטומטי של דף תנאי השימוש", Checked: cfg.AutoAccept, OnClicked: func() { saveFromUI() }},
					hint("ברשתות ציבוריות (רכבת, אוטובוס, ספרייה). דף שמבקש טלפון, קוד או סיסמה נפתח בדפדפן למילוי ידני."),
					CheckBox{AssignTo: &cbConnect, Text: "חיבור אוטומטי לרשת כשאין חיבור", Checked: cfg.AutoConnect, OnClicked: func() { saveFromUI() }},
					hint("קודם לרשת ששמורה במחשב, ואם אין — לרשת הפתוחה החזקה ביותר."),
					CheckBox{AssignTo: &cbStartup, Text: "בדיקה גם בכניסה ל-Windows", Checked: cfg.OnStartup, OnClicked: func() { saveFromUI() }},
					hint("הבדיקה רצה תמיד בכל התחברות לרשת; זה מוסיף בדיקה גם עם עליית המחשב."),
					VSpacer{},
				}},
				{Title: "רשתות זמינות", Layout: VBox{}, Children: []Widget{
					Label{AssignTo: &sumLbl, Text: ""},
					TableView{AssignTo: &netTV, Model: nets, AlternatingRowBG: true, Columns: []TableViewColumn{
						{Title: "שם הרשת", Width: 260}, {Title: "אות", Width: 60}, {Title: "סוג", Width: 160},
					}, OnItemActivated: func() {}},
					Composite{Layout: HBox{MarginsZero: true}, Children: []Widget{
						PushButton{Text: "רענון", OnClicked: func() { refreshNets() }},
						PushButton{Text: "התחברות לרשת המסומנת", OnClicked: func() {
							i := netTV.CurrentIndex()
							if i < 0 || i >= len(nets.items) {
								walk.MsgBox(mw, "מאשר WiFi", "בחרו רשת מהרשימה.", walk.MsgBoxIconInformation)
								return
							}
							n := nets.items[i]
							if err := connect(n); err != nil {
								walk.MsgBox(mw, "מאשר WiFi", "לא הצלחתי להתחבר: "+err.Error(), walk.MsgBoxIconWarning)
								return
							}
							walk.MsgBox(mw, "מאשר WiFi", "נשלחה בקשת התחברות ל-"+n.SSID+".", walk.MsgBoxIconInformation)
							refreshStatus()
						}},
						HSpacer{},
					}},
				}},
				{Title: "סיסמאות שמורות", Layout: VBox{}, Children: []Widget{
					Label{Text: "התוכנה מציגה רק את סיסמאות ה-WiFi ש-Windows כבר שמר במחשב הזה — למשל כדי לחבר מכשיר נוסף.", MaxSize: Size{Width: 560}},
					Label{Text: "היא אינה מפצחת רשתות ואינה שולחת דבר לשום מקום.", MaxSize: Size{Width: 560}},
					CheckBox{AssignTo: &cbConsent, Text: "אני בעל המחשב ומאשר להציג את הסיסמאות השמורות בו"},
					PushButton{Text: "הצגה", OnClicked: func() {
						if !cbConsent.Checked() {
							walk.MsgBox(mw, "מאשר WiFi", "סמנו קודם שאתם בעלי המחשב ומאשרים.", walk.MsgBoxIconInformation)
							return
						}
						logln("בעל המחשב אישר הצגת הסיסמאות השמורות")
						var rows []keyRow
						for _, p := range profiles() {
							rows = append(rows, keyRow{p, savedKey(p)})
						}
						keys.items = rows
						keys.PublishRowsReset()
					}},
					TableView{AssignTo: &keyTV, Model: keys, Columns: []TableViewColumn{{Title: "רשת", Width: 240}, {Title: "סיסמה", Width: 240}}},
				}},
				{Title: "יומן", Layout: VBox{}, Children: []Widget{
					TextEdit{AssignTo: &logTE, ReadOnly: true, VScroll: true},
					PushButton{Text: "רענון", OnClicked: func() { refreshLog() }},
				}},
				{Title: "אודות", Layout: VBox{}, Children: []Widget{
					Label{Text: "מאשר WiFi — מאשר לבד את דף תנאי השימוש ברשתות ציבוריות."},
					Label{Text: "קוד פתוח. קוד המקור, הורדות ודיווח תקלות:"},
					LinkLabel{Text: `<a id="r" href="` + repoURL + `">` + repoURL + `</a>`, OnLinkActivated: func(l *walk.LinkLabelLink) { openBrowser(l.URL()) }},
					Label{Text: "להסרה: הגדרות Windows ← אפליקציות ← ״מאשר WiFi״ ← הסרה."},
					VSpacer{},
				}},
			}},
		},
	}.Create()
	if err != nil {
		msg("לא הצלחתי לפתוח את החלון: " + err.Error())
		return
	}
	if ico, e := walk.NewIconFromResourceId(2); e == nil {
		mw.SetIcon(ico)
	}
	refreshStatus()
	refreshNets()
	refreshLog()
	mw.Run()
}
