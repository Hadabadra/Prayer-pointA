"""בונה את התוסף לוורד: tools/word/avrech.dotm, ואותו קובץ ב-src/js/word.js — כפתור ״אברך״ בלשונית ״בית״.
  npm i cfb && python3 tools/word/build.py      (cfb: כתיבת מכל OLE, רק בזמן הבנייה)
vbaProject.bin נכתב לפי MS-OVBA, בלי קוד מהודר: וורד מהדר מהמקור בפתיחה הראשונה."""
import io, json, os, struct, subprocess, zipfile
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]; LINK = 'otzaria://open/plugin/com.otzaria.kollel-tracker'
A1 = f'''Attribute VB_Name = "AvMain"
Option Explicit

Public Sub AvrechRibbon(control As IRibbonControl)
    If control.ID = "avFile" Then AvrechFile Else AvrechOpen
End Sub

Public Sub AvrechOpen()
    AvrechLink "{LINK}"
End Sub

Public Sub AvrechFile()
    Dim p As String
    p = GetSetting("Avrech", "Word", "File", "")
    If p <> "" Then
        If Not CreateObject("Scripting.FileSystemObject").FileExists(p) Then p = ""
    End If
    If p = "" Then
        With Application.FileDialog(3)
            .Title = "Avrech (html)"
            If .Show = 0 Then Exit Sub
            p = .SelectedItems(1)
        End With
        SaveSetting "Avrech", "Word", "File", p
    End If
    AvrechLink p
End Sub

Private Sub AvrechLink(ByVal u As String)
    On Error Resume Next
    CreateObject("Shell.Application").ShellExecute u
    If Err.Number = 0 Then Exit Sub
    Err.Clear
    CreateObject("WScript.Shell").Run Chr(34) & u & Chr(34)
    If Err.Number = 0 Then Exit Sub
    Err.Clear
    If Documents.Count = 0 Then Documents.Add
    ActiveDocument.FollowHyperlink u
    If Err.Number <> 0 Then MsgBox "Windows blocked the link: " & Err.Description, vbExclamation, "Avrech"
End Sub
'''
DOC = '''Attribute VB_Name = "ThisDocument"
Attribute VB_Base = "0{00020906-0000-0000-C000-000000000046}"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = True
Attribute VB_Exposed = True
Attribute VB_TemplateDerived = False
Attribute VB_Customizable = True
'''
MODS = [('ThisDocument', DOC, 0x22), ('AvMain', A1, 0x21)]
enc = lambda s: s.replace('\r\n', '\n').replace('\n', '\r\n').encode('cp1255')

def compress(d):
    """MS-OVBA 2.4.1, תווים בלבד: מספיק למקטע אחד (עד 3,600 בתים)"""
    assert len(d) <= 3600, len(d); b = b''.join(b'\0' + d[i:i + 8] for i in range(0, len(d), 8))
    return b'\x01' + struct.pack('<H', (len(b) + 2 - 3) | 0xB000) + b
def rec(i, d): return struct.pack('<HI', i, len(d)) + d
def dirs():
    n = b'AvrechAddin'  # שם הפרויקט חייב להיות שונה משם המודול: VBA דוחה שם כפול, וזו סיבה אפשרית לכך שהכפתור לא הגיב
    o = rec(1, struct.pack('<I', 1)) + rec(2, struct.pack('<I', 0x409)) + rec(0x14, struct.pack('<I', 0x409)) + rec(3, struct.pack('<H', 1255)) + rec(4, n)
    o += rec(5, b'') + rec(0x40, b'') + rec(6, b'') + rec(0x3D, b'') + rec(7, b'\0' * 4) + rec(8, b'\0' * 4) + struct.pack('<HIIH', 9, 4, 1, 1) + rec(0xC, b'') + rec(0x3C, b'')
    for nm, lib in (('stdole', r'*\G{00020430-0000-0000-C000-000000000046}#2.0#0#C:\Windows\System32\stdole2.tlb#OLE Automation'), ('Office', r'*\G{2DF8D04C-5BFA-101B-BDE5-00AA0044DE52}#2.0#0#C:\Program Files\Common Files\Microsoft Shared\OFFICE16\MSO.DLL#Microsoft Office 16.0 Object Library')):
        l = lib.encode('cp1255'); o += rec(0x16, nm.encode()) + rec(0x3E, nm.encode('utf-16-le')) + rec(0xD, struct.pack('<I', len(l)) + l + b'\0' * 6)
    o += rec(0xF, struct.pack('<H', len(MODS))) + rec(0x13, b'\xff\xff')
    for m, _, t in MODS:
        a, u = m.encode(), m.encode('utf-16-le'); o += rec(0x19, a) + rec(0x47, u) + rec(0x1A, a) + rec(0x32, u) + rec(0x1C, b'') + rec(0x48, b'') + rec(0x31, b'\0' * 4) + rec(0x1E, b'\0' * 4) + rec(0x2C, b'\xff\xff') + rec(t, b'') + rec(0x2B, b'')
    return o + rec(0x10, b'')
ID = '{6F1C2A54-3B7E-4D0A-9C41-5E2B8D7A1F36}'
def protect(data, seed):
    """MS-OVBA 2.4.3.2"""
    key = sum(ID.encode()) & 255; o = [seed, seed ^ 2, seed ^ key]; u, e1, e2 = key, o[2], o[1]
    for v in [7] * ((seed & 6) // 2) + list(struct.pack('<I', len(data))) + list(data):
        c = v ^ ((e2 + u) & 255); o.append(c); e2, e1, u = e1, c, v
    return ''.join('%02X' % x for x in o)
PROJ = f'''ID="{ID}"
Document=ThisDocument/&H00000000
Module=AvMain
Name="AvrechAddin"
HelpContextID="0"
VersionCompatible32="393222000"
CMG="{protect(bytes(4), 0x1A)}"
DPB="{protect(bytes(1), 0x34)}"
GC="{protect(bytes([255]), 0x4E)}"

[Host Extender Info]
&H00000001={{3832D640-CF90-11CF-8E43-00A0C911005A}};VBE;&H00000000

[Workspace]
ThisDocument=0, 0, 0, 0, C
AvMain=0, 0, 0, 0, C
'''
st = {'/VBA/dir': compress(dirs()), '/VBA/_VBA_PROJECT': bytes([0xCC, 0x61, 0xFF, 0xFF, 0, 0, 0]), '/PROJECT': enc(PROJ), '/PROJECTwm': b''.join(m.encode() + b'\0' + m.encode('utf-16-le') + b'\0\0' for m, _, _ in MODS) + b'\0\0'}
for m, s, _ in MODS: st['/VBA/' + m] = compress(enc(s))
js = "const fs=require('fs'),P=require.resolve('cfb');const m={exports:{}};new Function('module','exports','require',fs.readFileSync(P,'utf8').replace(/seed_cfb\\(cfb\\);/g,''))(m,m.exports,require);const C=m.exports,i=JSON.parse(require('fs').readFileSync(0));const c=C.utils.cfb_new();for(const k in i)C.utils.cfb_add(c,k,Buffer.from(i[k],'hex'));process.stdout.write(C.write(c,{type:'buffer',fileType:'cfb'}))"
vba = subprocess.run(['node', '-e', js], input=json.dumps({k: v.hex() for k, v in st.items()}).encode(), stdout=subprocess.PIPE, check=True).stdout
im = io.BytesIO(); Image.open(R / 'src/icon/icon.png').convert('RGBA').resize((64, 64), Image.LANCZOS).save(im, 'PNG')
X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'; M = 'http://schemas.openxmlformats.org/'; MS = 'http://schemas.microsoft.com/office/'
ui = X + f'''<customUI xmlns="{MS}2009/07/customui"><ribbon><tabs><tab idMso="TabHome"><group id="avGroup" label="אברך"><button id="avOpen" size="large" label="אברך" screentip="פתיחת ״אברך״ באוצריא" supertip="התוסף ״אברך״ נפתח בתוך אוצריא." image="avrech" onAction="AvrechRibbon"/><button id="avFile" label="הקובץ העצמאי" screentip="פתיחת ״אברך״ כקובץ, בלי אוצריא" supertip="בפעם הראשונה בוחרים היכן הקובץ נמצא." imageMso="FileOpen" onAction="AvrechRibbon"/></group></tab></tabs></ribbon></customUI>'''
F = {'[Content_Types].xml': X + f'<Types xmlns="{M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="bin" ContentType="application/vnd.ms-office.vbaProject"/><Override PartName="/word/document.xml" ContentType="application/vnd.ms-word.template.macroEnabledTemplate.main+xml"/></Types>',
     '_rels/.rels': X + f'<Relationships xmlns="{M}package/2006/relationships"><Relationship Id="rId1" Type="{M}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="{MS}2007/relationships/ui/extensibility" Target="customUI/customUI14.xml"/></Relationships>',
     'word/document.xml': X + f'<w:document xmlns:w="{M}wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:bidi/></w:pPr></w:p><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>',
     'word/_rels/document.xml.rels': X + f'<Relationships xmlns="{M}package/2006/relationships"><Relationship Id="rId1" Type="{MS}2006/relationships/vbaProject" Target="vbaProject.bin"/></Relationships>',
     'word/vbaProject.bin': vba, 'customUI/customUI14.xml': ui, 'customUI/_rels/customUI14.xml.rels': X + f'<Relationships xmlns="{M}package/2006/relationships"><Relationship Id="avrech" Type="{M}officeDocument/2006/relationships/image" Target="images/avrech.png"/></Relationships>', 'customUI/images/avrech.png': im.getvalue()}
out = R / 'tools/word/avrech.dotm'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for n, d in F.items(): i = zipfile.ZipInfo(n, (2026, 12, 30, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; z.writestr(i, d)
import base64
(R / 'src/js/word.js').write_text('/* נוצר ב-tools/word/build.py: התבנית לוורד, avrech.dotm */\nwindow.AVRECH_DOTM = \'' + base64.b64encode(out.read_bytes()).decode() + "';\n", encoding='utf-8')
print(out, out.stat().st_size)
