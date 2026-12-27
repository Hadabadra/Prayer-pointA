/* אברך — פתיחה מהירה: קיצור דרך בשולחן העבודה, מאקרו לוורד, והקובץ העצמאי שארוז בתוך התוסף (וגם להפך).
   pack/file.js נוצר בשחרור (tools/bundle.py): window.AVRECH_FILE = { name, gz: base64 } */
'use strict';

var LN = (function () {
  var LINK = 'otzaria://open/plugin/com.otzaria.kollel-tracker', alone = !!window.AVRECH_STANDALONE;
  var MACRO = ['Sub OpenAvrech()', "    ' Opens the plugin inside Otzaria", '    CreateObject("WScript.Shell").Run "' + LINK + '"', 'End Sub', '', 'Sub OpenAvrechFile()', "    ' Opens the standalone file. The first run asks where it is", '    Dim p As String', '    p = GetSetting("Avrech", "Word", "File", "")', '    If p <> "" Then If Not CreateObject("Scripting.FileSystemObject").FileExists(p) Then p = ""', '    If p = "" Then', '        With Application.FileDialog(3)', '            .Title = "Avrech (html)"', '            If .Show = 0 Then Exit Sub', '            p = .SelectedItems(1)', '        End With', '        SaveSetting "Avrech", "Word", "File", p', '    End If', '    CreateObject("WScript.Shell").Run Chr(34) & p & Chr(34)', 'End Sub', ''].join('\r\n');
  function html() {
    return '<section class="a-card" id="ab-open"><h3>פתיחה מהירה</h3>' + (alone ? '' : '<p class="f-src"><button type="button" class="a-btn" data-ln="desk">קיצור דרך בשולחן העבודה</button> <button type="button" class="a-btn" data-ln="menu">קיצור דרך בתפריט ״התחל״</button></p>') +
      '<details id="ab-word"><summary><b>מאקרו לוורד</b></summary><p>שתי פקודות: <span class="ltr">OpenAvrech</span> פותחת את התוסף באוצריא, ו־<span class="ltr">OpenAvrechFile</span> פותחת את הקובץ העצמאי (בפעם הראשונה בוחרים היכן הוא).</p><ol><li>בוורד לוחצים <span class="ltr">Alt+F11</span>, ובחלון שנפתח בוחרים <span class="ltr">Normal</span>, ואז בתפריט <span class="ltr">Insert</span> את <span class="ltr">Module</span>.</li><li>מדביקים את הקוד, שומרים וסוגרים.</li><li>בוורד: קובץ ← אפשרויות ← סרגל הכלים לגישה מהירה ← פקודות מאקרו, ומוסיפים את הפקודה כלחצן.</li></ol><p><button type="button" class="a-btn is-s" data-ln="macro">העתקת הקוד</button></p><textarea class="ltr ch-tx" rows="8" readonly aria-label="קוד המאקרו">' + A.esc(MACRO) + '</textarea></details>' +
      '<p class="f-src">' + (alone ? '<button type="button" class="a-btn" data-ln="plug">שמירת התוסף לאוצריא מתוך הקובץ הזה</button>' : '<button type="button" class="a-btn" data-ln="file">שמירת הקובץ העצמאי במחשב</button>') + '</p><p class="muted">' + (alone ? 'התוסף ארוז בתוך הקובץ הזה, ואין צורך בהורדה.' : 'הקובץ ארוז בתוך התוסף, ונפתח בכל דפדפן גם בלי אוצריא ובלי אינטרנט.') + ' הנתונים של התוסף ושל הקובץ נפרדים. מעבירים ביניהם בגיבוי: הגדרות ← גיבוי.</p></section>';
  }
  function load() { return new Promise(function (res) { if (window.AVRECH_FILE) return res(window.AVRECH_FILE); if (alone) return res(null); var s = document.createElement('script'); s.src = 'pack/file.js'; s.onload = function () { res(window.AVRECH_FILE || null); }; s.onerror = function () { res(null); }; document.head.appendChild(s); }); }
  async function bytes(f) { var b = await (await fetch('data:application/octet-stream;base64,' + f.gz)).blob(); return f.raw ? b : new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob(); }
  async function out() {
    var f = await load(), ext = alone ? 'otzplugin' : 'html', b; try { if (!f) throw 0; b = await bytes(f); } catch (e) { return A.openUrl(A.REL + (alone ? 'kollel.otzplugin' : 'kollel-standalone.html')); }
    if (alone || !FL.can()) { EX.save(f.name, b); return; } var w = await FL.write('אברך', ext, b, null, 'היכן לשמור את הקובץ העצמאי'); A.toast(w ? 'נשמר: ' + w.name + '. לחיצה כפולה עליו פותחת אותו בדפדפן' : 'הקובץ לא נשמר', w ? 'ok' : 'error');
  }
  async function click(e) {
    var b = e.target.closest('[data-ln]'); if (!b) return false; var a = b.dataset.ln;
    if (a === 'macro') A.toast((await A.copy(MACRO)) ? 'הקוד הועתק. מדביקים אותו בוורד' : 'ההעתקה לא הצליחה', 'ok'); else if (a === 'file' || a === 'plug') await out();
    else { var r = await A.raw('shortcut.create', { label: 'אברך', location: a === 'desk' ? 'desktop' : 'startMenu' }); A.toast(r.ok ? 'קיצור הדרך נוצר' : 'אוצריא לא יצרה קיצור דרך. ייתכן שצריך לאשר את ההרשאה בהגדרות התוסף, או לעדכן את אוצריא', r.ok ? 'ok' : 'error'); } return true;
  }
  return { html: html, click: click, MACRO: MACRO };
})();
