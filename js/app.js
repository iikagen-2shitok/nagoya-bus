'use strict';
{
const TOP = 5; // 近い順などの一覧に出す数
const $ = s => document.querySelector(s), app = $('#app'), C = Core;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// {漢字|かんじ} と書くと ふりがなが付く
const rb = (t, y) => y ? `<ruby${t.length < 8 && y.length < 16 ? ' class="k"' : ''}>${esc(t)}<rt aria-hidden="true">${esc(y)}</rt></ruby>` : esc(t);
const strip = s => s.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1'), miss = new Set();
// 選んだことばに直す。見つからない文は日本語のまま
function tr(s) {
  if (lang === 'ja') return s;
  const [, a, m, b] = s.match(/^(\s*)([\s\S]*?)(\s*)$/), v = I18N[lang][strip(m)];
  if (v === undefined) { if (lang !== 'nagoya') miss.add(strip(m)); return s; }
  return a + v + b;
}
const J = s => tr(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, (_, t, y) => rb(t, y));
const P = s => strip(tr(s)); // ふりがなのタグが使えないところ（通知・図・読み上げ）
const F = (s, ...a) => J(s).replace(/%([12])/g, (_, n) => a[n - 1]);
const seg = l => l.map(([t, y]) => isJa() ? (t === '経由' ? '<wbr>' : '') + rb(t, y) : esc(t)).join('');
const isJa = () => lang === 'ja' || lang === 'nagoya';
const kana = l => l.map(([t, y]) => y || t).join('');
const sub = (l, e) => isJa() ? seg(l) : `${esc(l.map(x => x[0]).join(''))} <small class="yo">${esc(e)}</small>`;
const zhHead = e => e.replace(/via /, lang === 'zht' ? '經 ' : '经 ').replace('Counterclockwise Route', lang === 'zht' ? '逆時針' : '逆时针').replace('Clockwise Route', lang === 'zht' ? '順時針' : '顺时针');
const koHead = l => { const g = l.map(([t, y]) => t === '経由' ? ' 경유' : t === '右' ? '시계 방향' : t === '左' ? '반시계 방향' : t === 'まわり' ? '' : y || t); return g.map(x => /[가-힣]/.test(x) ? x : Hangul.conv(x.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)))).join(''); };
const store = { get(k, d) { try { const v = localStorage.getItem('nbn.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('nbn.' + k, JSON.stringify(v)); } catch (e) {} },
  // 一覧。こわれていたら からにする（こわれた記録のせいで アプリが開かなくなるのを ふせぐ）
  list(k, ok) { const v = this.get(k, []); return Array.isArray(v) ? v.filter(ok) : []; } };
const isName = x => typeof x === 'string';
let lang = store.get('lang', 'ja'); if (!LANGS.some(l => l[0] === lang)) lang = 'ja';
let D, shops, stack = [{ p: 'home' }], furi = !!store.get('furi', true), place = null, locating = false, locFail = false;
let favs = [], marks = [], alarms = store.list('alarms', a => a && a.id > 0 && a.time > 0 && a.end > 0 && isName(a.stop) && isName(a.t)), ride = null;
// 今の時刻。スマホの時計が よその国の時間でも、日本の時刻にする
const now = () => { const d = window.__now ? new Date(window.__now) : new Date(), z = d.getTimezoneOffset() + 540; return z ? new Date(d.getTime() + z * 60000) : d; };
const cur = () => stack[stack.length - 1];
const byName = n => D.stops.findIndex(s => s[0] === n);
const stopN = i => { const s = D.stops[i]; return sub(s[1], lang === 'ko' ? Hangul.conv(s[2]) : s[3]); };
const headN = i => { const h = D.heads[i]; return sub(h[1], lang === 'ko' ? koHead(h[1]) : lang === 'en' ? h[2] : zhHead(h[2])); };
const routeN = i => { const r = D.routes[i]; return !isJa() && !/[一-龥]/.test(r[0]) ? esc(r[0] === 'ゆとりーとライン' || r[0] === 'メーグル' ? r[3] : r[0]) : sub(r[1], lang === 'ko' ? koHead(r[1]) : r[3]); };
const mins = d => { const n = now(); return d.t - (n.getHours() * 60 + n.getMinutes()); };
const ato = m => m <= 0 ? J('まもなく') : m < 60 ? F('あと%1{分|ふん}', m) : m % 60 ? F('あと%1{時間|じかん}%2{分|ふん}', Math.floor(m / 60), m % 60) : F('あと%1{時間|じかん}', m / 60);
const poleCode = p => D.poles[p][1];
function floor(p) {
  const n = D.stops[D.poles[p][0]][0], c = +D.poles[p][1];
  if (n === '名古屋駅') return c && c <= 12 ? '1{階|かい}' : c ? '{外|そと}の{道路|どうろ}' : '';
  if (n === '栄') return c && c <= 7 ? '{地下|ちか}1{階|かい}' : c ? '{外|そと}の{道路|どうろ}' : '';
  return '';
}
// 時刻表の期限が切れたとき・春の変わり目に、時刻が出る画面の いちばん上に出す
const oldText = () => { const d = now(), k = String(d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate()); return C.expired(d) ? 'この{時刻表|じこくひょう}は {古|ふる}くなっています。{時間|じかん}が ちがうことが あります。バス{停|てい}の {時刻表|じこくひょう}を {見|み}てください。' : k >= CONFIG.springFrom ? '{春|はる}は {時刻表|じこくひょう}が {変|か}わることが あります。バス{停|てい}の {時刻表|じこくひょう}も {見|み}てください。' : ''; };
const oldNote = () => { const t = oldText(); return t ? `<p class="old">${J(t)}</p>` : ''; };
const TIMED = ['near', 'favs', 'usual', 'marks', 'stop', 'time', 'paper', 'route', 'search'];
const NOTE = () => `<p class="sub">${J('{時刻表|じこくひょう}の {時間|じかん}です。おくれることが あります。')}</p>`;
const noBus = () => none('きょうは、このあとのバスはありません', 'sleep');
const btn = (act, html, cls = '', extra = '') => `<button type="button" class="${cls}" data-a="${act}" ${extra}>${html.startsWith('<') && !html.startsWith('<ruby') ? html : `<span>${html}</span>`}</button>`;
const pic = n => /^[bc]-/.test(n) ? `<img class="body ${n[0]}" src="img/${n}.webp" alt="">` : `<img class="pic" src="img/${n}.webp" alt="" width="200" height="200">`; // コアラの絵（かざりなので 読み上げない）。b- c- は全身
const title = (t, img) => `<h1 tabindex="-1"${img ? ' class="with"' : ''}><span>${J(t)}</span>${img ? pic(img) : ''}</h1>`;
const FOOT = { near: 'c-point', favs: 'c-greet', marks: 'b-happy', shops: 'b-wink', terminals: 'c-greet', about: 'c-driver' }; // 題の横は 小さな丸い窓。全身のコアラは いちばん下だけ
const PICS = ['b-happy', 'b-surprise', 'b-think', 'b-wink', 'bow', 'c-driver', 'c-greet', 'c-point', 'cap', 'cry', 'drive', 'driver', 'greet', 'happy', 'point', 'sleep', 'surprise', 'think', 'wink'].map(n => { const i = new Image(); i.src = `img/${n}.webp`; return i; }); // 先に読みこんで、画面をかえたとき すぐ出す
const none = (t, img) => `<div class="none${img ? ' rest' : ''}">${img ? pic(img) : ''}<p>${J(t)}</p></div>`; // ないとき・まつとき
const langBtn = () => btn('lang', J2(LANGS.find(l => l[0] === lang)[1].replace(/（.*/, '')), 'lang', 'aria-label="ことば / Language"');
const J2 = s => s.replace(/\{([^|{}]+)\|([^{}]+)\}/g, (_, t, y) => rb(t, y));
const back = () => `<div class="topbar">${btn('back', J('← もどる'), 'back')}</div>`;

// ---- 絵 ----
const ic = { near: '<path d="M24 4c-9 0-15 7-15 15 0 11 15 25 15 25s15-14 15-25c0-8-6-15-15-15z" fill="#b84300"/><circle cx="24" cy="19" r="6" fill="#fff"/>', fav: '<path d="M24 5l6 12 13 2-9.500 9 2.300 13L24 35l-11.800 6 2.300-13L5 19l13-2z" fill="#e58a00"/>', shop: '<path d="M6 20h36v22H6z" fill="#7cc9ad"/><path d="M4 8h40l2 12H2z" fill="#0b6b52"/><path d="M26 27h10v15H26z" fill="#fff"/><path d="M11 27h10v8H11z" fill="#eaf9f2"/>', tick: '<path d="M4 13h40v8a4 4 0 0 0 0 8v8H4v-8a4 4 0 0 0 0-8z" fill="#e58a00"/><path d="M30 14v22" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>', bus: '<rect x="4" y="9" width="40" height="27" rx="7" fill="#0b6b52"/><path d="M9 15h13v10H9zM26 15h13v10H26z" fill="#d5f2e6"/><circle cx="14" cy="37" r="5" fill="#123a30"/><circle cx="34" cy="37" r="5" fill="#123a30"/>', home: '<path d="M24 6L4 24h6v18h28V24h6z" fill="#ffd9b0"/><path d="M19 28h10v14H19z" fill="#b84300"/>' };
ic.heart = '<path d="M24 42S5 30 5 17a10 10 0 0 1 19-5 10 10 0 0 1 19 5c0 13-19 25-19 25z" fill="#b84300"/>';
ic.mic = '<rect x="17" y="4" width="14" height="25" rx="7" fill="currentColor"/><path d="M10 22a14 14 0 0 0 28 0M24 36v8M15 44h18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
ic.ear = '<path d="M6 18h9l12-10v32L15 30H6z" fill="currentColor"/><path d="M33 16q7 8 0 16M38 10q12 14 0 28" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
ic.map = '<path d="M4 11l13-5 14 5 13-5v31l-13 5-14-5-13 5z" fill="#7cc9ad"/><path d="M17 6v31M31 11v31" stroke="#fff" stroke-width="3"/><path d="M24 11c-5 0-9 4-9 9 0 7 9 14 9 14s9-7 9-14c0-5-4-9-9-9z" fill="#b84300"/><circle cx="24" cy="20" r="3.500" fill="#fff"/>';
ic.search = '<circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" stroke-width="5"/><path d="M30 30l13 13" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>';
// トップの左上の 天気。じゃまに ならないように、小さく 1行だけ。分からないときは 何も出さない
const UMB = '<path d="M2 12a10 10 0 0 1 20 0z" fill="#0b6b52"/><path d="M12 12v7a2.2 2.2 0 0 1-4.4 0" fill="none" stroke="#0b6b52" stroke-width="2" stroke-linecap="round"/>', FLAKE = '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17" stroke="#1f6f8f" stroke-width="2.4" stroke-linecap="round"/>';
const SKY = {
  sun: ['{晴|は}れ', '<circle cx="12" cy="12" r="5" fill="#e68a00"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" stroke="#e68a00" stroke-width="2" stroke-linecap="round"/>'],
  cloud: ['{曇|くも}り', '<path d="M7 19a5 5 0 0 1-.6-9.96A6.5 6.5 0 0 1 18.7 10.6 4.3 4.3 0 0 1 18 19z" fill="#54706a"/>'],
  rain: ['{雨|あめ}', UMB], heavy: ['{大雨|おおあめ}', UMB], snow: ['{雪|ゆき}', FLAKE], rainLater: ['このあと {雨|あめ}かも', UMB], snowLater: ['このあと {雪|ゆき}かも', FLAKE]
};
function sky() {
  Weather.load(() => { const e = $('#wx'); if (e) e.outerHTML = sky(); });
  const k = SKY[Weather.now()], bare = s => tr(s).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
  return k ? `<div id="wx" class="wx" role="img" aria-label="${esc(bare('{今日|きょう}の {天気|てんき}{予報|よほう}') + ' ' + bare(k[0]))}"><svg viewBox="0 0 24 24" aria-hidden="true">${k[1]}</svg><span>${J(k[0])}</span></div>` : '<div id="wx" hidden></div>';
}
const icon = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ic[k]}</svg>`;
const hero = `<svg viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" class="sky"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a7e3cc"/><stop offset="1" stop-color="#e6f8ef"/></linearGradient></defs><rect width="900" height="300" fill="url(#sky)"/><path d="M0 206q120-70 260-28t270-24 370 32v114H0z" fill="#8fd4b9"/><path d="M0 232q200-44 420-12t480-14v94H0z" fill="#5fb898"/>
<g fill="#fff"><path d="M92 168h54v44H92zM164 146h40v66h-40zM700 158h46v54h-46zM760 176h62v36h-62z" opacity=".75"/></g><path d="M0 250h900v50H0z" fill="#41665b"/><path d="M0 274h900" stroke="#eaf9f2" stroke-width="5" stroke-dasharray="44 34"/></svg>`;

// いつものバス停を、いまいる場所に近い順に
const favOrder = () => { const d = i => { const [a, b] = C.center(i); return C.dist(place.lat, place.lon, a, b); }; return place ? [...favs].sort((a, b) => d(a) - d(b)) : favs; };
const MAX = 3, MARKS = 10; // いつものバス停（車体に出る）と、お気に入りのバス停の数
// 声。よみまちがえないように、名前は よみがな で渡す
let voice = store.get('voice', lang === 'nagoya' ? 'nagoya' : 'std');
const canTalk = () => Native.canSpeak();
const yomi = s => s.replace(/[（(]/g, '、').replace(/[）)]/g, '').replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
const clock = t => `${Math.floor(t / 60) % 24}時${t % 60 ? t % 60 + '分' : 'ちょうど'}`;
const LINE = {
  std: { hello: 'こんにちは。なごやバスなびです。', none: s => `${s}。きょうは、このあとのバスはありません。`,
    stop: (s, l) => `${s}。いちばん早いバスは、${l[0].m <= 0 ? 'まもなく到着します。' : l[0].m < 60 ? `あと${l[0].m}分で到着します。` : ''}${l[0].t}、${l[0].h}行きです。` + (l[1] ? `次は、${l[1].t}、${l[1].h}行き。` : '') + (l[2] ? `その次は、${l[2].t}、${l[2].h}行きです。` : '') + '時刻表の時間なので、おくれることがあります。',
    ride: s => `次は、${s}です。次で降りてください。` },
  nagoya: { hello: 'まいど。なごやバスなびだがね。よう来てちょうたなも。', none: s => `${s}だがね。きょうは、もうバスあれせんでよ。気いつけて帰りゃあよ。`,
    stop: (s, l) => `あんた、${s}だがね。いっちゃん早いバスは、${l[0].m <= 0 ? 'もうじき来るでよ。' : l[0].m < 60 ? `あと${l[0].m}分で来るでよ。` : ''}${l[0].t}、${l[0].h}行きだでね。` + (l[1] ? `次は、${l[1].t}、${l[1].h}行き。` : '') + (l[2] ? `その次は、${l[2].t}、${l[2].h}行きだがね。` : '') + '時刻表の時間だで、おくれることもあるでね。乗り遅れたらかんよ。気いつけて行きゃあよ。',
    ride: s => `あんた、次は${s}だがね。次で降りやあよ。忘れもん、したらかんよ。` } };
const ampm = (t, a, p) => [Math.floor(t / 60) % 24 < 12 ? a : p, Math.floor(t / 60) % 12 || 12, t % 60];
// ほかのことばの声。文は そのことばの声、バス停の名前は 日本語の声（バスの放送と同じ音で聞こえるように）
const zhLine = (tag, w) => ({ tag, clock: t => { const [a, h, m] = ampm(t, '上午', '下午'); return `${a}${h}${w[0]}${m ? m + '分' : '整'}`; }, none: s => [w[1], s, w[2]],
  stop: (s, l) => [w[1], s, `${w[3]}${l[0].m <= 0 ? w[4] : l[0].m < 60 ? w[5].replace('%', l[0].m) : ''}${l[0].t}，${w[6]}`, l[0].h, ...(l[1] ? [`${w[7]}，${l[1].t}，${w[6]}`, l[1].h] : []), ...(l[2] ? [`${w[8]}，${l[2].t}，${w[6]}`, l[2].h] : []), w[11]], ride: s => [w[9], s, w[10]] });
const ABROAD = {
  en: { tag: 'en-US', clock: t => { const [a, h, m] = ampm(t, 'AM', 'PM'); return `${h}:${String(m).padStart(2, '0')} ${a}`; }, none: s => ['Bus stop', s, 'There are no more buses today.'],
    stop: (s, l) => ['Bus stop', s, `The next bus ${l[0].m <= 0 ? 'is arriving soon. It leaves at' : l[0].m < 60 ? `comes in ${l[0].m} minute${l[0].m === 1 ? '' : 's'}, at` : 'is at'} ${l[0].t}, bound for`, l[0].h, ...(l[1] ? [`After that, ${l[1].t}, bound for`, l[1].h] : []), ...(l[2] ? [`And then, ${l[2].t}, bound for`, l[2].h] : []), 'These are timetable times. Buses may be late.'],
    ride: s => ['The next stop is', s, 'Please get off at the next stop.'] },
  ko: { tag: 'ko-KR', clock: t => { const [a, h, m] = ampm(t, '오전', '오후'); return `${a} ${h}시${m ? ` ${m}분` : ''}`; }, none: s => ['버스 정류장', s, '오늘은 더 이상 버스가 없습니다.'],
    stop: (s, l) => ['버스 정류장', s, `다음 버스는 ${l[0].m <= 0 ? '곧 도착합니다. ' : l[0].m < 60 ? `${l[0].m}분 후에 도착합니다. ` : ''}${l[0].t}, 행선지는`, l[0].h, ...(l[1] ? [`그다음은 ${l[1].t}, 행선지는`, l[1].h] : []), ...(l[2] ? [`그다음은 ${l[2].t}, 행선지는`, l[2].h] : []), '시간표 기준 시각이며, 늦어질 수 있습니다.'],
    ride: s => ['다음 정류장은', s, '다음 정류장에서 내리세요.'] },
  zhs: zhLine('zh-CN', ['点', '公交站', '今天没有后续班次了。', '下一班车，', '即将到站。', '还有%分钟到站。', '开往', '再下一班', '之后一班', '下一站是', '请在下一站下车。', '以上为时刻表时间，车辆可能晚点。']),
  zht: zhLine('zh-TW', ['點', '公車站', '今天沒有後續班次了。', '下一班車，', '即將到站。', '還有%分鐘到站。', '開往', '再下一班', '之後一班', '下一站是', '請在下一站下車。', '以上為時刻表時間，車輛可能誤點。']) };
const enSay = s => s.replace(/Sta\./g, 'Station').replace(/Hosp\./g, 'Hospital').replace(/Elem\.\s?Sch\./g, 'Elementary School').replace(/Int\.\s?Center/g, 'International Center').replace(/[()（）・]/g, ', ').replace(/\s+,/g, ',').replace(/[,\s]+$/, '');
// 中国語の声は かなを読めないので、かなが入る名前は ローマ字で
const zhSay = (n, e) => /[ぁ-んァ-ヶ]/.test(n) ? enSay(e) : n.replace(/経由/g, lang === 'zht' ? '經由' : '经由');
const stopSay = i => { const s = D.stops[i]; return { ja: yomi(s[2]), alt: lang === 'en' ? enSay(s[3]) : lang === 'ko' ? Hangul.conv(s[2]) : zhSay(s[0], s[3]) }; };
const headSay = i => { const h = D.heads[i]; return { ja: yomi(h[1].map(([t, y]) => t === '経由' ? '@' : y || t).join('')).replace(/@/g, '経由、').replace(/、$/, ''), alt: lang === 'en' ? enSay(h[2]) : lang === 'ko' ? koHead(h[1]) : zhSay(h[0], h[2]) }; };
async function talk(make) {
  if (isJa()) return Native.speak([{ text: make(LINE[voice], clock, x => x.ja), lang: 'ja-JP' }], voice === 'nagoya' ? { pitch: .82, rate: .92 } : { pitch: 1, rate: .95 });
  const L = ABROAD[lang], was = lang, [own, ja] = await Promise.all([Native.hasVoice(L.tag), Native.hasVoice('ja-JP')]); if (was !== lang) return;
  if (!own) return showAlert('この ことばの {声|こえ}が ありません', J('スマホの {設定|せってい}で、{読|よ}み{上|あ}げの {声|こえ}を {入|い}れてください。'), '', 'b-think');
  const l = make(L, L.clock, x => x).map(x => typeof x === 'string' ? { text: x, lang: L.tag } : ja ? { text: x.ja, lang: 'ja-JP' } : { text: x.alt, lang: L.tag });
  Native.speak(l, { pitch: 1, rate: .92 });
}
function talkStop(i) { const n = now(), a = deps(i).slice(0, 3).map(d => [mins(d), d.t, headSay(d.head)]); talk((L, ck, name) => { const s = name(stopSay(i)); return a.length ? L.stop(s, a.map(([m, t, h]) => ({ m, t: ck(t), h: name(h) }))) : L.none(s); }); }
const talkRide = () => talk((L, ck, name) => L.ride(name(stopSay(ride.stop))));
function busCar() {
  const body = btn(favs.length ? 'favs' : 'pickfav', J('★ いつものバス{停|てい}'), 'go usual');
  return `<div class="bus"><div class="win"><i></i><i></i><i></i><button type="button" class="seat" data-a="tips" aria-label="${P('{作|つく}っている{人|ひと}を {応援|おうえん}')}"><img src="${esc(CONFIG.driver)}" alt=""></button></div><section class="side">${body}</section><div class="wheels" aria-hidden="true"><i></i><i></i></div></div>`;
}
// 文字を打たなくても選べる「降りる場所」: 前に選んだ所 → いつものバス停・お気に入り → 便の多い大きなバス停
function quickDest(id) {
  const r = C.reachable(id), old = store.list('dests', isName).map(byName), hub = [...r].sort((a, b) => C.weight(b) - C.weight(a));
  const l = [...new Set([...old, ...favs, ...marks, ...hub])].filter(i => r.has(i)).slice(0, 6);
  return l.map(i => btn('dest', `<span>${stopN(i)}</span>`, isLong(i), `data-v="${i}"`)).join('');
}

// ---- 部品 ----
const poleMark = p => { const c = poleCode(p), f = floor(p); return c ? `<div class="where"><span class="pole"><small>${J('{乗|の}り{場|ば}')}</small>${esc(c)}</span>${f ? `<span class="floor">${J(f)}</span>` : ''}` : '<div class="where">'; };
function soonRow(d, stop) {
  return btn('stop', `<span class="split"><span>${headN(d.head)}<br><span class="sub">${routeN(d.route)}${poleCode(d.pole) ? '　<span class="nw">' + J('{乗|の}り{場|ば} ') + esc(poleCode(d.pole)) + '</span>' : ''}</span></span><span><span class="time">${C.hhmm(d.t)}</span><br><span class="sub">${ato(mins(d))}</span></span></span>`, '', `data-v="${stop}"`);
}
const ends = (a, z, note) => `<span class="ends"><span><i class="tag2">${J('{始発|しはつ}')}</i><span>${stopN(a)}</span></span>${[].concat(z).map(x => `<span><i class="tag2 z">${J('{終点|しゅうてん}')}</i><span>${stopN(x)}</span></span>`).join('')}${note ? `<span class="sub">${note}</span>` : ''}</span>`;
// いちばん早く来るバス: 何分後に、どの乗り場に着くか を大きく
const arrive = m => m <= 0 ? J('まもなく {到着|とうちゃく}します') : m < 60 ? F('あと <b>%1</b>{分|ふん}で {到着|とうちゃく}します', m) : ato(m);
function nextBus(d, stop) {
  const m = mins(d), c = poleCode(d.pole), f = floor(d.pole);
  return btn('stop', `<span class="nx"><span class="arr">${arrive(m)}</span>${c ? `<span class="at"><span class="pole"><small>${J('{乗|の}り{場|ば}')}</small>${esc(c)}</span>${f ? `<span class="floor">${J(f)}</span>` : ''}</span>` : ''}<span>${headN(d.head)}</span><span class="sub">${routeN(d.route)}　<span class="nw">${C.hhmm(d.t)}</span></span></span>`, '', `data-v="${stop}"`);
}
let hearing = '', ask = null, micBad = false; // micBad: この スマホでは 聞きとりが 動かなかった
const micBtn = id => Native.canHear() ? btn('mic', icon('mic') + `<span>${J(hearing === id ? '{聞|き}いています' : '{音声|おんせい}で {入力|にゅうりょく}')}</span>`, 'ear mic' + (hearing === id ? ' on' : ''), `data-v="${id}" aria-live="polite"`) : '';
const search = (id, label, val) => `<label for="${id}">${J(label)}</label><input type="text" enterkeyhint="search" id="${id}" value="${esc(val || '')}" autocomplete="off" placeholder="${P('れい：おおぞね、きかん2')}">${id === 'q-place' ? '' : micBtn(id)}<div class="list" id="${id}-r"></div>`;
// いつもの・近く・お気に入りの画面の いちばん上: 右上に「音声で入力」、聞こえたバス停は 題のすぐ下に出す
const topBar = (t, v, img) => `<div class="topbar three">${btn('back', J('← もどる'), 'back')}${micBtn('q-top')}</div>${title(t, img)}${v.heard ? (c => `<section class="card heard"><h2>「${esc(v.heard)}」</h2>${c.n ? `<div class="list">${candList(c, i => stopBtn(v.p === 'near' ? 'place' : 'addfav', i, v.p === 'near' ? '' : `<span class="sub">${J((v.p === 'marks' ? marks : favs).includes(i) ? '{入|はい}っています' : '＋ ふやす')}</span>`), 'top')}</div>` : none('{見|み}つかりません。もういちど {話|はな}してください。', 'b-surprise')}</section>`)(cands(v.heard, null, findRoute(v.heard, C.search(v.heard).length).slice(0, 5), false, more === 'top' + v.heard)) : ''}`;
// 一覧の横の 小さなマップ。交通局の「市バス接近情報」をひらく（近く・いつもの・お気に入りの3か所だけ）
const nowUrl = (i, to) => { // 交通局のページは 瓢簞山が「箪」、太閤通口が 半角の( )。to は 行き先のバス停の名前（そこへ行くバスだけに しぼって ひらく）
  const n = s => encodeURIComponent(s.replace('簞', '箪').replace('（', '(').replace('）', ')')); return CONFIG.nowBus + n(D.stops[i][0]) + (to && to !== D.stops[i][0] ? CONFIG.nowTo + n(to) : '') + CONFIG.nowAt;
};
const bare = h => h.replace(/<rt[^>]*>.*?<\/rt>|<[^>]+>/g, '').replace(/"/g, '');
const mapBtn = (i, to) => `<a class="map" href="${nowUrl(i, to)}" target="_blank" rel="noopener"${to ? ` aria-label="${bare(toward(stopN(byName(to))))} ${P('{今|いま}のバス')}"` : ''}>${icon('map')}<span>${J('{今|いま}のバス')}</span></a>`;
// いつものバス停で「このバスだけ 出す」とえらんだ 便名と行き先。 picked[バス停の名前] = ['名駅１２|如意車庫前', …]。なければ ぜんぶ
let picked = {};
const lineKey = (r, h) => D.routes[r][0] + '|' + D.heads[h][0];
const pickOf = i => picked[D.stops[i][0]] || [];
const deps = i => { const l = pickOf(i); return C.departures(i, now(), l.length ? pat => l.includes(lineKey(D.pats[pat][0], D.pats[pat][1])) : null); };
const toward = name => `<span>${F('%1 {行|ゆ}き', name).replace(/(<ruby[^>]*>行(?:(?!<ruby).)*き|行き)$/, '<span class="nb">$1</span>')}</span>`;
const bound = (r, name) => `<span class="bound"><span class="no">${routeN(r)}</span> ${toward(name)}</span>`; // 何番の、どこ行き
// バス停の名前と、行き先ごとの 次の1本（上流町なら「金山 行き」と「高畑 行き」を 分けて出す）。行き先が5つ以上で まだえらんでいないときは、早い順に4つ
const ways = i => {
  const l = pickOf(i), all = deps(i), name = d => { const p = D.pats[d.pat][2]; return D.stops[C.stopOf(p[p.length - 1])][0]; };
  let ends = [...new Set(C.goes(i).filter(x => !l.length || l.includes(lineKey(x.route, x.head))).map(x => D.stops[x.end][0]))]; const n = ends.length;
  if (n > 4 && !l.length) ends = [...new Set(all.map(name))].slice(0, 4);
  const t = e => (all.find(x => name(x) === e) || { t: 9e4 }).t; ends.sort((a, b) => t(a) - t(b)); // 早く来るバスが 上
  // 行き先ごとに、右に「今のバス」。押すと、その行き先のバスが どこまで来ているかが ひらく
  const row = e => { const d = all.find(x => name(x) === e), m = d && mins(d); return `<div class="wm">${btn('usual', `<span class="way1">${d ? bound(d.route, e === D.stops[i][0] ? headN(d.head) : stopN(byName(e))) : `<span class="bound">${toward(stopN(byName(e)))}</span>`}${d ? `<span class="split"><span class="time">${C.hhmm(d.t)}</span><b class="left${m <= 0 ? ' soft' : ''}">${m <= 0 ? J('まもなく') : m < 60 ? F('あと<b>%1</b>{分|ふん}', m) : ato(m)}</b></span>` : `<span class="sub">${J('{今日|きょう}は {終|お}わり')}</span>`}</span>`, '', `data-v="${i}"`)}${mapBtn(i, e)}</div>`; };
  return `<section class="us" data-stop="${i}">${btn('usual', `<b class="nm">${stopN(i)}</b>${ends.length ? '' : `<span class="sub">${J('{今日|きょう}は {終|お}わり')}</span>`}${n > ends.length ? `<span class="sub">${F('ほか %1', n - ends.length)}</span>` : ''}`, 'name', `data-v="${i}"`)}${ends.map(row).join('')}</section>`;
};
const withMap = (i, b) => `<div class="wm">${b}${mapBtn(i)}</div>`;
const isLong = i => D.stops[i][0].length > 9 ? 'long' : ''; // 長い名前は、ボタンを2つぶんの はばにする
const stopBtn = (act, i, right = '') => btn(act, `<span class="split"><span>${stopN(i)}</span>${right ? `<span>${right}</span>` : ''}</span>`, '', `data-v="${i}"`);

// くわしいカード
// 道の反対側などと まちがえないように、このバスの乗り場そのものを 地図で見せる
function poleMap(p) {
  const [s, c, la, lo] = D.poles[p];
  return `<a class="btn polemap" target="_blank" rel="noopener" href="${esc(Native.mapUrl(la.toFixed(6), lo.toFixed(6), D.stops[s][0] + (c ? ' ' + c + 'のりば' : ' バス停')))}">${J('{乗|の}り{場|ば}の {地図|ちず}を {見|み}る')}</a>`;
}
// この便名・行き先のバスのうち、いま えらんでいる1本
function chosenBus(line, v) {
  const l = (v.dest != null ? C.ridesTo(v.id, v.dest, now()) : C.departures(v.id, now())).filter(d => d.pole === line.pole && d.route === line.route && d.head === line.head), k = l.findIndex(d => v.sel === line.key + '@' + d.t);
  return { l, k: Math.max(k, 0), d: l[Math.max(k, 0)], extra: k > 2 ? l[k] : null };
}
let shake = store.get('shake', true) !== false; Native.setShake(shake);
let trying = 0; // 「音を ためす」で 鳴らしている番号（0 = 鳴っていない）
// 降りる合図の オン・オフ。「ここから乗る・ここでおりる」の すぐ下に出す
function bell(line, v) {
  const { d } = chosenBus(line, v); if (!d || !C.calls(d).some((x, i) => i && x.stop === v.dest)) return '';
  const small = t => `<br><small>${J(t)}</small>`;
  return (ride && ride.key === alarmKey(d) + v.dest ? btn('unride', `<span>${J('{降|お}りる{合図|あいず}を オフ')}${small('いまは オンです')}</span>`, 'bell') : btn('ride', `<span>${J('{降|お}りる{合図|あいず}を オン')}${small(Native.isApp ? '1つ{前|まえ}を すぎたら ふるえます' : '{画面|がめん}を つけたままに してください')}</span>`, 'hot bell', `data-v="${line.key}@${d.t}"`)) + `<div class="tries">${Native.canBuzz() ? btn('shake', `<span>${J(shake ? 'バイブ：オン' : 'バイブ：オフ')}</span>`, 'try' + (shake ? ' on' : ''), `aria-pressed="${shake}"`) : ''}` + btn('trysound', `<span>♪ ${J(trying ? '{音|おと}を {止|と}める' : '{音|おと}を ためす')}${trying ? small('マナーモードでは {鳴|な}りません') : ''}</span>`, 'try') + '</div>';
}
// 「金山 行き」を大きく、「（野立小学校経由）」は その下に小さく
const headTo = i => { const l = D.heads[i][1], k = l.findIndex(x => x[0].startsWith('（')); return !isJa() || k < 1 ? toward(headN(i)) : toward(seg(l.slice(0, k))) + `<br><small class="via">${seg(l.slice(k))}</small>`; };
function detail(line, v) {
  const { l, k, d, extra } = chosenBus(line, v);
  const top = `<h3 style="font-size:26px;line-height:1.55">${headTo(line.head)}</h3>${poleMark(line.pole)}<span class="no">${routeN(line.route)}</span></div>`;
  if (!l.length) return `<section class="card">${top}${noBus()}</section>`;
  const box = [0, 1, 2].map(i => l[i] ? btn('pick', `<span class="sub">${J(['{最初|さいしょ}', '{次|つぎ}', 'その{次|つぎ}'][i])}</span><b>${C.hhmm(l[i].t)}</b><span class="sub">${ato(mins(l[i]))}</span>`, i === k ? 'on' : '', `data-v="${line.key}@${l[i].t}" aria-pressed="${i === k}"`) : '').join('');
  const c = C.calls(d), dest = v.dest != null ? c.findIndex((x, i) => i && x.stop === v.dest) : -1, al = alarms.find(a => a.key === alarmKey(d));
  const li = c.map((x, i) => i === 0 ? `<li class="here"><div class="cell"><span><span class="tag a">${J('ここから{乗|の}る')}</span> ${stopN(x.stop)}</span><span class="t">${C.hhmm(x.t)}</span></div></li>`
    : `<li class="${i === dest ? 'end' : ''}">${btn('dest', `<span>${i === dest ? `<span class="tag">${J('ここでおりる')}</span> ` : ''}${stopN(x.stop)}${i === c.length - 1 ? ` <small>${J('{終点|しゅうてん}')}</small>` : ''}</span><span class="t">${C.hhmm(x.t)}</span>`, '', `data-v="${x.stop}" data-s="${line.key}@${d.t}"`)}</li>`).join('');
  return `<section class="card">${top}${extra ? `<p>${C.hhmm(extra.t)} ${J('のバスを{見|み}ています')}</p>` : ''}<div class="boxes">${box}</div>
  ${al ? btn('unalarm', J('お{知|し}らせを やめる'), '', `data-v="${al.id}"`) : mins(d) > 5 ? btn('alarm', `<span>${J('{近|ちか}づいたら しらせる')}<br><small style="color:#fff">${J('{発車|はっしゃ}の 5{分前|ふんまえ}')}</small></span>`, 'go', `data-v="${line.key}@${d.t}"`) : ''}
  ${v.dest == null ? poleMap(line.pole) : ''}
  <h2>${J('このバスが とまるバス{停|てい}')}</h2>${dest < 0 ? `<p class="sub">${J('{降|お}りるバス{停|てい}を {押|お}すと、{降|お}りる{合図|あいず}が {使|つか}えます。')}</p>` : ''}<ol class="stops">${li}</ol></section>`;
}
// 知らせるのは、自分が乗る 1本だけ。前に選んだ ほかのバスの お知らせは 取り消す（key のバスは のこす）
function onlyBus(key) { alarms.filter(a => a.key !== key).forEach(a => Native.cancel(a.id)); alarms = alarms.filter(a => a.key === key); store.set('alarms', alarms); }
const alarmKey = d => [C.ymd(now()), d.pat, d.pos, d.t].join('.');
const findLine = (id, key) => C.lines(id).find(l => l.key === key);

// 便名の分け方。基幹・巡回・メーグルが先、地いき（名駅・栄…）、さいごに そのほか
const groupLabel = { kikan: '{基幹|きかん}バス', junkai: '{巡回|じゅんかい}バス', yutorito: 'ゆとりーとライン', other: 'そのほか' };
const SOLO = ['Ｃ－７５８', 'メーグル']; // 「そのほか」に入れず、自分のボタンにする便
function routeGroups() {
  const g = {}; D.routes.forEach((r, i) => { if (C.routeHeads(i).length) { const k = SOLO.includes(r[0]) ? r[0] : r[2]; (g[k] = g[k] || []).push(i); } });
  return Object.fromEntries(['kikan', 'junkai', 'メーグル', ...Object.keys(g).filter(k => !groupLabel[k] && !SOLO.includes(k)), 'yutorito', 'Ｃ－７５８', 'other'].filter(k => g[k]).map(k => [k, g[k]]));
}
const areaName = k => { const r = D.routes.find(x => x[2] === k && x[1][0][0].replace('幹', '') === k); if (!r) return esc(k); let y = r[1][0][1]; if (r[1][0][0] !== k) y = y.replace(/^かん/, ''); return isJa() ? rb(k, y) : sub([[k, 0]], lang === 'ko' ? Hangul.conv(y) : r[3].replace(/ ?\d+$/, '').replace(/^Kan ?/, '').replace(/^./, c => c.toUpperCase())); };
const groupName = k => SOLO.includes(k) ? routeN(D.routes.findIndex(r => r[0] === k)) : groupLabel[k] ? J(groupLabel[k]) : areaName(k);
// ---- 画面 ----
const pages = {
  home() {
    return `<header class="hero">${hero}<div class="topbar end">${sky()}${langBtn()}</div><h1 tabindex="-1">${J('なごやバスなび')}<small>${J('{非公式|ひこうしき}アプリ')}</small></h1>${busCar()}</header>
    ${oldNote()}
    <nav class="menu">${btn('near', icon('near') + `<span>${J('{近|ちか}くの<br>バス{停|てい}')}</span>`)}${btn('marks', icon('fav') + `<span>${J('お{気|き}に{入|い}りの<br>バス{停|てい}')}</span>`)}${btn('shops', icon('shop') + `<span>${J('まわりの<br>お{店|みせ}')}</span>`)}${btn('tickets', icon('tick') + `<span>${J('おトクな<br>きっぷ')}</span>`)}
    ${btn('routes', icon('bus') + `<span>${J('すべての{便名|びんめい}')}</span>`, 'wide')}</nav>
    <div class="foot">${btn('terminals', J('{名古屋駅|なごやえき}・{栄|さかえ} バスターミナル').replace('バスターミナル', '<span class="nw">バスターミナル</span>'))}${isJa() ? btn('settings', J('{設定|せってい}')) : ''}${btn('about', J('このアプリについて'))}</div>`;
  },
  near(v) {
    if (!place && !locating && !locFail) locate();
    if (locating) return topBar('{近|ちか}くのバス{停|てい}', v, 'point') + none('{今|いま}いる{場所|ばしょ}を {調|しら}べています');
    let h = topBar('{近|ちか}くのバス{停|てい}', v, 'point') + btn('search', icon('search') + `<span>${J('{乗|の}る{場所|ばしょ}と {降|お}りる{場所|ばしょ}で {検索|けんさく}')}</span>`, 'go ear find');
    if (!place) return h + none('{今|いま}いる{場所|ばしょ}が {分|わ}かりませんでした。{近|ちか}くのバス{停|てい}を {選|えら}んでください。') + chooser();
    const l = C.near(place.lat, place.lon);
    h += `<p>${place.stop != null ? F('%1 から', `<b>${stopN(place.stop)}</b>`) : J('{今|いま}いる{場所|ばしょ}から')} ${J('1km{以内|いない}・{近|ちか}い{順|じゅん}')}</p>`;
    const nb = x => withMap(x.stop, stopBtn('stop', x.stop, `${favs.includes(x.stop) || marks.includes(x.stop) ? '★ ' : ''}<span class="sub">${J('{歩|ある}いて')}</span> ${C.walk(x.d)}${J('{分|ふん}')}`)), fl = l.slice(TOP).filter(x => favs.includes(x.stop) || marks.includes(x.stop));
    if (l.length) h += `<p><b>${J('{乗|の}るバス{停|てい}を {押|お}してください。')}</b></p>` + (fl.length ? `<h2 style="margin-top:12px">★ ${J('いつものバス{停|てい}・お{気|き}に{入|い}り')}</h2><div class="list">${fl.map(nb).join('')}</div>` : '');
    h += l.length ? `<div class="list">${l.slice(0, TOP).map(nb).join('')}</div>` : none('1km{以内|いない}に {市|し}バスのバス{停|てい}は ありません。');
    return h + `<h2>${J('ちがう{場所|ばしょ}で {調|しら}べる')}</h2>${chooser()}`;
  },
  search(v) { // 乗る場所 → 降りる場所。両方きまったら、その2つを通るバスの画面へ（v.id = 乗る場所）
    const has = v.id != null, near = place ? C.near(place.lat, place.lon).slice(0, 3).map(x => x.stop) : [];
    const quick = [...new Set([...near, ...favs, ...marks, ...['名古屋駅', '栄', '金山'].map(byName)])].filter(i => i >= 0).slice(0, 6);
    return back() + title('バスを さがす') + `<section class="card geton"><h2 class="t">1　${J('{乗|の}る{場所|ばしょ}')}</h2>` + (has ? `<p class="split"><b style="font-size:24px">${stopN(v.id)}</b>${btn('refrom', J('えらびなおす'), '', 'style="width:auto"')}</p>` : `<div class="quick">${quick.map(i => btn('from', `<span>${stopN(i)}</span>`, isLong(i), `data-v="${i}"`)).join('')}</div><div style="height:14px"></div>${search('q-from', 'ほかの {場所|ばしょ}を {入力|にゅうりょく}', v.q)}`)
      + `</section><section class="card getoff"><h2 class="t">2　${J('{降|お}りる{場所|ばしょ}')}</h2>` + (has ? `<div class="quick">${quickDest(v.id)}</div><div style="height:14px"></div>${search('q-dest', 'ほかの {場所|ばしょ}を {入力|にゅうりょく}', v.q)}` : `<p>${J('{先|さき}に {乗|の}る{場所|ばしょ}を {選|えら}んでください。')}</p>`) + '</section>';
  },
  stop(v) {
    const id = v.id, lines = C.lines(id), fav = favs.includes(id), [la, lo] = C.center(id), nm = D.stops[id][0];
    let h = back() + `<h1 tabindex="-1">${stopN(id)}</h1>`, acts = `<div class="list acts" style="margin-top:28px">${btn('fav', J(fav ? '★ いつものバス{停|てい}から {外|はず}す' : '☆ いつものバス{停|てい}に {入|い}れる'), '', `data-v="${id}" aria-pressed="${fav}"`)}${btn('mark', J(marks.includes(id) ? '★ お{気|き}に{入|い}りから {外|はず}す' : '☆ お{気|き}に{入|い}りに {入|い}れる'), marks.includes(id) ? 'on' : '', `data-v="${id}" aria-pressed="${marks.includes(id)}"`)}<a class="btn" style="text-align:center" target="_blank" rel="noopener" href="${esc(Native.mapUrl(la.toFixed(6), lo.toFixed(6), nm + ' バス停'))}">${J('{地図|ちず}アプリで ひらく')}</a>${btn('paper', J('{時刻表|じこくひょう}を {見|み}る・{印刷|いんさつ}'), '', `data-v="${id}"`)}</div>`;
    if (nm === '名古屋駅' || nm === '栄') acts += btn('terminal', J('バスターミナルの {入口|いりぐち}と {目印|めじるし}'), '', `data-v="${nm === '栄' ? 'sakae' : 'nagoya'}"`);
    // 降りるバス停から
    if (v.dest == null) h += `<section class="card getoff"><h2 class="with" style="margin-top:0"><span>${J('どこで {降|お}りますか？')}</span>${pic('think')}</h2>${search('q-dest', '{行|い}き{先|さき}を {検索|けんさく}', v.q)}</section>`;
    else {
      const r = C.ridesTo(id, v.dest, now());
      // どこで乗って どこで降りるかを、いつも両方書く（降りるバス停の時刻表と まちがえないように）。便がきまったら 時刻も
      const got = v.sel && r.find(d => `${d.pole}/${d.route}/${d.head}@${d.t}` === v.sel), at = t => t == null ? '' : `<span class="time">${C.hhmm(t)}</span> `;
      h += `<div class="card"><div class="way2"><p class="geton"><span class="tag a">${J('ここから{乗|の}る')}</span><br>${at(got ? got.t : null)}<b>${stopN(id)}</b></p><p class="getoff"><span class="tag">${J('ここでおりる')}</span><br>${at(got ? got.arr : null)}<b>${stopN(v.dest)}</b></p></div>${v.line ? bell(findLine(id, v.line), v) + poleMap(findLine(id, v.line).pole) : ''}${btn('redo', J('{降|お}りる{場所|ばしょ}を えらびなおす'), 'back')}`;
      if (!v.line) h += r.length ? `<h2 class="t">${J('{乗|の}るバスを えらぶ')}</h2><div class="list">${r.slice(0, v.more ? 30 : TOP).map(d => { const k = d.pole + '/' + d.route + '/' + d.head, c = poleCode(d.pole); return btn('take', `<span class="trip"><span class="onoff"><span class="on1"><span class="sub">${J('{乗|の}る{時間|じかん}')}</span><br><span class="time">${C.hhmm(d.t)}</span></span><i aria-hidden="true">→</i><span class="off"><span class="sub">${J('{降|お}りる{時間|じかん}')}</span><br><span class="time">${C.hhmm(d.arr)}</span></span><span class="sub left">${ato(mins(d))}</span></span><span class="sub"><span class="no">${routeN(d.route)}</span>${c ? J(' {乗|の}り{場|ば} ') + '<b>' + esc(c) + '</b>' : ''}<br>${J('{行|い}き{先|さき}：')}${headN(d.head)}</span></span>`, '', `data-v="${k}@${d.t}"`); }).join('')}</div>${r.length > TOP && !v.more ? btn('more', J('もっと{見|み}る'), 'back') : ''}` : noBus();
      else h += btn('redoline', J('ほかのバスを えらぶ'), 'back');
      h += '</div>';
    }
    if (v.line) { const l = findLine(id, v.line); h += detail(l, v); if (v.dest != null) return h + NOTE() + acts; }
    if (v.dest != null) return h + NOTE() + acts;
    // 行き先から
    const heads = [...new Set(lines.map(l => l.head))]; if (heads.length === 1) v.head = heads[0];
    const next = {}; for (const d of C.departures(id, now())) next[d.head] = next[d.head] || d;
    heads.sort((a, b) => (next[a] ? next[a].t : 9e4) - (next[b] ? next[b].t : 9e4));
    h += `<h2>${J('または {行|い}き{先|さき}から えらぶ')}</h2><div class="list">${heads.map(x => { const o = v.head === x; return btn('head', `<span class="split"><span><span class="sub">${J('{行|い}き{先|さき}：')}</span>${headN(x)}</span><span class="sub">${next[x] ? C.hhmm(next[x].t) : J('{今日|きょう}は {終|お}わり')}</span></span>`, o ? 'on' : '', `data-v="${x}" aria-expanded="${o}"`) + (o ? `<div id="open">${lines.filter(l => l.head === x).map(l => detail(l, v)).join('')}</div>` : ''); }).join('')}</div>`;
    return h + NOTE() + acts;
  },
  pickfav(v) { // v.m = お気に入りのほう
    const L = v.m ? marks : favs, max = v.m ? MARKS : MAX;
    if (!place && !locating && !locFail) locate();
    const hub = ['名古屋駅', '栄', '金山', '大曽根', '八事'].map(byName).filter(i => i >= 0), near = place ? C.near(place.lat, place.lon).slice(0, TOP) : [];
    const pick = (i, r = '') => { const o = L.includes(i); return btn('addfav', `<span class="split"><span>${o ? '★ ' : ''}${stopN(i)}</span><span class="sub">${o ? J('{入|はい}っています') : r}</span></span>`, o ? 'on' : '', `data-v="${i}" aria-pressed="${o}"${!o && L.length >= max ? ' disabled' : ''}`); };
    const full = L.length >= max ? `<p class="none" role="status">${J(v.m ? '10こ {入|はい}っています。{変|か}えるときは、どれかを {外|はず}してください。' : '3つ {入|はい}っています。{変|か}えるときは、どれかを {外|はず}してください。')}</p>` : '';
    const slots = Array.from({ length: Math.min(max, Math.max(3, L.length + 1)) }, (_, k) => L[k] == null ? `<li class="slot empty"><b>${k + 1}</b>${btn('slot', `<span class="split"><span>${J('まだ {空|あ}いています')}</span><span class="sub">${J('{押|お}して さがす')}</span></span>`, 'open')}</li>` : `<li class="slot"><b>${k + 1}</b>${btn('stop', `<span class="split"><span>★ ${stopN(L[k])}</span><span class="sub">${J('{開|ひら}く')}</span></span>`, 'open', `data-v="${L[k]}"`)}${btn('addfav', J('{外|はず}す'), '', `data-v="${L[k]}"`)}${v.m ? '' : btn('lines', `<span>${J('{乗|の}るバスを えらぶ')}<br><span class="sub">${pickOf(L[k]).length ? chosen(L[k]) : J('いまは ぜんぶの バスが {出|で}ます')}</span></span>`, 'wide', `data-v="${L[k]}"`)}</li>`).join('');
    return back() + title(v.m ? 'お{気|き}に{入|い}りの バス{停|てい}' : 'いつものバス{停|てい}', 'think') + `<p>${J(v.m ? '{下|した}から {選|えら}ぶと、ここに {入|はい}ります。10こまで {入|い}れられます。' : '{下|した}から {選|えら}ぶと、ここに {入|はい}ります。3つまで {入|い}れられます。')}</p><ol class="slots">${slots}</ol>${full}${L.length ? btn('back', J('できた'), 'go') : ''}
    ${near.length ? `<h2>${place.stop != null ? stopN(place.stop) + J('の {近|ちか}く') : J('{近|ちか}くのバス{停|てい}')}</h2><div class="list">${near.map(x => pick(x.stop, `${J('{歩|ある}いて')} ${C.walk(x.d)}${J('{分|ふん}')}`)).join('')}</div>` : ''}
    <h2>${J('{大|おお}きなバス{停|てい}')}</h2><div class="list">${hub.filter(i => !near.some(x => x.stop === i)).map(i => pick(i)).join('')}</div><div style="height:16px"></div>${search('q-fav', '{名前|なまえ}で さがす', v.q)}`;
  },
  lines(v) { // いつものバス停に 出すバスを えらぶ
    const l = pickOf(v.id), seen = new Set(), a = C.goes(v.id).filter(x => { const k = lineKey(x.route, x.head); return !seen.has(k) && seen.add(k); }).sort((x, y) => x.route - y.route || y.n - x.n);
    return back() + `<h1 tabindex="-1">${stopN(v.id)}</h1><h2 style="margin-top:0">${J('{乗|の}るバスを えらぶ')}</h2><p>${J('えらんだ バスだけが {出|で}ます。いくつでも えらべます。')}</p>
    <div class="list">${btn('allbus', J('ぜんぶの バス'), l.length ? '' : 'on', `data-v="${v.id}" aria-pressed="${!l.length}"`)}${a.map(x => { const k = lineKey(x.route, x.head), o = l.includes(k); return btn('line1', `<span class="split">${bound(x.route, headN(x.head))}<b aria-hidden="true">${o ? '✓' : ''}</b></span>`, o ? 'on' : '', `data-v="${v.id}" data-k="${esc(k)}" aria-pressed="${o}"`); }).join('')}</div><div class="done">${btn('back', J('できた'), 'go')}</div>`;
  },
  marks(v) { // お気に入り: 名前と、次の1本
    const h = topBar('お{気|き}に{入|い}りの バス{停|てい}', v, 'happy');
    if (!marks.length) return h + `${none('まだ ありません。10こまで {入|い}れられます。')}${btn('pickmark', J('バス{停|てい}を {決|き}める'), 'go')}`;
    return h + `<div class="list">${marks.map(i => { const d = C.departures(i, now())[0]; return withMap(i, btn('stop', `<span class="split"><span>★ ${stopN(i)}</span><span>${d ? `<span class="time">${C.hhmm(d.t)}</span><br><span class="sub">${ato(mins(d))}</span>` : `<span class="sub">${J('{今日|きょう}は {終|お}わり')}</span>`}</span></span>`, '', `data-v="${i}"`)); }).join('')}</div><p class="sub">${J('{時刻表|じこくひょう}の {時間|じかん}です。おくれることが あります。')}</p><div style="height:14px"></div>${btn('pickmark', J('お{気|き}に{入|い}りを ふやす・{外|はず}す'), 'go')}`;
  },
  favs(v) { // 3つのバス停の一覧: 名前・次の時刻・あと何分。押すとくわしい画面
    const h = topBar('いつものバス{停|てい}', v, 'cap');
    if (!favs.length) return h + `${none('まだ ありません。バス{停|てい}を {決|き}めると、ここに {次|つぎ}のバスが {出|で}ます。')}${btn('pickfav', J('バス{停|てい}を {決|き}める'), 'go')}`;
    return h + `<div class="list">${favOrder().map(ways).join('')}</div><p class="sub">${J('{時刻表|じこくひょう}の {時間|じかん}です。おくれることが あります。')}</p>${btn('pickfav', J('いつものバス{停|てい}を {変|か}える'))}`;
  },
  usual(v) { // ひとつのバス停の「まもなく・次・その次」
    const i = v.i, l = deps(i).slice(0, 3);
    return back() + `<h1 tabindex="-1">${stopN(i)}</h1><section class="card fav">${l.length ? `<ol class="soon">${l.map((d, k) => `<li class="${k ? '' : 'first'}"><span class="ord">${J(k ? ['', '{次|つぎ}', 'その{次|つぎ}'][k] : mins(d) <= 10 ? 'まもなく' : 'いちばん {早|はや}い')}</span>${k ? soonRow(d, i) : nextBus(d, i)}</li>`).join('')}</ol>` : noBus()}
      ${canTalk() ? btn('talk', icon('ear') + `<span>${J('{声|こえ}で {聞|き}く')}</span>`, 'ear', `data-v="${i}"`) : ''}<div class="row">${btn('stop', J('{降|お}りる{場所|ばしょ}を {決|き}める'), 'go', `data-v="${i}"`)}${btn('paper', J('{時刻表|じこくひょう}'), '', `data-v="${i}"`)}</div>${btn('lines', J('{乗|の}るバスを えらぶ'), '', `data-v="${i}"`)}</section><p class="sub">${J('{時刻表|じこくひょう}の {時間|じかん}です。おくれることが あります。')}</p>`;
  },
  paper(v) { return back() + `<h1 tabindex="-1">${stopN(v.id)}</h1>${v.end ? `<p class="none">${J('ここは {終点|しゅうてん}です。ここから {出|で}るバスの {時刻表|じこくひょう}を {見|み}られます。')}</p>` : ''}<p>${J('{見|み}たい{便|びん}を えらんでください。')}</p><div class="list">${lineBtns(v.id)}</div><h2>${J('ぜんぶ まとめて')}</h2><div class="row">${btn('print', J('{印刷|いんさつ}する'), 'go', `data-v="${v.id}"`)}${Native.canSave ? btn('save', J('{印刷用|いんさつよう}ファイルを {保存|ほぞん}'), '', `data-v="${v.id}"`) : ''}</div>`; },
  time(v) { const l = findLine(v.id, v.key); return back() + `<h1 tabindex="-1">${stopN(v.id)}</h1><h2 style="margin-top:0">${headN(l.head)}</h2>${poleMark(l.pole)}<span class="no">${routeN(l.route)}</span></div>${table(l)}<div class="row">${btn('print', J('{印刷|いんさつ}する'), 'go', `data-v="${v.id}" data-k="${l.key}"`)}${btn('stop', J('このバス{停|てい}の {次|つぎ}のバス'), '', `data-v="${v.id}"`)}</div>${C.lines(v.id).length > 1 ? `<h2>${J('このバス{停|てい}の ほかの{時刻表|じこくひょう}')}</h2><div class="list">${lineBtns(v.id, v.key)}</div>` : ''}`; },
  // すべての便名 → 種類・地いき → 便名と始発・終点
  routes(v) { return back() + title('すべての{便名|びんめい}', 'driver') + `<section class="card">${search('q-route', 'バスの{番号|ばんごう}で さがす', v.q)}</section><div class="groups">${Object.keys(routeGroups()).map(k => btn('group', groupName(k), 'big', `data-v="${esc(k)}"`)).join('')}</div>`; },
  group(v) { return back() + `<h1 tabindex="-1">${groupName(v.id)}</h1><div class="list">${routeGroups()[v.id].map(i => btn('route', `<span class="rt"><b>${routeN(i)}</b><span class="es">${C.routeEnds(i).map(e => ends(e.a, e.z)).join('')}</span></span>`, '', `data-v="${i}"`)).join('')}</div>`; },
  route(v) {
    const hs = C.routeWays(v.id); if (hs.length === 1) v.head = 0;
    // とまる所がちがう道すじは、「そこだけ通るバス停」で見分ける
    const only = (pats, p) => { const set = q => D.pats[q][2].map(C.stopOf), o = new Set(pats.filter(q => q !== p).flatMap(set)), x = set(p).find(q => !o.has(q)); return x == null ? '' : F('%1 を {通|とお}る', stopN(x)) + '<br>'; };
    return back() + `<h1 tabindex="-1">${routeN(v.id)}</h1><h2>${J('{始発|しはつ}と {終点|しゅうてん}を えらぶ')}</h2><div class="list">${hs.map(({ head, a, z, pats }, n) => {
      const o = v.head === n, k = Math.min(v.way || 0, pats.length - 1), same = hs.some((h, m) => m !== n && h.a === a && h.z === z);
      return btn('rhead', ends(a, z, same ? headN(head) : ''), o ? 'on' : '', `data-v="${n}" aria-expanded="${o}"`) + (o ? `<div class="card">${pats.length > 1 ? `<p>${J('とまる{所|ところ}が ちがうバスが あります。')}</p><div class="list">${pats.map((p, i) => btn('way', `<span>${only(pats, p)}<span class="sub">${D.pats[p][2].length}${J('か{所|しょ}')}</span></span>`, i === k ? 'on' : '', `data-v="${i}" aria-pressed="${i === k}"`)).join('')}</div>` : ''}<h3>${J('とまるバス{停|てい}')}</h3><p class="sub">${J('バス{停|てい}を {押|お}すと、{時刻表|じこくひょう}が {出|で}ます。')}</p><ol class="stops">${D.pats[pats[k]][2].map(p => `<li>${btn('rstop', `<span>${stopN(C.stopOf(p))}</span><span class="sub">${J('{時刻表|じこくひょう}')}</span>`, '', `data-v="${C.stopOf(p)}" data-r="${v.id}" data-h="${head}" data-p="${p}"`)}</li>`).join('')}</ol></div>` : ''); }).join('')}</div>`;
  },
  shops(v) {
    const names = ['コンビニ', 'スーパー', 'カフェ', 'ファストフード', 'ファミレス', 'ドラッグストア'], sets = [[0, 1], [2, 3, 4], [5]]; v.k = v.k || 0; // ボタンは コンビニ・カフェ・ドラッグストアの3つだけ（作り手の希望）。スーパーや ファミレスは 中の見出しで分ける
    if (!shops) return back() + title('まわりのお{店|みせ}', 'wink') + none('お{店|みせ}のデータを よみこめませんでした。', 'cry') + btn('retry', J('もういちど ためす'));
    if (!place && !locating && !locFail) locate();
    let h = back() + title('まわりのお{店|みせ}', 'wink');
    if (locating) return h + none('{今|いま}いる{場所|ばしょ}を {調|しら}べています');
    if (!place) return h + none('{今|いま}いる{場所|ばしょ}が {分|わ}かりませんでした。{近|ちか}くのバス{停|てい}を {選|えら}んでください。') + chooser();
    h += `<p>${place.stop != null ? F('%1 から', `<b>${stopN(place.stop)}</b>`) : J('{今|いま}いる{場所|ばしょ}から')} ${J('1km{以内|いない}・{近|ちか}い{順|じゅん}')}</p><div class="row">${sets.map((g, i) => btn('kind', `<span>${J(names[g[0]])}</span>`, i === v.k ? 'on' : '', `data-v="${i}" aria-pressed="${i === v.k}"`)).join('')}</div>`;
    for (const k of sets[v.k]) {
    const n = sets[v.k].length > 1 ? 3 : TOP; if (n === 3) h += `<h2>${J(names[k])}</h2>`; // 見出しが2つ以上なら 3こずつ
    const l = shops.filter(s => s[0] === k).map(s => [s, C.dist(place.lat, place.lon, s[2], s[3])]).filter(x => x[1] <= 1000).sort((a, b) => a[1] - b[1]), all = (v.all || []).includes(k) || l.length <= n + (n === 3 ? 1 : 3);
    h += l.length ? `<div class="list">${(all ? l : l.slice(0, n)).map(([s, d]) => `<div class="wm"><p class="card shop split"><b${s[0] === 2 ? ' class="nm"' : ''} style="font-size:21px">${seg(s[1])}</b><span><span class="sub">${J('{歩|ある}いて')}</span> <b>${C.walk(d)}</b>${J('{分|ふん}')}</span></p><a class="map" target="_blank" rel="noopener" aria-label="${esc(plain(s[1]))} ${P('{地図|ちず}')}" href="${esc(Native.mapUrl(s[2], s[3], s[1].map(x => x[0]).join('')))}">${icon('map')}<span>${J('{地図|ちず}')}</span></a></div>`).join('')}${all ? '' : btn('allshops', F('ほかの %1こも {見|み}る', l.length - n), 'more', `data-v="${k}"`)}</div>` : `<p class="none">${J('1km{以内|いない}に ありません。')}</p>`;
    }
    return h + `<h2>${J('ちがう{場所|ばしょ}で {調|しら}べる')}</h2>${chooser()}<p class="sub">${J('お{店|みせ}のデータ')}：© Overture Maps Foundation</p>`;
  },
  tickets() {
    const t = [['{市|し}バスに 1{回|かい} {乗|の}る', 210, 100, 'どこまで {乗|の}っても {同|おな}じねだんです。'], ['バス{全線|ぜんせん} {一日|いちにち}{乗車券|じょうしゃけん}', 620, 310, '{市|し}バスに {一日中|いちにちじゅう} {何回|なんかい}でも {乗|の}れます。3{回|かい} {乗|の}ると おトクです。'], ['ドニチエコきっぷ', 620, 310, '{土曜|どよう}・{日曜|にちよう}・{休日|きゅうじつ}と {毎月|まいつき}8{日|にち}だけ。{市|し}バスと {地下鉄|ちかてつ}に {一日中|いちにちじゅう} {乗|の}れます。'], ['バス・{地下鉄|ちかてつ} {全線|ぜんせん} {一日|いちにち}{乗車券|じょうしゃけん}', 870, 430, '{市|し}バスと {地下鉄|ちかてつ}に {一日中|いちにちじゅう} {乗|の}れます。{毎日|まいにち} {使|つか}えます。']];
    return back() + title('おトクなきっぷ', 'happy') + t.map(([n, a, b, d]) => `<section class="card"><h2 class="t" style="font-size:23px">${J(n)}</h2><div class="price"><div>${J('おとな')}<b>${a}${J('{円|えん}')}</b></div><div>${J('{子|こ}ども')}<b>${b}${J('{円|えん}')}</b></div></div><p>${J(d)}</p></section>`).join('') +
    `<section class="card"><h2 class="t" style="font-size:23px">${J('{障害|しょうがい}のある{人|ひと}の {割引|わりびき}')}</h2><div class="price"><div>${J('おとな')}<b>100${J('{円|えん}')}</b></div><div>${J('{子|こ}ども')}<b>50${J('{円|えん}')}</b></div></div><p>${J('{市|し}バスに 1{回|かい} {乗|の}るときの ねだんです。')}</p>
    <h3>${J('{使|つか}える{人|ひと}')}</h3><p>${J('{身体|しんたい}{障害者|しょうがいしゃ}{手帳|てちょう}、{療育|りょういく}{手帳|てちょう}（{愛護|あいご}{手帳|てちょう}）、{精神|せいしん}{障害者|しょうがいしゃ}{保健|ほけん}{福祉|ふくし}{手帳|てちょう}を {持|も}っている{人|ひと}や、{特別|とくべつ}{支援|しえん}{学校|がっこう}に {通|かよ}う{人|ひと}などです。')}</p>
    <h3>${J('{乗|の}るときに すること')}</h3><p>${J('{手帳|てちょう}などを かならず {持|も}っていきます。{現金|げんきん}のときは、{運転士|うんてんし}に「{割引|わりびき}です」と {言|い}って、{手帳|てちょう}などを {見|み}せてから はらいます。')} ${J('{基幹|きかん}バス{新出来町|しんできまち}{線|せん}は、{降|お}りるときです。')}</p>
    <h3>${J('いっしょに {乗|の}る {介護|かいご}の{人|ひと}')}</h3><p>${J('{介護|かいご}や {付|つ}き{添|そ}いが {必要|ひつよう}なときは、3{人|にん}まで {割引|わりびき}に なることが あります。{最初|さいしょ}から {最後|さいご}まで いっしょに {乗|の}るときだけです。')}</p>
    <h3>${J('{割引|わりびき}に ならない きっぷ')}</h3><p>${J('{一日|いちにち}{乗車券|じょうしゃけん}と ドニチエコきっぷは、{割引|わりびき}に なりません。')}</p>
    <a class="btn" style="text-align:center" target="_blank" rel="noopener" href="https://www.kotsu.city.nagoya.jp/rp/ticket/trp0000133.htm">${J('くわしい {決|き}まりを {公式|こうしき}ページで {見|み}る')}</a></section>
    <section class="card"><h2 class="t" style="font-size:23px">${J('{乗|の}りつぎの {割引|わりびき}')}</h2><p>${J('{交通|こうつう}ICカード マナカで 90{分|ぷん}{以内|いない}に {乗|の}りつぐと、おとな 80{円|えん}、{子|こ}ども 40{円|えん} {安|やす}くなります。')}</p></section>
    <p>${J('{子|こ}どもの ねだんは、6{歳|さい}から 11{歳|さい}までです。ゆとりーとラインの {高架|こうか}の{区間|くかん}は、ねだんが ちがいます。')}</p><p>${J('2026{年|ねん}12{月|がつ}に {名古屋市|なごやし}{交通局|こうつうきょく}のページで {確|たし}かめた ねだんです。')}</p><p><a target="_blank" rel="noopener" href="https://www.kotsu.city.nagoya.jp/rp/ticket/trp0000310.htm">${J('{公式|こうしき}ページで {見|み}る')}</a></p>`;
  },
  terminals() {
    const b = (k, t, sub) => btn('terminal', `<span><b>${J(t)}</b><br><span class="sub">${J(sub)}</span></span>`, 'big', `data-v="${k}"`);
    return back() + title('バスターミナル', 'greet') + `<div class="list">${b('nagoya', '{名古屋駅|なごやえき}', 'JRゲートタワー 1{階|かい}')}${b('sakae', '{栄|さかえ}', 'オアシス21')}</div>`;
  },
  // 出入り口は、名古屋市交通局の音声読み上げ用の案内（名古屋駅バスターミナル・栄駅バスターミナル）で確かめたもの
  terminal(v) {
    const T = { nagoya: { n: '名古屋駅', t: '{名古屋駅|なごやえき} バスターミナル', at: [35.1728, 136.8819], fig: figNagoya, next: '{名古屋駅|なごやえき}の {次|つぎ}のバス', out: 'のりば 21・22は、ターミナルの {外|そと}の{道路|どうろ}に あります。',
      where: 'JRゲートタワーの{北|きた}、KITTE{名古屋|なごや}の{西|にし}に あります。1{階|かい}です。', tip: 'のりばの ドアの {左|ひだり}の{壁|かべ}に、{行|い}き{先|さき}が {書|か}いてあります。',
      door: [['A', 'JR{名古屋駅|なごやえき}の {入口|いりぐち}', 'JR{名古屋駅|なごやえき}の {建物|たてもの}から、そのまま つながっています。', '7〜12'],
        ['B', 'JRゲートタワーの {入口|いりぐち}', '{目印|めじるし}は、{桜通口|さくらどおりぐち}の タクシー{乗|の}り{場|ば}です。{桜通口|さくらどおりぐち}を {出|で}て {左|ひだり}へ {進|すす}み、ゲートタワーの1{階|かい}を まっすぐ {通|とお}りぬけます。', '7〜12'],
        ['C', '{歩道|ほどう}の {入口|いりぐち}', '{目印|めじるし}は、「{中央|ちゅうおう}{郵便局|ゆうびんきょく}」の{交差点|こうさてん}です。その {角|かど}の {歩道|ほどう}に あります。', '7〜12'],
        ['D', 'KITTE{名古屋|なごや}の {入口|いりぐち}', '{目印|めじるし}は、KITTE{名古屋|なごや}の {建物|たてもの}です。1{階|かい}を {通|とお}りぬけます。', '1〜6']] },
    sakae: { n: '栄', t: '{栄|さかえ} バスターミナル', at: [35.1712, 136.9100], fig: figSakae, next: '{栄|さかえ}の {次|つぎ}のバス', out: 'のりば 11〜25は、ターミナルの {外|そと}の{道路|どうろ}に あります。',
      where: 'オアシス21の {中|なか}に あります。{目印|めじるし}は、{高|たか}い {所|ところ}にある {大|おお}きな ガラスの{屋根|やね}です。のりばは、{道路|どうろ}より {少|すこ}し{低|ひく}い {所|ところ}です。', tip: '',
      door: [['A', '{南|みなみ}の {入口|いりぐち}', '{目印|めじるし}は、「4A」と {書|か}いた {出口|でぐち}です。その {近|ちか}くの {坂|さか}を {下|お}りると、{自動|じどう}ドアが あります。', '1〜7'],
        ['B', '{西|にし}の {入口|いりぐち}', '{目印|めじるし}は、オアシス21の {下|した}の{広場|ひろば}「{銀河|ぎんが}の{広場|ひろば}」です。エスカレーターか エレベーターで {上|あ}がります。', '1〜7'],
        ['C', '{北|きた}の {入口|いりぐち}', '{目印|めじるし}は、1{番|ばん}のりばです。ターミナルの {北|きた}の{端|はし}に あります。', '1〜7']] } }[v.id];
    return back() + title(T.t, 'greet') + `<p>${J(T.where)}</p>${T.fig()}<h2>${J('{入口|いりぐち}と {目印|めじるし}')}</h2>${T.door.map(([k, n, d, to]) => `<section class="card door"><h3><span class="gate" aria-hidden="true">${k}</span><span>${J(n)}</span></h3><p>${J(d)}</p><p><b>→ ${J('のりば')} ${to}</b></p></section>`).join('')}
    ${T.tip ? `<p>${J(T.tip)}</p>` : ''}<p>${J(T.out)}</p>${btn('stop', J(T.next), 'go', `data-v="${byName(T.n)}"`)}<div style="height:12px"></div><a class="btn" target="_blank" rel="noopener" href="${Native.mapUrl(...T.at, P(T.t))}">${J('{地図|ちず}アプリで ひらく')}</a>`;
  },
  settings() {
    return back() + title('{設定|せってい}', 'wink') + `${isJa() ? `<h2>ふりがな</h2><div class="row">${btn('furi', 'つける', furi ? 'on' : '', `data-v="1" aria-pressed="${furi}"`)}${btn('furi', J('{消|け}す'), furi ? '' : 'on', `data-v="" aria-pressed="${!furi}"`)}</div>` : ''}
    ${isJa() && canTalk() ? `<h2>${J('{声|こえ}')}</h2><div class="row">${[['std', 'ふつうの {日本語|にほんご}'], ['nagoya', '{名古屋弁|なごやべん}の おばちゃん']].map(([k, n]) => btn('voice', icon('ear') + `<span>${J2(n)}</span>`, 'ear' + (voice === k ? ' on' : ''), `data-v="${k}" aria-pressed="${voice === k}"`)).join('')}</div>` : ''}`;
  },
  tips(v) {
    if (Native.isApp && !prices && !tipFail) loadPrices();
    const l = tipList(), show = ([id, y]) => Native.isApp ? esc(prices[id]) : y.toLocaleString() + J('{円|えん}'), dis = tipping ? ' disabled' : '';
    const k = Math.min(v.k == null ? Math.max(0, l.findIndex(t => t[0] === 'tip_1000')) : v.k, l.length - 1);
    return back() + title('{作|つく}っている{人|ひと}を {応援|おうえん}') + `<div class="lively">${pic('b-wink')}${pic('b-happy')}</div><section class="card"><p>${J('いつも ありがとうございます。')}</p><p><b>${J('{使|つか}いやすさを {大切|たいせつ}に しているので、{広告|こうこく}は ありません。ぜんぶ {無料|むりょう}です。')}</b></p><p>${J('{気|き}に{入|い}ったら、{応援|おうえん}してもらえると うれしいです。')}</p></section><p class="sub">${J('チップを しなくても、{全部|ぜんぶ} {使|つか}えます。')}</p>
    ${Native.isSite ? `<p>${J('チップは、App Storeの アプリから できるように なります。この ページでは、お{金|かね}は かかりません。')}</p>` : l.length ? `<div class="list">${l.filter(t => CONFIG.tipButtons.includes(t[0])).map(t => btn('tip', `<b>${show(t)}</b>`, 'big', `data-v="${t[0]}"${dis}`)).join('')}
      ${v.own ? `<section class="card own"><h2>${J('{金額|きんがく}を {決|き}める')}</h2><div class="step">${btn('tipstep', '−', '', `data-v="${k - 1}" aria-label="${P('{減|へ}らす')}"${k ? '' : ' disabled'}`)}<output aria-live="polite">${show(l[k])}</output>${btn('tipstep', '＋', '', `data-v="${k + 1}" aria-label="${P('{増|ふ}やす')}"${k < l.length - 1 ? '' : ' disabled'}`)}</div>${btn('tip', J('この {金額|きんがく}で {応援|おうえん}'), 'go', `data-v="${l[k][0]}"${dis}`)}</section>` : btn('tipown', J('{金額|きんがく}を {決|き}める'), 'big')}</div><p class="sub">${J('1{回|かい}だけの {支払|しはら}いです。{毎月|まいつき} かかることは ありません。')}</p>`
      : none(tipFail ? 'いまは チップを {使|つか}えません。あとで もういちど ひらいてください。' : '{読|よ}みこんでいます', tipFail ? 'cry' : 'cap')}`;
  },
  langs() { return back() + title('ことば', 'happy') + `<div class="list">${LANGS.map(([k, n, h]) => btn('setlang', `<span lang="${h}">${J2(n)}</span>`, k === lang ? 'on big' : 'big', `data-v="${k}" aria-pressed="${k === lang}"`)).join('')}</div>`; },
  about() {
    return back() + title('このアプリについて', 'driver') + `<section class="card"><h2 class="t">${J('{非公式|ひこうしき}アプリです')}</h2><p>${J('「なごやバスなび」は、{個人|こじん}が {作|つく}った アプリです。{名古屋市|なごやし}{交通局|こうつうきょく}とは {関係|かんけい}ありません。')}</p><p>${J('{作|つく}った{人|ひと}')}：${isJa() ? J2('イイ{加減|かげん}にしとK') : '<span lang="ja">イイ加減にしとK</span>'}</p><p>${J('{運転手|うんてんしゅ}の コアラ：はち{太|た}')}</p></section>
    ${Native.isApp && Native.canBuzz() ? `<section class="card" id="nobuzz"><h2 class="t">${J('バイブで ふるえないとき')}</h2><p>${J('iPhoneの「{設定|せってい}」で、「サウンドと{触覚|しょっかく}」を ひらいてください。')}</p><p>${J('「{触覚|しょっかく}」を「{常|つね}に{再生|さいせい}」にして、「システムの{触覚|しょっかく}」を オンにすると、ふるえます。')}</p></section>` : ''}
    <section class="card"><h2 class="t">${J('データの{出|で}どころ')}</h2><p>${J('{時刻表|じこくひょう}・バス{停|てい}：{名古屋市|なごやし}「{市|し}バスGTFS-JPデータ」（2026{年|ねん}3{月|がつ}28{日|にち}{改正|かいせい}）を {使|つか}いやすい{形|かたち}に {直|なお}しました。')}<br><a target="_blank" rel="noopener" href="https://data.bodik.jp/dataset/231002_7109030000_bus-gtfs-jp">${J('データのページ')}</a>　<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/deed.ja">CC BY 4.0</a></p><p>${J('お{店|みせ}')}：© Overture Maps Foundation<br><a target="_blank" rel="noopener" href="https://docs.overturemaps.org/attribution/">overturemaps.org</a></p><p>${J('{天気|てんき}：{気象庁|きしょうちょう}の {予報|よほう}を {短|みじか}く {直|なお}しました。')}<br><a target="_blank" rel="noopener" href="https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=230000">${J('{気象庁|きしょうちょう}の {天気|てんき}{予報|よほう}')}</a></p><p>${J('{文字|もじ}')}：Zen Maru Gothic（SIL Open Font License 1.1）</p><p>${J('{漢字|かんじ}の{読|よ}み')}：Unicode Han Database © Unicode, Inc.<br><a target="_blank" rel="noopener" href="https://www.unicode.org/license.txt">Unicode License v3</a></p></section>
    ${btn('privacy', J('プライバシーポリシー'))}${CONFIG.contactEmail ? `<section class="card"><h2 class="t">${J('お{問|と}い{合|あ}わせ')}</h2><p><a href="mailto:${esc(CONFIG.contactEmail)}">${esc(CONFIG.contactEmail)}</a></p></section>` : ''}`;
  },
  privacy() {
    return back() + title('プライバシーポリシー', 'bow') + PRIVACY.map(([a, ...b]) => `<section class="card"><h2 class="t">${J(a)}</h2>${b.map(x => `<p>${J(x)}</p>`).join('')}</section>`).join('') + `<p class="sub">${J('{最後|さいご}に {直|なお}した{日|ひ}')}：${esc(CONFIG.privacyDate)}</p>`;
  }
};
const lineBtns = (id, not) => C.lines(id).filter(l => l.key !== not).map(l => btn('time', `<span class="split"><span>${headN(l.head)}<br><span class="no">${routeN(l.route)}</span></span>${poleCode(l.pole) ? `<span class="sub">${J('{乗|の}り{場|ば}')}<br><b style="font-size:24px;color:var(--hot)">${esc(poleCode(l.pole))}</b></span>` : ''}</span>`, '', `data-v="${id}" data-k="${l.key}"`)).join('');
const chooser = () => `<div class="row">${btn('locate', J('{今|いま}いる{場所|ばしょ}'), 'go')}${['名古屋駅', '栄', '金山'].map(n => btn('place', stopN(byName(n)), '', `data-v="${byName(n)}"`)).join('')}</div>${search('q-place', 'バス{停|てい}の{名前|なまえ}から')}`;
function table(l) {
  const t = C.timetable(l), hs = [...new Set(t.flatMap(c => Object.keys(c).map(Number)))].sort((a, b) => a - b), me = D.routes[l.route][0] === 'メーグル';
  return `<table class="tt"><thead><tr><th scope="col">${J('{時|じ}')}</th><th scope="col">${J('{平日|へいじつ}')}</th><th scope="col">${J('{土曜|どよう}')}</th><th scope="col">${J('{日曜|にちよう}・{休日|きゅうじつ}')}</th></tr></thead><tbody>${hs.map(h => `<tr><th scope="row">${h % 24}</th>${t.map(c => `<td>${(c[h] || []).map(m => `<span>${String(m).padStart(2, '0')}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table>${me ? `<p>${J('メーグルは、{月曜日|げつようび}が お{休|やす}みです。{月曜日|げつようび}が {祝日|しゅくじつ}のときは {走|はし}り、{次|つぎ}の{平日|へいじつ}が お{休|やす}みです。')}</p>` : ''}`;
}
// のりばの図（自分でかいた図。交通局の図は使っていない）
const num = (x, y, n) => `<g><rect x="${x - 17}" y="${y - 15}" width="34" height="30" rx="8" fill="#b84300"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">${n}</text></g>`;
const tx = (x, y, t, s = 16, a = 'middle', f = '#123a30') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="700" text-anchor="${a}" fill="${f}">${esc(P(t))}</text>`;
const gate = (x, y, k) => `<rect x="${x - 17}" y="${y - 17}" width="34" height="34" rx="8" fill="#0b6b52"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${k}</text>`;
const figNagoya = () => `<svg class="fig" viewBox="0 0 350 440" role="img" aria-label="${P('バスターミナルの{図|ず}')}">${tx(175, 24, 'きた', 17)}
<path d="M60 40H262V306H214V88H108V348H290V396H60z" fill="#eaf9f2" stroke="#0b6b52" stroke-width="4" stroke-linejoin="round"/>${tx(161, 210, 'バスが', 17)}${tx(161, 232, 'とおる ところ', 15)}
${num(161, 64, 6)}${[7, 8, 9, 10, 11, 12].map((n, i) => num(84, 100 + i * 38, n)).join('')}${[5, 4, 3, 2, 1].map((n, i) => num(238, 104 + i * 42, n)).join('')}${tx(175, 378, 'おりる ところ', 16)}
${gate(60, 372, 'A')}${gate(140, 400, 'B')}${gate(230, 400, 'B')}${gate(292, 372, 'C')}${gate(266, 84, 'D')}${gate(266, 168, 'D')}${gate(266, 252, 'D')}${tx(20, 230, 'にし', 16)}${tx(322, 174, 'KITTE', 15)}${tx(175, 436, 'JRゲートタワー', 16)}</svg>`;
const figSakae = () => `<svg class="fig" viewBox="0 0 350 450" role="img" aria-label="${P('バスターミナルの{図|ず}')}">${tx(175, 22, 'きた', 17)}
<rect x="105" y="52" width="140" height="342" rx="14" fill="#eaf9f2" stroke="#0b6b52" stroke-width="4"/>${[1, 2, 3, 4, 5, 6, 7].map((n, i) => num(214, 92 + i * 37, n)).join('')}${tx(150, 200, 'つうろ', 17)}${tx(190, 352, 'ほかの バス', 14)}
${gate(150, 52, 'C')}${gate(105, 322, 'B')}${gate(150, 394, 'A')}${tx(48, 316, 'ぎんがの', 15)}${tx(48, 336, 'ひろば', 15)}${tx(175, 438, 'みなみ', 17)}${tx(220, 416, '4A', 16)}</svg>`;

// ---- 印刷 ----
function sheet(id, key) {
  const ls = C.lines(id).filter(l => !key || l.key === key);
  return `<h1>${stopN(id)}</h1>${ls.map(l => `<section><h2>${headN(l.head)}</h2><p>${routeN(l.route)}${poleCode(l.pole) ? J('　{乗|の}り{場|ば} ') + esc(poleCode(l.pole)) : ''}</p>${table(l)}</section>`).join('')}<p>${J('なごやバスなび（{非公式|ひこうしき}）　データ：{名古屋市|なごやし} {市|し}バスGTFS-JP CC BY 4.0　2026{年|ねん}3{月|がつ}28{日|にち}{改正|かいせい}')}</p>`;
}
const pcss = 'body,#print{font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif;color:#000}section{break-inside:avoid}h2{font-size:17px;margin:14px 0 0}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #555;font-size:13px;padding:2px 4px;vertical-align:top;color:#000;background:#fff}th:first-child{width:34px}td span{display:inline-block;margin-right:6px}rt{font-size:.5em}';
function save(id) {
  const nm = D.stops[id][0], html = `<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><title>${esc(nm)} ${P('{時刻表|じこくひょう}')}</title><style>${pcss}button{font-size:22px;padding:12px 30px}@media print{button{display:none}}</style><button onclick="print()">${P('{印刷|いんさつ}する')}</button>${sheet(id)}</html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = nm + '_時刻表.html'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}

// ---- 動き ----
// 「応援」のボタンは出さない（押しつけに見えないように）。コアラを押すと 応援の画面が ひらく
let lastHtml = '';
// quiet = 時間がたったときの書き直し。中身が同じなら さわらない（読み上げの とちゅうで 場所が消えないように）
// コアラの絵は、押すと 応援の画面へ（応援の画面と、バスの合図の中では ただの絵）
const koala = h => h.replace(/<img class="(?:pic|body [bc])"[^>]*>/g, x => `<button type="button" class="koala" data-a="tips" aria-label="${P('{作|つく}っている{人|ひと}を {応援|おうえん}')}">${x}</button>`);
function render(focus, quiet) {
  const v = cur(); document.body.classList.toggle('nofuri', !furi); document.documentElement.lang = LANGS.find(l => l[0] === lang)[2];
  const f = document.activeElement, id = f && f.id, val = id && f.value, sel = id && f.selectionStart;
  const at = f && app.contains(f) && !id ? { h: f.tagName === 'H1', ...f.dataset } : null; // いま読んでいる所
  const page = (TIMED.includes(v.p) ? oldNote() : '') + (v.p === 'tips' ? pages.tips(v) : koala(pages[v.p](v))), html = page + (v.p === 'home' ? '' : `<nav class="ends2">${btn('back', J('← もどる'))}${btn('top', icon('home') + `<span>${J('トップに もどる')}</span>`)}</nav>`) + (FOOT[v.p] && !page.includes('class="body') ? `<div class="foot">${koala(pic(FOOT[v.p]))}</div>` : '');
  if (quiet && html === lastHtml) return bar();
  app.innerHTML = lastHtml = html;
  if (focus) { const h = app.querySelector('h1'); h && h.focus({ preventScroll: true }); }
  else if (id && /^q-/.test(id) && $('#' + id)) { const e = $('#' + id); e.value = val; e.focus({ preventScroll: true }); try { e.setSelectionRange(sel, sel); } catch (x) {} }
  else if (at) { const e = (!at.h && [...app.querySelectorAll('[data-a]')].find(b => b.dataset.a === at.a && b.dataset.v === at.v && b.dataset.k === at.k)) || app.querySelector('h1'); e && e.focus({ preventScroll: true }); }
  app.querySelectorAll('input').forEach(results); bar();
}
function hushTry() { if (trying) { trying = 0; Native.quiet(); } }
function go(p, o = {}) { hushTry(); Native.unhear(); cur().y = scrollY; stack.push({ p, ...o }); render(true); scrollTo(0, 0); }
function goBack() { hushTry(); Native.hush(); Native.unhear(); if ($('#alert').hidden === false) return closeAlert(); if (stack.length > 1) stack.pop(); render(true); scrollTo(0, cur().y || 0); }
function goTop() { hushTry(); Native.hush(); endVoice(); $('#alert').hidden = true; stack = [{ p: 'home' }]; render(true); scrollTo(0, 0); }
const inPlace = f => { f(cur()); render(); };
// 番号が合うバス。言葉に数字がなければ、バス停が見つからないときだけ（「栄」で 栄11 などが ならばないように）
const findRoute = (q, stops) => { const l = C.searchRoute(q); return stops && !/.[0-9０-９一二三四五六七八九十]/.test(q) ? [] : l; };
const routeBtn = i => btn('route', `<span class="split"><span><span class="no">${routeN(i)}</span></span><span class="sub">${J('このバスを {見|み}る')}</span></span>`, '', `data-v="${i}"`);
// 画面を見ない人へ: さがした結果の数を、打ちおわってから 声で知らせる
let sayT; const tellCount = (byVoice, n) => { clearTimeout(sayT); sayT = setTimeout(() => { const e = $(byVoice ? '#v-live' : '#live'); if (e) e.textContent = n ? P('%1こ {見|み}つかりました').replace('%1', n) : P('{見|み}つかりません'); }, 900); };
function results(e) {
  const v = cur(), box = $('#' + e.id + '-r'); if (!box) return; e.seen = e.value; v.q = /place|voice/.test(e.id) ? v.q : e.value;
  if (!e.value.trim()) { box.innerHTML = ''; return; }
  const byVoice = e.id === 'q-voice', among = byVoice ? ask && ask.among : e.id === 'q-dest' ? C.reachable(v.id) : null;
  const only = e.id === 'q-route' || (byVoice && ask && ask.id === 'q-route'), rs = findRoute(e.value.trim(), !only && C.search(e.value.trim(), among).length);
  if (only) { const more = rs.length ? [] : C.similarRoute(e.value.trim(), 5); tellCount(byVoice, rs.length + more.length); box.innerHTML = rs.length ? rs.map(routeBtn).join('') : more.length ? perhaps() + more.map(routeBtn).join('') : none('{見|み}つかりません。ひらがなで ためしてください。', 'surprise'); return; }
  const c = cands(e.value.trim(), among, rs, !byVoice, more === e.id + e.value);
  tellCount(byVoice, c.n); // 画面に出した数だけを言う
  const act = { 'q-dest': 'dest', 'q-fav': 'addfav', 'q-place': 'place', 'q-from': 'from', 'q-voice': ask && ask.id === 'q-from' ? 'from' : among ? 'dest' : v.p === 'near' ? 'place' : 'addfav' }[e.id];
  box.innerHTML = c.n ? candList(c, i => stopBtn(act, i), e.id) : none(among ? 'ここから {乗|の}りかえなしで {行|い}ける バス{停|てい}は {見|み}つかりません。' : '{見|み}つかりません。ひらがなで ためしてください。', 'surprise');
}
async function locate() {
  locating = true; locFail = false;
  try { const [lat, lon] = await Native.here(); place = { lat, lon }; store.set('gps', true); } catch (e) { place = null; locFail = true; }
  locating = false; if (['near', 'shops', 'home', 'pickfav'].includes(cur().p)) render();
}
const chosen = i => C.goes(i).filter(x => pickOf(i).includes(lineKey(x.route, x.head))).map(x => bound(x.route, headN(x.head))).join('');
const saveFav = () => { for (const n of Object.keys(picked)) if (!favs.includes(byName(n))) delete picked[n]; store.set('lines', picked); store.set('favs', favs.map(i => D.stops[i][0])); store.set('marks', marks.map(i => D.stops[i][0])); };
const pickDep = v => { const c = cur(), l = c.dest != null ? C.ridesTo(c.id, c.dest, now()) : C.departures(c.id, now()); return l.find(d => `${d.pole}/${d.route}/${d.head}@${d.t}` === v); };
const absTime = t => { const n = now(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 0, t).getTime() - n.getTime() + Date.now(); };
const plain = l => l.map(x => x[0]).join('');

let prices = null, tipFail = false, tipping = false;
const tipList = () => CONFIG.tips.filter(([id]) => !Native.isApp || (prices && prices[id]));
async function loadPrices() {
  try { prices = await Native.tipPrices(CONFIG.tips.map(t => t[0])); tipFail = !Object.keys(prices).length; } catch (e) { tipFail = true; }
  if (cur().p === 'tips') render();
}
// 「えーと、栄のバス停まで お願いします」のような言い方からも、バス停の名前を取り出す
// ふつうに さがして なければ、読みで さがす
// 候補を 5こまで。ぴったりでなくても、似ている名前を たして ならべる。9こからは「ほかの◯こも 見る」
let more = '';
function cands(word, among, rs, typed, all) {
  const q = heard([word], among), sure = C.search(word, among), hits = rs.length ? C.search(q, among) : typed && sure.length ? sure : C.search(q, among), hit = all || hits.length <= 8 ? hits : hits.slice(0, 5); // 8こまでは全部。9こからは 5こ＋ボタン
  // 乗りかえなしで行けないバス停を さがしたとき: 行ける中で、そのバス停に近い所を ならべる
  const far = among && !hit.length && !rs.length ? [word, q].map(t => C.search(t)[0]).find(i => i != null && among.size && !among.has(i)) : undefined;
  const round = far === undefined ? [] : C.near(...C.center(far), 2000).map(x => x.stop).filter(i => among.has(i)).slice(0, 5);
  const exact = typed && word !== fixed && hit.some(i => D.stops[i][0] === word || D.stops[i][2] === word); // 打った文字が 1つの名前と ぴったり同じなら たさない
  const like = far !== undefined || exact || rs.length || hit.length >= 5 ? [] : [...new Set([...(C.town(q) ? C.search(C.town(q), among) : []), ...C.guess(q, among), ...C.similar(q, among, 9)])].filter(i => !hit.includes(i)).slice(0, 5 - hit.length), top = rs.slice(0, 6);
  return { top, hit, far, round, like, rest: hits.length - hit.length, n: top.length + hit.length + round.length + like.length };
}
const candList = (c, b, id) => c.top.map(routeBtn).join('') + c.hit.map(b).join('') + (c.rest ? btn('allhits', F('ほかの %1こも {見|み}る', c.rest), 'more', `data-v="${id}"`) : '')
  + (c.round.length ? `<p class="sub" style="margin:0">${stopN(c.far)}<br>${J('{乗|の}りかえなしでは {行|い}けません。{近|ちか}くの {行|い}ける バス{停|てい}です。')}</p>` + c.round.map(b).join('') : '') + (c.like.length ? perhaps() + c.like.map(b).join('') : '');
const perhaps = () => `<p class="sub" style="margin:0">${J('もしかして')}</p>`;
function heard(l, among) {
  const cut = t => t.replace(/[。、．，！？!?\s]/g, '').replace(/^(えーっと|えーと|えっと|あのー?|じゃあ)+/, '').replace(/(を?お願いします|おねがいします|です|だがね|でお?降ります|でお?降りたい(です)?|に?へ?行きたい(です)?|に行きます)$/, '').replace(/(まで|から|行き|に|へ|で)$/, '').replace(/の?(バス停留所|停留所|バス停|バスてい)$/, '').replace(/(?<=..)(系|方面|あたり|周辺|の?(近く|ちかく))の?$/, '');
  // 「大曽根駅」と言っても、バス停の名前が「大曽根」なら そちらでさがす（「大曽根駅西」も いっしょに出る）
  for (const t of l) { const q = cut(t), n = q.replace(/駅$/, ''); if (n !== q && byName(q) < 0 && byName(n) >= 0 && C.search(n, among).length) return n; }
  for (const f of [t => t.trim(), cut, t => cut(t).replace(/駅(前)?$/, '')]) for (const t of l) { const q = f(t); if (q && C.search(q, among).length) return q; }
  for (const t of l) if (C.searchRoute(t).length) return t.trim();
  for (const t of l) { const q = cut(t); if (q && C.guess(q, among).length) return q; }
  return cut(l[0]) || l[0];
}
let fixed = ''; // 聞きまちがいを なおした名前（ほかの似た名前も 下に出す）
// 声だけ: そのままでは見つからない言葉を、読みの近い バス停の名前に なおす（三鷹車庫 → 猪高車庫、医者 → 一社）。まようときは なおさない
function mend(l, among) {
  const q = heard(l, among); fixed = ''; if (C.search(q, among).length || C.searchRoute(q).length) return q;
  if (among) for (const t of l) { const w = heard([t]); if (C.search(w).length) return w; } // 乗りかえなしで行けない バス停でも、合っている名前なら そのまま
  const t = l.map(x => heard([x])); let i = C.best(t, among); if (i < 0 && among) i = C.best(t);
  return i < 0 ? q : fixed = D.stops[i][0];
}
// iPhoneに「この名前を よく聞いて」と たのむ 100こ（アップルの目安が100こまで）。お気に入り・近く・おもなバス停の 順。漢字と よみの両方
function hints(page, among) {
  const at = page.id != null && among ? C.center(page.id) : place && [place.lat, place.lon], far = i => C.dist(...at, ...C.center(i));
  const big = [...D.stops.keys()].sort((a, b) => C.goes(b).length - C.goes(a).length), l = among ? [...among].sort((a, b) => far(a) - far(b)) : [...marks, ...favs, ...(at ? C.near(...at, 3000).slice(0, 15).map(x => x.stop) : []), ...big];
  const s = new Set(), name = [...new Set(l)]; for (const i of name.slice(0, 50)) { s.add(D.stops[i][0]); s.add(D.stops[i][2]); } for (const i of name.slice(50)) { if (s.size >= 100) break; s.add(D.stops[i][0]); } return [...s].slice(0, 100);
}
function voicePanel(id) {
  const a = $('#alert'); a.className = 'mini voice';
  a.innerHTML = `<div class="box"><div id="v-say" role="status"></div><div id="v-live" class="sr" role="status"></div><textarea id="q-voice" rows="1" aria-label="${P('バス{停|てい}の{名前|なまえ}')}" placeholder="${P('れい：おおぞね、きかん2')}"></textarea><div class="list" id="q-voice-r"></div>${Native.canTry() ? btn('again', icon('mic') + `<span>${J('{押|お}して {話|はな}す')}</span>`, 'ear go', `data-v="${id}"`) : ''}${btn('closealert', J('← もどる'))}</div>`; a.hidden = false;
}
function voiceSay(k, t) {
  const on = /^(on|text|wait)$/.test(k), a = $('#alert'), h = k === 'wait' ? 'すこし {待|ま}ってください' : on ? '{聞|き}いています' : k === 'denied' ? 'マイクが {使|つか}えません' : k === 'none' ? '{聞|き}きとれませんでした' : 'バス{停|てい}を さがす'; a.classList.toggle('on', on);
  $('#v-say').innerHTML = `<h2 id="alert-t">${on ? icon('mic') : ''}<span>${J(h)}</span></h2><p>${k === 'text' ? `「${esc(t)}」` : J(k === 'wait' ? 'マイクを {使|つか}う {準備|じゅんび}を しています。「{許可|きょか}」と {出|で}たら {押|お}してください。' : on ? 'バス{停|てい}の{名前|なまえ}か、バスの{番号|ばんごう}を {話|はな}してください。' : k !== 'key' ? '{通話中|つうわちゅう}や、ほかのアプリが マイクを {使|つか}っていると {聞|き}きとれません。{下|した}の らんに {文字|もじ}でも {入|い}れられます。' : Native.canTry() ? '{白|しろ}い らんに {文字|もじ}を {打|う}つか、「{押|お}して {話|はな}す」を {押|お}してください。' : '{白|しろ}い らんに {文字|もじ}を {打|う}ってください。')}</p>`;
}
const act = {
  // 声で入れる: 聞こえた文字から バス停をさがして、下に出す（えらぶのは 本人）
  // 声が とどかない スマホでも 入れられるように、同じ画面に 文字のらんも 出す（キーボードの マイクで 話せる）
  async mic(e) {
    const id = e.v, show = () => { const b = document.querySelector(`.mic[data-v="${id}"]`); if (b) b.outerHTML = micBtn(id); };
    const page = cur(), me = ask = { id, among: id === 'q-dest' ? C.reachable(page.id) : null }; let l = [], err = '';
    const keys = !e.f && (e.k || micBad || !Native.hearsWell()); voicePanel(id);
    if (keys) { me.typing = true; voiceSay('key'); return Native.touchApple || $('#q-voice').focus(); } // iPhone・iPad では、本人が らんを押す（かってに開いた キーボードでは、声が 入らないことがある）
    // 聞きまちがいを へらすヒント（iPhone）: 行けるバス停か、近くのバス停の名前
    const hint = hints(page, me.among);
    hearing = id; show(); voiceSay('wait');
    try { l = await Native.hear(hint, (k, t) => { if (k === 'slow') micBad = true; if (ask === me && !me.typing) voiceSay(k, t); }); } catch (x) { err = x.message; }
    if (ask !== me) { if (!ask) { hearing = ''; show(); } return; }
    hearing = ''; show();
    if (me.typing) return;
    if (err) { if (err === 'denied') micBad = true; return voiceSay(err); }
    micBad = false; ask = null; $('#alert').hidden = true; if (cur() !== page) return;
    const q = mend(l, me.among); if (id === 'q-top') { page.heard = q; render(); return scrollTo(0, 0); }
    const box = $('#' + id); box.value = q; results(box); if (id !== 'q-place') page.q = q; $(`#${id}-r`).scrollIntoView({ block: 'nearest' });
  },
  usual: e => go('usual', { i: +e.v }),
  tips() { tipFail = false; go('tips'); },
  tipown: () => inPlace(v => v.own = true), tipstep: e => inPlace(v => v.k = +e.v),
  async tip(e) {
    if (!Native.isApp) return showAlert('お{金|かね}は かかりません', J('ここは {確認用|かくにんよう}の ページです。アプリに なると、ここで チップが できます。'));
    if (tipping) return; tipping = true; render();
    const r = await Native.tip(e.v); tipping = false; render();
    if (r === 'ok') showAlert('ありがとう ございます！', J('はち{太|た}も、とても よろこんでいます。') + '<br>' + J('もらった {応援|おうえん}は、アプリを もっと {使|つか}いやすく {直|なお}すために {使|つか}います。'), '', 'yatta');
    else if (r === 'wait') showAlert('{確認|かくにん}を {待|ま}っています', J('{許可|きょか}が {出|で}ると、チップが {届|とど}きます。'));
    else if (r === 'fail') showAlert('チップが できませんでした', J('お{金|かね}は かかっていないか、App Storeなどの {購入|こうにゅう}の {記録|きろく}で たしかめてください。'), '', 'cry');
  },
  allhits(e) { const x = e.v === 'top' ? null : $('#' + e.v); more = e.v + (x ? x.value : cur().heard); if (x) results(x); else render(); },
  retry: () => location.reload(), back: goBack, top: goTop,
  again: e => act.mic({ v: e.v, f: 1 }), slot: () => act.mic({ v: 'q-fav', k: 1 }), // 空いている所を押すと、検索のらん（文字でも 声でも）
  near: () => go('near'), favs: () => go('favs'), shops: () => go('shops'), tickets: () => go('tickets'), routes: () => go('routes'), group(e) { const l = routeGroups()[e.v]; l.length > 1 ? go('group', { id: e.v }) : go('route', { id: l[0] }); }, terminals: () => go('terminals'), terminal: e => go('terminal', { id: e.v }), settings: () => go('settings'), about: () => go('about'), privacy: () => go('privacy'),
  stop: e => go('stop', { id: +e.v }), route: e => go('route', { id: +e.v }), paper: e => go('paper', { id: +e.v }), time: e => go('time', { id: +e.v, key: e.k }),
  // 路線の画面から: その便の時刻表をすぐ出す。終点（乗れない所）は、そこから出る便の一覧
  rstop(e) { const l = C.lines(+e.v).filter(l => l.route === +e.r && l.head === +e.h), x = l.find(l => l.pole === +e.p) || l[0]; x ? go('time', { id: +e.v, key: x.key }) : go('paper', { id: +e.v, end: 1 }); },
  locate() { place = null; locFail = false; locate(); render(); scrollTo(0, 0); },
  place(e) { const [lat, lon] = C.center(+e.v); place = { lat, lon, stop: +e.v }; cur().heard = ''; render(true); scrollTo(0, 0); },
  fav(e) { const i = +e.v; if (!favs.includes(i) && favs.length >= MAX) return go('pickfav'); favs = favs.includes(i) ? favs.filter(x => x !== i) : [...favs, i]; saveFav(); render(); },
  talk: e => talkStop(+e.v), talkride: () => talkRide(), voice(e) { voice = e.v; store.set('voice', voice); render(); talk(L => L.hello); },
  pickfav: () => go('pickfav'),
  addfav(e) { const i = +e.v, p = cur().p; cur().heard = ''; const m = cur().m || p === 'marks', L = m ? marks : favs, full = !L.includes(i) && L.length >= (m ? MARKS : MAX), n = L.includes(i) ? (p === 'pickfav' && !e.keep ? L.filter(x => x !== i) : L) : L.length < (m ? MARKS : MAX) ? [...L, i] : L; if (m) marks = n; else favs = n; saveFav(); const q = $('#q-fav'); if (q) q.value = ''; cur().q = ''; document.activeElement.blur(); if (e.a && !m && n.length > L.length && C.goes(i).length > 1) return go('lines', { id: i }); render(); scrollTo(0, 0); if (full) showAlert('いっぱいです', J(m ? '10こ {入|はい}っています。{変|か}えるときは、どれかを {外|はず}してください。' : '3つ {入|はい}っています。{変|か}えるときは、どれかを {外|はず}してください。')); },
  mark(e) { const i = +e.v; if (!marks.includes(i) && marks.length >= MARKS) return go('pickfav', { m: 1 }); marks = marks.includes(i) ? marks.filter(x => x !== i) : [...marks, i]; saveFav(); render(); },
  lines: e => go('lines', { id: +e.v }), allbus(e) { delete picked[D.stops[e.v][0]]; saveFav(); inPlace(() => {}); },
  line1(e) { const n = D.stops[e.v][0], l = picked[n] || [], a = l.includes(e.k) ? l.filter(x => x !== e.k) : [...l, e.k]; if (a.length) picked[n] = a; else delete picked[n]; saveFav(); inPlace(() => {}); },
  marks: () => go('marks'), pickmark: () => go('pickfav', { m: 1 }),
  search: () => go('search'), from(e) { inPlace(v => { v.id = +e.v; v.q = ''; }); const c = app.querySelectorAll('.card')[1]; c.tabIndex = -1; c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); }, refrom: () => { inPlace(v => { v.id = null; v.q = ''; }); scrollTo(0, 0); },
  dest(e) { const n = D.stops[+e.v][0]; store.set('dests', [n, ...store.list('dests', x => isName(x) && x !== n)].slice(0, 12)); if (cur().p === 'search') { cur().q = ''; return go('stop', { id: cur().id, dest: +e.v }); } inPlace(v => { v.dest = +e.v; v.q = ''; if (e.s) { v.sel = e.s; v.line = e.s.split('@')[0]; } else v.line = v.sel = null; }); document.activeElement.blur(); const c = app.querySelector('.card'); if (c) { c.tabIndex = -1; c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'start' }); } },
  redo: () => inPlace(v => { v.dest = v.line = v.sel = null; v.more = false; }), redoline: () => inPlace(v => v.line = v.sel = null), more: () => inPlace(v => v.more = true),
  take: e => { inPlace(v => { v.sel = e.v; v.line = e.v.split('@')[0]; }); const c = app.querySelector('.card'); c && c.scrollIntoView({ block: 'start' }); },
  head: (e) => inPlace(v => { v.head = v.head === +e.v ? null : +e.v; v.sel = v.line = null; }), pick: e => inPlace(v => v.sel = e.v),
  rhead: e => inPlace(v => { v.head = v.head === +e.v ? null : +e.v; v.way = 0; }), way: e => inPlace(v => v.way = +e.v), kind: e => inPlace(v => { v.k = +e.v; v.all = []; }), allshops: e => inPlace(v => v.all = [...(v.all || []), +e.v]),
  lang: () => go('langs'), setlang(e) { lang = e.v; store.set('lang', lang); if (isJa()) { voice = lang === 'nagoya' ? 'nagoya' : 'std'; store.set('voice', voice); } Native.hush(); goBack(); if (ride && !ride.done) startRide(); },
  furi(e) { furi = !!e.v; store.set('furi', furi); render(); },
  print(e) { $('#print').innerHTML = `<style>${pcss}</style>` + oldNote() + sheet(+e.v, e.k); Native.print(D.stops[+e.v][0] + ' 時刻表', `<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><style>${pcss}</style>${oldNote()}${sheet(+e.v, e.k)}</html>`); }, save: e => save(+e.v),
  async alarm(e) {
    Native.wake(); const d = pickDep(e.v), v = cur(); if (!d) return render();
    if (!await Native.askNotify()) return showAlert('お{知|し}らせが {使|つか}えません', 'スマホの{設定|せってい}で、このアプリの {通知|つうち}を オンにしてください。');
    const a = { id: Math.floor(Math.random() * 1e6) + 10, key: alarmKey(d), time: absTime(d.t - 5), end: absTime(d.t), stop: D.stops[v.id][0], t: C.hhmm(d.t) };
    onlyBus(); alarms.push(a); store.set('alarms', alarms); armAlarm(a, `${D.routes[d.route][0]}　${D.heads[d.head][0]}`).then(ok => { if (!ok) showAlert('お{知|し}らせが {使|つか}えません', J('お{知|し}らせを {予約|よやく}できませんでした。{画面|がめん}を ひらいたままに してください。')); }); render();
  },
  unalarm(e) { Native.cancel(+e.v); alarms = alarms.filter(a => a.id !== +e.v); store.set('alarms', alarms); render(); },
  async ride(e) {
    Native.wake(); const d = pickDep(e.v), v = cur(); if (!d) return render();
    if (!await Native.askNotify()) return showAlert('お{知|し}らせが {使|つか}えません', 'スマホの{設定|せってい}で、このアプリの {通知|つうち}を オンにしてください。');
    if (ride) await stopRide();
    const c = C.calls(d), dest = c.findIndex((x, i) => i && x.stop === v.dest);
    onlyBus(alarmKey(d)); ride = { key: alarmKey(d) + v.dest, stop: v.dest, r: C.newRide(c.map(x => [D.poles[x.pole][2], D.poles[x.pole][3], absTime(x.t)]), dest) };
    saveRide(); startRide(); render();
  },
  async shake() { // バイブ オン・オフ。オンにすると、どんな ふるえかが その場で分かる。もう予約してある合図も 直す
    shake = !shake; store.set('shake', shake); Native.setShake(shake); if (shake) Native.buzz(); render();
    for (const a of alarms.filter(a => a.time > Date.now())) { await Native.cancel(a.id); if (alarms.includes(a)) armAlarm(a); }
    const me = ride, due = me && !me.done && me.due; if (due > Date.now()) { await Native.cancel(RIDE); if (ride === me && !me.done) plan(Math.max(due, me.due)); }
  },
  async trysound() { // いきなり鳴って おどろかないように、先に 合図の音を 聞ける。もう一度押すと 止まる
    if (trying) { trying = 0; Native.quiet(); return render(); }
    const me = trying = Date.now(); render(); const end = () => { if (trying === me) { trying = 0; if (cur().p === 'stop') render(); } };
    if (!await Native.sample(end) && trying === me) { end(); showAlert('{音|おと}を {鳴|な}らせませんでした', J('もう{一度|いちど} {押|お}してください。')); } else if (trying !== me) Native.quiet();
  },
  unride: () => { stopRide(); render(); }, closealert: closeAlert
};
const armAlarm = (a, more) => Native.notifyAt(a.id, a.time, P('まもなく バスが{来|き}ます'), `${a.stop}　${P('%1{発|はつ}').replace('%1', a.t)}${more ? '　' + more : ''}`).then(ok => { if (!!a.noBell === ok) { a.noBell = !ok; bar(); } return ok; });
// 降りる合図: 位置で判断。位置が取れないときのために、時刻表の時刻でも予約しておく
const RIDE = 1, say = () => { const s = D.stops[ride.stop], n = isJa() ? s[0] : `${s[0]} (${lang === 'ko' ? Hangul.conv(s[2]) : s[3]})`; return [ride.title = P('つぎで{降|お}りるよ'), P('{次|つぎ}は %1 です').replace('%1', n)]; };
// 時刻表の時間で鳴らすときの文。たしかではないので「そろそろ」と言い、位置で見るのは続ける
const maybe = () => { const s = D.stops[ride.stop], n = isJa() ? s[0] : `${s[0]} (${lang === 'ko' ? Hangul.conv(s[2]) : s[3]})`; return [ride.soft = P('そろそろ{降|お}ります'), P('%1 が {近|ちか}いかもしれません。バスが おくれていると、まだ {先|さき}です。{外|そと}や {放送|ほうそう}で たしかめてください。').replace('%1', n)]; };
function plan(t) {
  if (ride.softDone) return;
  if (Native.isApp && ride.due && Date.now() > ride.due + 1000) { ride.softDone = true; return; } // もう鳴っている
  ride.due = t; const me = ride; Native.notifyAt(RIDE, t, ...maybe()).then(ok => { if (ride === me && !!me.noBell === ok) { me.noBell = !ok; bar(); } });
}
const saveRide = () => store.set('ride', ride && { ...ride, stop: D.stops[ride.stop][0] });
// 見はりを おわりにする時刻。時刻表の「そろそろ」が鳴ったら、3分でおわる（まだ バスで進んでいる間だけ のばす）
const offAt = () => Math.min(C.rideEnd(ride.r), Math.max(ride.due || 0, ride.r.pt || 0) + 18e4);
function startRide() {
  ride.ok = Date.now(); ride.gps = false; // さいごに 場所が分かった時刻
  plan(C.planTime(ride.r) + (ride.late || 0)); let last = 0;
  Native.track((la, lo, acc) => {
    if (!ride || ride.done) return;
    const s = C.rideStep(ride.r, la, lo, Date.now(), acc);
    if (s.fire || s.late !== null) { ride.ok = Date.now(); if (!ride.gps) { ride.gps = true; bar(); } }
    if (s.fire) { const me = ride, w = say(); ride.done = true; ride.fired = Date.now(); saveRide(); Native.until(Date.now() + 30000); Native.cancel(RIDE).then(() => ride === me && Native.notifyAt(RIDE, Date.now(), ...w)).catch(() => {}).then(() => { if (ride === me) Native.untrack(); }); } // 文は先に作る。鳴らす前に「やめる」を押したら 鳴らさない
    else if (s.late !== null && Date.now() - last > 20000) { last = Date.now(); ride.late = s.late; plan(Math.max(Date.now() + 45000, C.planTime(ride.r) + s.late)); saveRide(); Native.until(offAt()); } // おくれに合わせて予約を直す
  }, P('{降|お}りる{合図|あいず}'), P('{降|お}りるバス{停|てい}が{近|ちか}づいたら{知|し}らせます'), () => { if (ride) { ride.ok = 0; bar(); } }, offAt());
}
async function stopRide() { ride = null; store.set('ride', null); await Native.untrack(); await Native.cancel(RIDE); }
const noBell = () => `<br><small><b>${J('お{知|し}らせを {予約|よやく}できませんでした。{画面|がめん}を ひらいたままに してください。')}</b></small>`;
function bar() {
  alarms = alarms.filter(a => a.end > Date.now());
  if (ride && !ride.done && Date.now() > offAt()) stopRide(); // 降りたあと・乗らなかったときに、ずっと場所を見つづけない
  const h = ride ? `<div class="in"><span>${F('%1が {近|ちか}づいたら {知|し}らせます', stopN(ride.stop))}<br><small>${J(Date.now() - ride.ok > 60000 ? '{場所|ばしょ}が {分|わ}からないので、{時刻表|じこくひょう}の {時間|じかん}で {知|し}らせます。' : ride.gps ? '{降|お}りる{合図|あいず}は オンです' : '{場所|ばしょ}を {調|しら}べています')}</small>${ride.noBell ? noBell() : ''}</span>${btn('unride', J('オフ'))}</div>` : alarms.length ? `<div class="in"><span>${esc(alarms[0].t)} ${J('の 5{分前|ふんまえ}に お{知|し}らせ')}${alarms.some(a => a.noBell) ? noBell() : ''}</span>${btn('unalarm', J('やめる'), '', `data-v="${alarms[0].id}"`)}</div>` : '';
  Native.awake(!!(ride || alarms.length));
  if ($('#bar').innerHTML !== h) $('#bar').innerHTML = h;
}
const arrived = () => showAlert('つぎで\n{降|お}りるよ', stopN(ride.stop), canTalk() ? btn('talkride', icon('ear') + `<span>${J('{声|こえ}で {聞|き}く')}</span>`, 'ear') : '', 'c-point', true);
function showAlert(t, b, extra = '', img = '', big = false) {
  const a = $('#alert'); a.className = big ? '' : 'mini';
  a.innerHTML = `<div class="box">${img === 'yatta' ? `<div class="yatta">${pic('b-wink')}${pic('b-happy')}</div>` : img ? pic(img) : ''}<h2 id="alert-t">${J(t)}</h2>${b ? `<p>${b}</p>` : ''}${extra}${btn('closealert', J(big ? 'わかった' : '← もどる'))}</div>`; a.hidden = false; a.querySelector('button').focus();
}
function endVoice() { ask = null; hearing = ''; Native.unhear(); }
// 小さい画面が出ている間は、うしろの画面を さわれない・読まれないようにする。閉じたら、押したボタンへ もどす
let from = null;
new MutationObserver(() => {
  const on = !$('#alert').hidden, app = $('#app'), b = $('#bar'); if (on === app.inert) return; app.inert = b.inert = on;
  if (!on && (document.activeElement === document.body || $('#alert').contains(document.activeElement))) { const e = (from && [...app.querySelectorAll('[data-a]')].find(x => x.dataset.a === from.a && x.dataset.v === from.v && x.dataset.k === from.k)) || app.querySelector('h1'); e && e.focus({ preventScroll: true }); }
}).observe($('#alert'), { attributes: true, attributeFilter: ['hidden'] });
document.addEventListener('click', e => { const b = e.target.closest('#app [data-a]'); if (b) from = { ...b.dataset }; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#alert').hidden) closeAlert(); });
function closeAlert() { endVoice(); Native.still(); $('#alert').hidden = true; if (ride && ride.done) stopRide(); render(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { const said = b.closest('#q-voice-r'); if (said) { endVoice(); $('#alert').hidden = true; } act[b.dataset.a](said ? { ...b.dataset, keep: 1 } : b.dataset); } });
// 文字のらんを 押したら、キーボードの マイクと ぶつからないように 聞くのを やめる
document.addEventListener('focusin', e => { if (e.target.id === 'q-voice' && ask && !ask.typing) { ask.typing = true; Native.unhear(); voiceSay('key'); } });
// iPhone・iPad: キーボードの声が 入っている間は、画面を さわらない。0.7秒 しずかに なってから さがす
let calm; const later = e => { e.seen = e.value; clearTimeout(calm); calm = setTimeout(() => { if (e.isConnected) results(e); }, 700); };
document.addEventListener('input', e => { if (/^q-/.test(e.target.id)) Native.touchApple ? later(e.target) : results(e.target); });
setInterval(() => { const e = document.activeElement; if (e && /^q-/.test(e.id) && e.value !== (e.seen || '')) Native.touchApple ? later(e) : results(e); }, 400); // キーボードの声は、入力の合図が 来ないことがある
let shown = '';
function tick() {
  // 画面を閉じている間に 合図が鳴ったあと、アプリを開いた: 10分以内なら 同じ合図を画面に出す。それより後なら おわりにする
  if (ride && ride.done && !document.hidden && $('#alert').hidden) { const past = Date.now() - (ride.fired || 0); if (past > 6e5) stopRide(); else if (past > 1500) arrived(); }
  const m = C.hhmm(now().getHours() * 60 + now().getMinutes()); bar(); if (m !== shown) { shown = m; if (!/^q-/.test((document.activeElement || {}).id || '') && $('#alert').hidden && ['home', 'stop', 'favs', 'usual', 'marks'].includes(cur().p)) render(false, true); } }

// 古いページと 新しい部品が まざっていたら、読みなおす（くり返さないように、30秒に1回まで）
function mixed() {
  if (!window.__swap && document.documentElement.dataset.v === CONFIG.build) return false;
  try { if (Date.now() - (+sessionStorage.getItem('nbn.re') || 0) < 30000) return false; sessionStorage.setItem('nbn.re', Date.now()); } catch (e) { return false; }
  location.reload(); return true;
}
(async () => {
  if (mixed()) return;
  try {
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    const [b, s] = await Promise.all([get('data/bus.json'), get('data/shops.json').catch(() => null)]); // お店のデータだけ だめなときも、バスは見られるように
    C.load(b); D = C.D; shops = s;
  } catch (e) { app.innerHTML = `<div class="wait">${pic('cry')}${J('よみこめませんでした。')}<br>${btn('retry', J('もういちど ためす'))}</div>`; return; }
  if (mixed()) return;
  // 名前でおぼえておく（ダイヤ改正で番号が変わっても、お気に入りが残るように）
  favs = store.list('favs', isName).map(byName).filter(i => i >= 0).slice(0, MAX); marks = store.list('marks', isName).map(byName).filter(i => i >= 0).slice(0, MARKS);
  { const o = store.get('lines', {}); if (o && typeof o === 'object') for (const i of favs) { const n = D.stops[i][0], l = Array.isArray(o[n]) ? o[n].filter(k => C.goes(i).some(x => lineKey(x.route, x.head) === k)) : []; if (l.length) picked[n] = l; } } // 時刻表が変わって なくなったバスは 外す
  await Native.init({ back: goBack, end() { if (ride && !ride.done) { stopRide(); render(); } }, alert(t, body) {
    if (ride && t === ride.title) { ride.done = true; Native.untrack(); arrived(); }
    else if (ride && t === ride.soft) { ride.softDone = true; saveRide(); showAlert('そろそろ\n{降|お}ります', `${stopN(ride.stop)}<br><small>${J('{時刻表|じこくひょう}の {時間|じかん}で {知|し}らせています。バスが おくれていると、まだ {先|さき}です。{外|そと}や バスの {放送|ほうそう}で たしかめてください。')}</small>`, '', 'c-point', true); }
    else { const a = alarms.find(x => body.startsWith(x.stop)); if (a) showAlert('まもなく\nバスが{来|き}ます', stopN(byName(a.stop)) + '　' + esc(a.t), '', 'c-driver', true); }
  } });
  alarms = alarms.filter(a => a.time > Date.now()); if (alarms.length > 1) onlyBus(alarms[alarms.length - 1].key); alarms.forEach(a => armAlarm(a)); // 前の版で ためていた人の分も 1本に
  const r = store.get('ride', null);
  if (r && !r.done && byName(r.stop) >= 0 && r.r && r.r.dest > 0 && Array.isArray(r.r.pts) && Array.isArray(r.r.len) && r.r.pts[r.r.dest] && C.rideEnd(r.r) > Date.now()) { ride = { ...r, stop: byName(r.stop) }; startRide(); } else store.set('ride', null);
  shown = C.hhmm(now().getHours() * 60 + now().getMinutes()); render(); if (store.get('gps') && favs.length > 1) locate(); setInterval(tick, 5000); document.addEventListener('visibilitychange', tick);
  if (Native.isSite && navigator.serviceWorker) {
    // 新しい中身が とどいたら、ひらいてすぐ・最初の画面にいるときだけ、読みなおす
    const had = !!navigator.serviceWorker.controller, t0 = Date.now(); let once = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && !ride && !alarms.length && stack.length === 1 && Date.now() - t0 < 20000) { once = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.__app = { talk, stopSay, ABROAD, showAlert, miss, set(l) { lang = l; render(); }, act, go, now, cur, stack, get ride() { return ride; } };
})();
}
