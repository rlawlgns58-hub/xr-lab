/**
 * 실험 기록함: XR 과학 실험실에서 [제출]을 누르면 모둠의 실험 과정 기록을 구글 문서로 만들어 저장한다.
 * 이 스프레드시트에 붙여서 쓴다. 학생 이름은 이 시트의 '모둠 명단'에만 있고 실험실 쪽으로는 보내지 않는다.
 *
 * 처음 쓸 때: 배포(웹 앱, 실행: 나, 액세스: 모든 사용자) → 시트 새로고침 → 메뉴 [실험 기록함] → [1. 처음 설정]
 */

const LAB = 'https://rlawlgns58-hub.github.io/xr-lab/';
const FOLDER = '가상 실험 과정 기록';
const TAB = { roster: '모둠 명단', list: '제출 목록', person: '학생별 기록', link: '기기 연결' };
const HEAD = {
  roster: ['반', '모둠', '학번', '이름'],
  list: ['제출 시각', '반', '모둠', '실험', '단계', '미션', '모둠원', '문서', '제출 번호'],
  person: ['제출 시각', '반', '모둠', '학번', '이름', '실험', '참여', '내가 한 일·배운 점', '문서'],
};
const DAY_MAX = 400; // 하루에 받는 제출 수. 잘못된 기기가 끝없이 보내는 것을 막는다.
const BODY_MAX = 6 * 1024 * 1024;
const GREEN = '#0b5c4c';

/* ---------- 메뉴와 설정 ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('실험 기록함')
    .addItem('1. 처음 설정', 'setup')
    .addItem('2. 연결 시험', 'testLink')
    .addItem('3. 기기 연결 주소 보기', 'showLink')
    .addSeparator()
    .addItem('웹 앱 주소 직접 넣기', 'askUrl')
    .addItem('연결 주소 새로 만들기 (예전 주소 끊기)', 'renewKey')
    .addToUi();
}

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  props.setProperty('book', book.getId());
  if (!props.getProperty('key')) props.setProperty('key', newKey_());
  const fresh = !book.getSheetByName(TAB.roster);
  ['roster', 'list', 'person'].forEach((k) => tab_(book, k));
  if (fresh) {
    const s = book.getSheetByName(TAB.roster);
    s.getRange(2, 1, 4, 4).setNumberFormat('@').setValues([
      ['시험', '1', '00001', '가짜학생1'], ['시험', '1', '00002', '가짜학생2'],
      ['시험', '2', '00003', '가짜학생3'], ['시험', '2', '00004', '가짜학생4'],
    ]);
  }
  rootFolder_();
  writeLink_(book);
  SpreadsheetApp.getUi().alert(webUrl_()
    ? '설정을 마쳤어요. 이어서 메뉴에서 [2. 연결 시험]을 눌러 주세요.'
    : '시트는 준비됐어요. 아직 웹 앱으로 배포하지 않았어요.\n확장 프로그램 → Apps Script → 배포 → 새 배포에서 배포한 뒤 [1. 처음 설정]을 한 번 더 눌러 주세요.\n이미 배포했다면 [웹 앱 주소 직접 넣기]를 눌러 주세요.');
}

function tab_(book, k) {
  let s = book.getSheetByName(TAB[k]);
  if (s) return s;
  s = book.insertSheet(TAB[k]);
  s.getRange(1, 1, 1, HEAD[k].length).setValues([HEAD[k]]).setFontWeight('bold').setBackground('#dff1ec');
  s.setFrozenRows(1);
  // '1-3' 같은 반 이름이 날짜로, 학번 앞의 0이 숫자로 바뀌지 않게 글자로 둔다.
  if (k === 'roster') s.getRange('A:D').setNumberFormat('@');
  if (k === 'list') s.getRange('B:C').setNumberFormat('@');
  if (k === 'person') s.getRange('B:E').setNumberFormat('@');
  return s;
}

function newKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }

/** 배포한 웹 앱 주소. 학교 도메인이 들어간 꼴은 로그인을 요구하므로 도메인을 뺀다. */
function webUrl_() {
  const url = PropertiesService.getScriptProperties().getProperty('url') || ScriptApp.getService().getUrl() || '';
  const m = url.match(/\/s\/([\w-]+)\/exec/);
  return m ? 'https://script.google.com/macros/s/' + m[1] + '/exec' : '';
}

/** 배포했는데도 주소를 찾지 못할 때, 배포 화면에 나온 주소를 붙여 넣는다. */
function askUrl() {
  const ui = SpreadsheetApp.getUi();
  const a = ui.prompt('웹 앱 주소 넣기', '배포를 마친 화면의 웹 앱 URL(/exec로 끝나는 주소)을 붙여 넣어 주세요.', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  const m = a.getResponseText().trim().match(/^https:\/\/script\.google\.com\/.*\/s\/[\w-]+\/exec$/);
  if (!m) { ui.alert('웹 앱 주소가 아니에요. script.google.com으로 시작해 /exec로 끝나는 주소를 넣어 주세요.'); return; }
  PropertiesService.getScriptProperties().setProperty('url', m[0]);
  writeLink_(SpreadsheetApp.getActiveSpreadsheet());
  testLink();
}

function deviceLink_() {
  const u = webUrl_(), k = PropertiesService.getScriptProperties().getProperty('key');
  return u && k ? LAB + 'connect.html#' + Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, k: k })).replace(/=+$/, '') : '';
}

function writeLink_(book) {
  const s = book.getSheetByName(TAB.link) || book.insertSheet(TAB.link), url = deviceLink_();
  s.getRange('A1').setValue('헤드셋의 인터넷 브라우저에서 이 시트를 열고 아래 주소를 한 번 누르세요. 기기마다 처음 한 번만 하면 돼요.');
  if (url) s.getRange('A3').setRichTextValue(linked_('이 기기를 실험 기록함에 연결하기', url)).setFontSize(18);
  else s.getRange('A3').setValue('아직 배포 전이라 주소가 없어요. 배포한 뒤 메뉴에서 [1. 처음 설정]을 다시 눌러 주세요.');
  s.getRange('A5').setValue('이 주소가 있으면 누구나 기록을 보낼 수 있으니 학생에게 알려 주지 마세요. 새어 나가면 메뉴에서 새로 만들 수 있어요.');
}

function showLink() {
  const url = deviceLink_(), ui = SpreadsheetApp.getUi();
  if (!url) { ui.alert('먼저 웹 앱으로 배포하고 [1. 처음 설정]을 눌러 주세요.'); return; }
  writeLink_(SpreadsheetApp.getActiveSpreadsheet());
  const html = '<style>body{font:15px sans-serif;line-height:1.6}textarea{width:100%;height:110px;box-sizing:border-box}</style>'
    + '<p>헤드셋이나 PC의 브라우저에서 이 주소를 한 번 열면 그 기기에서 바로 제출할 수 있어요.</p>'
    + '<textarea readonly onclick="this.select()">' + url + '</textarea>'
    + '<p>헤드셋에서는 이 시트의 [' + TAB.link + '] 탭을 열어 누르는 것이 편해요.</p>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(480).setHeight(300), '기기 연결 주소');
}

function renewKey() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('예전 주소로 연결한 기기는 모두 다시 연결해야 해요. 새로 만들까요?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getScriptProperties().setProperty('key', newKey_());
  showLink();
}

/** 실험실이 하는 것처럼 로그인 없이 불러 본다. 학교 설정이 막으면 여기에서 드러난다. */
function testLink() {
  const ui = SpreadsheetApp.getUi(), u = webUrl_();
  if (!u) { ui.alert('아직 웹 앱으로 배포하지 않았어요.'); return; }
  let ok = false;
  try {
    const r = UrlFetchApp.fetch(u, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true,
      payload: JSON.stringify({ act: 'groups', key: PropertiesService.getScriptProperties().getProperty('key') }) });
    ok = JSON.parse(r.getContentText()).ok === true;
  } catch (e) { /* 로그인 화면이나 오류 화면이 돌아왔다 */ }
  ui.alert(ok ? '잘 연결돼요! 이제 [3. 기기 연결 주소 보기]로 기기를 연결해 주세요.'
    : '로그인 없이는 열리지 않아요.\n\n1) 배포 → 배포 관리에서 액세스 권한이 [모든 사용자]인지 확인해 주세요. [Google 계정이 있는 모든 사용자]는 안 돼요.\n2) [모든 사용자]가 목록에 없으면 학교 구글 관리자가 막아 둔 것이에요. 관리자에게 허용을 요청해 주세요.');
}

/* ---------- 실험실에서 온 요청 ---------- */

function doGet() { return HtmlService.createHtmlOutput('<p style="font:18px sans-serif">실험 기록함이 켜져 있어요.</p>'); }

function doPost(e) {
  let out;
  try { out = handle_(e); } catch (err) {
    console.error(err && err.stack || err);
    out = { ok: false, code: 'error', msg: '문서를 만들지 못했어요. 잠시 뒤 다시 보내 주세요.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(e) {
  const raw = (e && e.postData && e.postData.contents) || '';
  if (!raw || raw.length > BODY_MAX) return { ok: false, code: 'bad', msg: '보낸 기록이 비어 있거나 너무 커요.' };
  let q;
  try { q = JSON.parse(raw); } catch (err) { return { ok: false, code: 'bad', msg: '보낸 기록을 읽지 못했어요.' }; }
  const key = PropertiesService.getScriptProperties().getProperty('key');
  if (!key || !q || q.key !== key) return { ok: false, code: 'key', msg: '연결이 끊긴 기기예요. 선생님께 연결 주소를 다시 받아 주세요.' };
  if (q.act === 'groups') return { ok: true, groups: groups_() };
  if (q.act === 'submit') return submit_(q);
  return { ok: false, code: 'bad', msg: '알 수 없는 요청이에요.' };
}

function book_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('book')); }

function roster_() {
  const s = book_().getSheetByName(TAB.roster), n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, 4).getDisplayValues()
    .map((r) => ({ cls: r[0].trim(), grp: r[1].trim(), no: r[2].trim(), name: r[3].trim() }))
    .filter((r) => r.cls && r.grp);
}

/** 반과 모둠의 이름만 보낸다. 학생 이름과 학번은 보내지 않는다. */
function groups_() {
  const out = [];
  roster_().forEach((r) => {
    let c = out.find((x) => x.cls === r.cls);
    if (!c) out.push(c = { cls: r.cls, grps: [] });
    if (c.grps.indexOf(r.grp) < 0) c.grps.push(r.grp);
  });
  const by = (a, b) => a.localeCompare(b, 'ko', { numeric: true });
  out.forEach((c) => c.grps.sort(by));
  return out.sort((a, b) => by(a.cls, b.cls));
}

function submit_(q) {
  const id = String(q.id || '');
  if (!/^[\w-]{12,64}$/.test(id)) return { ok: false, code: 'bad', msg: '제출 번호가 잘못되었어요.' };
  const r = clean_(q.rec), cls = str_(q.cls, 20), grp = str_(q.grp, 20);
  const members = roster_().filter((m) => m.cls === cls && m.grp === grp);
  if (!members.length) return { ok: false, code: 'group', msg: '명단에 없는 모둠이에요. 반과 모둠을 다시 골라 주세요.' };

  // 같은 기록을 두 번 보내도 문서는 하나만 만든다.
  const cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
  const day = 'n' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
  const early = locked_(() => {
    const list = book_().getSheetByName(TAB.list);
    if (list.getLastRow() > 1 && list.getRange(2, 9, list.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext()) return { ok: true, again: true };
    if (cache.get(id)) return { ok: false, code: 'wait', msg: '앞에서 보낸 기록을 저장하는 중이에요. 잠시 뒤 다시 확인해 주세요.' };
    const n = +props.getProperty(day) || 0;
    if (n >= DAY_MAX) return { ok: false, code: 'full', msg: '오늘 받을 수 있는 기록 수를 넘었어요. 선생님께 알려 주세요.' };
    if (!n) props.getKeys().filter((k) => /^n\d{8}$/.test(k)).forEach((k) => props.deleteProperty(k));
    props.setProperty(day, String(n + 1));
    cache.put(id, '1', 400);
    return null;
  });
  if (early) return early;

  let docId = null;
  try {
    const now = new Date(), when = Utilities.formatDate(now, 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
    const title = [when.slice(0, 10), cls + '반', grp + '모둠', r.name].join(' ');
    const doc = DocumentApp.create(title.replace(/반반 /, '반 ').replace(/모둠모둠 /, '모둠 '));
    docId = doc.getId();
    fillDoc_(doc, r, { cls: cls, grp: grp, when: when, members: members });
    doc.saveAndClose();
    DriveApp.getFileById(docId).moveTo(groupFolder_(cls, grp));
    const url = 'https://docs.google.com/document/d/' + docId + '/edit';
    const names = members.map((m) => m.name || m.no).join(', ');
    locked_(() => {
      const book = book_(), list = book.getSheetByName(TAB.list), per = book.getSheetByName(TAB.person);
      const done = r.steps.filter((s) => s[0]).length + '/' + r.steps.length;
      put_(per, members.map((m) => [when, cls, grp, m.no, m.name, r.name, '참여', '', url]));
      put_(list, [[when, cls, grp, r.name, r.level, done, names, url, id]]);
    });
    return { ok: true };
  } catch (err) {
    if (docId) try { DriveApp.getFileById(docId).setTrashed(true); } catch (x) { /* 남아 있어도 다시 보내면 새로 만든다 */ }
    cache.remove(id);
    throw err;
  }
}

function locked_(f) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { const v = f(); SpreadsheetApp.flush(); return v; } finally { lock.releaseLock(); }
}

/** 표에 글자 그대로 적는다. '='로 시작하는 글이 수식으로 실행되지 않게 한다. */
function put_(sheet, rows) {
  const at = sheet.getLastRow() + 1, need = at + rows.length - 1 - sheet.getMaxRows();
  if (need > 0) sheet.insertRowsAfter(sheet.getMaxRows(), need + 200);
  sheet.getRange(at, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
  const col = rows[0].findIndex((v) => /^https:/.test(v)) + 1;
  if (col) sheet.getRange(at, col, rows.length, 1).setRichTextValues(rows.map((x) => [linked_('문서 열기', x[col - 1])]));
}

function linked_(text, url) { return SpreadsheetApp.newRichTextValue().setText(text).setLinkUrl(url).build(); }

/* ---------- 기록 정리 ---------- */

function str_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').slice(0, n).trim(); }
function arr_(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }
function png_(v) { const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(v || '')); return m ? { type: 'image/' + m[1], b64: m[2] } : null; }

/** 밖에서 온 값이라 모양과 길이를 정해 둔 것만 쓴다. */
function clean_(o) {
  o = o && typeof o === 'object' ? o : {};
  return {
    name: str_(o.name, 60) || '가상 실험', level: str_(o.level, 20), cond: str_(o.cond, 300),
    pred: str_(o.pred, 1500), obs: str_(o.obs, 3000), learn: str_(o.learn, 3000),
    steps: arr_(o.steps, 20).map((s) => [s && s[0] ? 1 : 0, str_(s && s[1], 200)]).filter((s) => s[1]),
    cols: arr_(o.cols, 10).map((c) => str_(c, 60)),
    rows: arr_(o.rows, 60).map((r) => arr_(r, 10).map((c) => str_(c, 200))),
    concl: arr_(o.concl, 12).map((l) => arr_(l, 30).map((p) => typeof p === 'string' ? { t: str1_(p) } : { t: str1_(p && p[0]) || '(빈칸)', a: p && p[1] === 1 ? 1 : 0 })),
    graph: png_(o.graph), graphTitle: str_(o.graphTitle, 80),
    photos: arr_(o.photos, 8).map((p) => ({ img: png_(p && p.img), cap: str_(p && p.cap, 300) })).filter((p) => p.img),
  };
}
/** 문장 조각은 앞뒤 빈칸을 남긴다. */
function str1_(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, 300); }

/* ---------- 문서 만들기 ---------- */

function fillDoc_(doc, r, who) {
  const b = doc.getBody(), P = DocumentApp.ParagraphHeading, A = DocumentApp.Attribute;
  b.setMarginTop(48).setMarginBottom(48).setMarginLeft(54).setMarginRight(54);
  const base = {}; base[A.FONT_FAMILY] = 'Noto Sans KR'; base[A.FONT_SIZE] = 10.5; b.setAttributes(base);
  const h = (t) => b.appendParagraph(t).setHeading(P.HEADING2).editAsText().setFontFamily('Noto Sans KR').setFontSize(13).setBold(true).setForegroundColor(GREEN);
  const p = (t) => { const x = b.appendParagraph(t).setHeading(P.NORMAL); x.editAsText().setBold(false).setFontSize(10.5).setForegroundColor('#13201c'); return x; };
  const blank = '(적은 내용이 없어요)';
  let no = 0;

  const t0 = b.getChild(0).asParagraph();
  t0.setText(r.name + ' 실험 과정 기록').setHeading(P.TITLE).editAsText().setFontFamily('Noto Sans KR').setFontSize(20).setBold(true).setForegroundColor('#13201c');
  const names = who.members.map((m) => [m.no, m.name].filter(String).join(' ')).join(', ');
  const info = [['반 · 모둠', who.cls + ' · ' + who.grp], ['모둠원', names], ['제출 시각', who.when], ['단계', r.level || '-']];
  if (r.cond) info.push(['실험 조건', r.cond]);
  const it = b.appendTable(info.map((x) => x.map((v) => v || '-')));
  it.setBorderColor('#cbd5d1').setColumnWidth(0, 90);
  for (let i = 0; i < info.length; i++) cell_(it.getCell(i, 0), true);
  for (let i = 0; i < info.length; i++) cell_(it.getCell(i, 1), false);

  h(++no + '. 실험 전 예상'); p(r.pred || blank);
  h(++no + '. 실험 과정');
  r.steps.forEach((s) => p((s[0] ? '✓ ' : '□ ') + s[1]));
  if (!r.steps.length) p(blank);
  r.photos.forEach((f, i) => {
    picture_(b, f.img, 300);
    const c = p('사진 ' + (i + 1) + (f.cap ? '. ' + f.cap : '')); c.setAlignment(DocumentApp.HorizontalAlignment.CENTER); c.editAsText().setFontSize(9).setForegroundColor('#56635f');
  });

  h(++no + '. 실험 결과');
  const w = r.cols.length;
  if (w && r.rows.length) {
    const fill = (row) => r.cols.map((c, i) => row[i] || ' ');
    const t = b.appendTable([r.cols.map((c) => c || ' ')].concat(r.rows.map(fill)));
    t.setBorderColor('#cbd5d1');
    for (let i = 0; i < w; i++) cell_(t.getCell(0, i), true);
    t.editAsText().setFontSize(9.5);
  } else p('기록된 측정값이 없어요.');
  if (r.graph) {
    if (r.graphTitle) p(r.graphTitle).editAsText().setBold(true);
    picture_(b, r.graph, 430);
  }

  h(++no + '. 관찰한 내용'); p(r.obs || blank);
  h(++no + '. 결론');
  if (!r.concl.length) p(blank);
  r.concl.forEach((l) => {
    const x = p(l.map((s) => s.t).join('') || ' '), tx = x.editAsText();
    let at = 0;
    l.forEach((s) => {
      const end = at + s.t.length - 1;
      if (s.a != null && end >= at) tx.setBold(at, end, true).setUnderline(at, end, true).setForegroundColor(at, end, s.a ? '#0e7a66' : '#b23a28');
      at = end + 1;
    });
  });
  h(++no + '. 알게 된 점'); p(r.learn || blank);
}

function cell_(c, head) {
  c.setPaddingTop(3).setPaddingBottom(3);
  if (head) c.setBackgroundColor('#edf2f0');
  c.editAsText().setBold(head).setFontSize(10);
}

/** 그림 하나가 잘못되어도 나머지 기록은 남긴다. */
function picture_(b, img, width) {
  try {
    const par = b.appendParagraph(''), im = par.appendInlineImage(Utilities.newBlob(Utilities.base64Decode(img.b64), img.type, 'image'));
    const k = width / im.getWidth(); im.setHeight(Math.round(im.getHeight() * k)).setWidth(width);
    par.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  } catch (e) { console.warn('image', e); }
}

/* ---------- 폴더 ---------- */

function rootFolder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('folder');
  if (id) try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* 지워졌으면 새로 만든다 */ }
  const f = DriveApp.createFolder(FOLDER);
  props.setProperty('folder', f.getId());
  return f;
}

function groupFolder_(cls, grp) {
  return locked_(() => [cls + '반', grp + '모둠'].reduce((dir, n) => {
    const name = n.replace(/반반$/, '반').replace(/모둠모둠$/, '모둠'), it = dir.getFoldersByName(name);
    return it.hasNext() ? it.next() : dir.createFolder(name);
  }, rootFolder_()));
}
