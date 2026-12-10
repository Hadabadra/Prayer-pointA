//go:build windows

// gui_windows.go — חלון Windows רגיל לניהול מאשר ה-WiFi (Prayer-pointA#85).
// לשוניות: הגדרות · רשתות זמינות · יומן · אודות. אין לשונית סיסמאות: התוכנה אינה מציגה סיסמאות שמורות.
package main

import (
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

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
	default:
		var k []string
		if n.Known {
			k = append(k, "שמורה")
		}
		if n.Open {
			k = append(k, "פתוחה")
		}
		if len(k) == 0 {
			return "מוגנת בסיסמה"
		}
		return strings.Join(k, " · ")
	}
}

func readLog() string {
	b, _ := os.ReadFile(filepath.Join(dir, "log.txt"))
	s := string(b)
	if len(s) > 20000 {
		s = s[len(s)-20000:]
	}
	return s
}

// 3.1.0 (#95): הודעת הסרת האחריות — מוצגת לאישור בפתיחה הראשונה, וגם בלשונית ״אודות״
const disclaimer = "התוכנה ניתנת כמות שהיא (AS IS), בחינם, ללא אחריות מכל סוג.\n" +
	"היא מאשרת בשמכם את תנאי השימוש של רשתות ציבוריות — האחריות לקרוא את התנאים ולעמוד בהם היא שלכם.\n" +
	"השימוש מותר ברשתות שמותר לכם להשתמש בהן בלבד. המפתחים אינם אחראים לכל נזק, תקלה, אובדן מידע או חיוב שייגרמו משימוש בה."

// 3.1.0 (#95): פנייה/דיווח — נפתח דף Issue חדש בגיטהאב עם גרסת התוכנה ו-Windows ממולאות
func feedbackURL() string {
	body := "**מאשר WiFi " + version + "**\n\nמה קרה / מה הייתם רוצים:\n\n\n(אין לכתוב כאן סיסמאות או פרטים אישיים — הדף ציבורי)"
	return "https://github.com/Hadabadra/Prayer-pointA/issues/new?title=" + url.QueryEscape("מאשר WiFi: ") + "&body=" + url.QueryEscape(body)
}

func gui() {
	var mw *walk.MainWindow
	var cbAccept, cbConnect, cbStartup *walk.CheckBox
	var status *walk.Label
	var tv *walk.TableView
	var logTE *walk.TextEdit
	var btnScan *walk.PushButton
	var cbSort *walk.ComboBox
	model := &netModel{}
	cfg := loadCfg()

	save := func() {
		old := loadCfg()
		c := old
		c.AutoAccept, c.AutoConnect, c.OnStartup = cbAccept.Checked(), cbConnect.Checked(), cbStartup.Checked()
		saveCfg(c)
		if c.OnStartup != old.OnStartup {
			setStartup(c.OnStartup)
		}
	}
	refreshStatus := func() {
		go func() {
			on := online()
			mw.Synchronize(func() {
				if on {
					status.SetText("● מחובר לאינטרנט")
				} else {
					status.SetText("○ אין חיבור לאינטרנט")
				}
			})
		}()
	}
	scanNets := func() {
		btnScan.SetEnabled(false)
		btnScan.SetText("סורק…")
		go func() {
			n := scan()
			sortNets(n, loadCfg().SortMode)
			mw.Synchronize(func() {
				model.items = n
				model.PublishRowsReset()
				btnScan.SetEnabled(true)
				btnScan.SetText("רענון")
			})
		}()
	}
	connectSel := func() {
		i := tv.CurrentIndex()
		if i < 0 || i >= len(model.items) {
			walk.MsgBox(mw, "מאשר WiFi", "בחרו רשת מהרשימה.", walk.MsgBoxIconInformation|walk.MsgBoxRTLReading)
			return
		}
		n := model.items[i]
		if err := connect(n); err != nil {
			walk.MsgBox(mw, "מאשר WiFi", err.Error(), walk.MsgBoxIconWarning|walk.MsgBoxRTLReading)
			return
		}
		logln("חיבור ידני ל-", n.SSID)
		time.AfterFunc(5*time.Second, refreshStatus)
	}

	err := MainWindow{
		AssignTo: &mw,
		Title:    "מאשר WiFi",
		MinSize:  Size{Width: 520, Height: 440},
		Size:     Size{Width: 620, Height: 500},
		// 3.0.1 (#85): בלי RightToLeftLayout/RightToLeftReading בחלון הראשי — ב-lxn/walk הם גרמו
		// ללשוניות ריקות ולעברית הפוכה (שיקוף כפול). Windows מציג עברית נכון גם בלעדיהם;
		// היישור לימין נעשה לכל תווית בנפרד (TextAlignment: AlignFar).
		Layout: VBox{},
		Children: []Widget{
			Composite{
				Layout: HBox{MarginsZero: true},
				Children: []Widget{
					Label{TextAlignment: AlignFar, Text: "מאשר WiFi — אישור אוטומטי של תנאי שימוש ברשתות ציבוריות", Font: Font{PointSize: 11, Bold: true}},
					HSpacer{},
					Label{TextAlignment: AlignFar, AssignTo: &status, Text: "…"},
				},
			},
			TabWidget{
				Pages: []TabPage{
					{
						Title:  "הגדרות",
						Layout: VBox{},
						Children: []Widget{
							CheckBox{AssignTo: &cbAccept, Text: "אישור אוטומטי של דף תנאי השימוש (רכבת, אוטובוס, מוסדות)", Checked: cfg.AutoAccept, OnClicked: func() { save() }},
							Label{TextAlignment: AlignFar, Text: "    דף שמבקש טלפון, קוד או סיסמה נפתח בדפדפן למילוי ידני."},
							CheckBox{AssignTo: &cbConnect, Text: "חיבור אוטומטי לרשת כשאין חיבור", Checked: cfg.AutoConnect, OnClicked: func() { save() }},
							Label{TextAlignment: AlignFar, Text: "    קודם רשת ששמורה כבר ב-Windows, אחר כך הרשת הפתוחה החזקה ביותר."},
							CheckBox{AssignTo: &cbStartup, Text: "בדיקה גם בכניסה ל-Windows", Checked: cfg.OnStartup, OnClicked: func() { save() }},
							VSpacer{Size: 8},
							Composite{
								Layout: HBox{MarginsZero: true},
								Children: []Widget{
									PushButton{Text: "בדיקה ואישור עכשיו", OnClicked: func() {
										go func() { check(true); mw.Synchronize(func() { logTE.SetText(readLog()) }); refreshStatus() }()
									}},
									HSpacer{},
								},
							},
							VSpacer{},
						},
					},
					{
						Title:  "רשתות זמינות",
						Layout: VBox{},
						Children: []Widget{
							Composite{
								Layout: HBox{MarginsZero: true},
								Children: []Widget{
									Label{Text: "מיון:"},
									ComboBox{AssignTo: &cbSort, Model: sortModes, CurrentIndex: cfg.SortMode, OnCurrentIndexChanged: func() {
										c := loadCfg()
										c.SortMode = cbSort.CurrentIndex()
										saveCfg(c)
										sortNets(model.items, c.SortMode)
										model.PublishRowsReset()
									}},
									HSpacer{},
								},
							},
							TableView{
								AssignTo:         &tv,
								Model:            model,
								AlternatingRowBG: true,
								Columns: []TableViewColumn{
									{Title: "רשת", Width: 260},
									{Title: "אות", Width: 70},
									{Title: "סוג", Width: 160},
								},
								OnItemActivated: connectSel,
							},
							Composite{
								Layout: HBox{MarginsZero: true},
								Children: []Widget{
									PushButton{AssignTo: &btnScan, Text: "רענון", OnClicked: scanNets},
									PushButton{Text: "התחברות לרשת שנבחרה", OnClicked: connectSel},
									HSpacer{},
								},
							},
							Label{TextAlignment: AlignFar, Text: "אפשר להתחבר מכאן לרשת פתוחה או לרשת ששמורה כבר במחשב. לרשת מוגנת חדשה מתחברים דרך Windows."},
						},
					},
					{
						Title:  "יומן",
						Layout: VBox{},
						Children: []Widget{
							TextEdit{AssignTo: &logTE, ReadOnly: true, VScroll: true},
							Composite{
								Layout: HBox{MarginsZero: true},
								Children: []Widget{
									PushButton{Text: "רענון", OnClicked: func() { logTE.SetText(readLog()) }},
									PushButton{Text: "פתיחת התיקייה", OnClicked: func() { exec.Command("explorer", dir).Start() }},
									HSpacer{},
								},
							},
						},
					},
					{
						Title:  "אודות",
						Layout: VBox{},
						Children: []Widget{
							Label{TextAlignment: AlignFar, Text: "מאשר WiFi " + version + map[bool]string{true: " (גרסה ניידת)", false: ""}[portable], Font: Font{PointSize: 11, Bold: true}},
							Label{TextAlignment: AlignFar, Text: "בכל התחברות לרשת Windows מריץ את התוכנה ברקע. אם הרשת מפנה לדף תנאי שימוש,\nהיא מסמנת את תיבות הסימון ושולחת את הטופס, כמו לחיצה ידנית על ״מאשר״."},
							Label{TextAlignment: AlignFar, Text: "התוכנה אינה מפצחת רשתות, אינה קוראת סיסמאות ואינה שולחת מידע לשום מקום."},
							GroupBox{Title: "הסרת אחריות", Layout: VBox{}, Children: []Widget{Label{TextAlignment: AlignFar, Text: disclaimer}}},
							LinkLabel{Text: `קוד מקור ועדכונים: <a id="r" href="` + repoURL + `">GitHub</a>`, OnLinkActivated: func(l *walk.LinkLabelLink) { openBrowser(l.URL()) }},
							VSpacer{Size: 8},
							Composite{
								Layout: HBox{MarginsZero: true},
								Children: []Widget{
									PushButton{Text: "שליחת פנייה / דיווח…", OnClicked: func() { openBrowser(feedbackURL()) }},
									PushButton{Text: "הסרת התוכנה…", OnClicked: func() {
										if walk.MsgBox(mw, "מאשר WiFi", "להסיר את מאשר ה-WiFi מהמחשב?", walk.MsgBoxYesNo|walk.MsgBoxIconQuestion|walk.MsgBoxRTLReading) != walk.DlgCmdYes {
											return
										}
										self, _ := os.Executable()
										if u := filepath.Join(filepath.Dir(self), "uninstall.exe"); fileExists(u) {
											exec.Command(u).Start()
										} else {
											uninstall(false)
										}
										mw.Close()
									}},
									HSpacer{},
								},
							},
							VSpacer{},
							Label{TextAlignment: AlignFar, Text: "חד בדרא"},
						},
					},
				},
			},
		},
	}.Create()
	if err != nil {
		msg("לא הצלחתי לפתוח את החלון: " + err.Error())
		return
	}
	// 3.1.0 (#95): אישור הסרת האחריות בפתיחה הראשונה; מי שלא מאשר — החלון נסגר
	if !cfg.DisclaimerOK {
		if walk.MsgBox(mw, "מאשר WiFi — הסרת אחריות", disclaimer+"\n\nלהמשיך ולהשתמש בתוכנה?", walk.MsgBoxYesNo|walk.MsgBoxIconInformation|walk.MsgBoxRTLReading) != walk.DlgCmdYes {
			mw.Close()
			return
		}
		c := loadCfg()
		c.DisclaimerOK = true
		saveCfg(c)
	}
	logTE.SetText(readLog())
	refreshStatus()
	scanNets()
	mw.Run()
}
