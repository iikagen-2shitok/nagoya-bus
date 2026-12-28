// スマホの機能（位置・通知・バイブ）。アプリの中では Capacitor、ブラウザでは画面の中のお知らせを使う。
'use strict';
const Native = (() => {
  const cap = window.Capacitor, P = (cap && cap.Plugins) || {}, isApp = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  // ウェブアプリとして みんなに出している場所（チップなど、アプリでしか使えないものを出さない）
  const isSite = !isApp && /\.github\.io$/.test(location.hostname);
  const timers = {}; let onAlert = () => {}, ctx;
  // ボタンを押したときに音の準備をしておく（スマホは、押したあとでないと音が出せない）
  function wake() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (e) {} }
  function ring() {
    try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {}
    if (!ctx) return;
    try { [0, .25, .5].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(.001, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(.3, ctx.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d + .22); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + .25); }); } catch (e) {}
  }
  const alertNow = (title, body) => { ring(); onAlert(title, body); };
  async function askNotify() {
    if (!isApp || !P.LocalNotifications) return true;
    const r = await P.LocalNotifications.requestPermissions(); return r.display === 'granted';
  }
  // 決まった時刻に知らせる
  async function notifyAt(id, time, title, body) {
    clearTimeout(timers[id]);
    const wait = Math.max(0, time - Date.now());
    if (isApp && P.LocalNotifications) await P.LocalNotifications.schedule({ notifications: [{ id, title, body, sound: 'default', channelId: 'bus', schedule: { at: new Date(Date.now() + Math.max(wait, 500)), allowWhileIdle: true } }] });
    else if (wait < 2 ** 31) timers[id] = setTimeout(() => alertNow(title, body), wait);
  }
  async function cancel(id) { clearTimeout(timers[id]); if (isApp && P.LocalNotifications) try { await P.LocalNotifications.cancel({ notifications: [{ id }] }); } catch (e) {} }

  function here() {
    const opt = { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 };
    if (isApp && P.Geolocation) return P.Geolocation.getCurrentPosition(opt).then(p => [p.coords.latitude, p.coords.longitude]);
    return new Promise((ok, ng) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), ng, opt) : ng(new Error('no gps')));
  }
  let watch;
  // 乗っている間の位置。アプリでは、画面をとじていても続く
  async function track(cb, title, message, lost = () => {}) {
    await untrack();
    // 「使っている間だけ」の許可で足りる（合図は 画面を開いているときに始めるので）。「いつも」は もらわない
    if (isApp && P.Geolocation) try { await P.Geolocation.requestPermissions({ permissions: ['location'] }); } catch (e) {}
    if (isApp && P.BackgroundGeolocation) { watch = ['bg', await P.BackgroundGeolocation.addWatcher({ backgroundTitle: title, backgroundMessage: message, requestPermissions: false, stale: false, distanceFilter: 15 }, (l, e) => l ? cb(l.latitude, l.longitude, l.accuracy) : e && lost())]; }
    else if (navigator.geolocation) watch = ['web', navigator.geolocation.watchPosition(p => cb(p.coords.latitude, p.coords.longitude, p.coords.accuracy), lost, { enableHighAccuracy: true, maximumAge: 5000 })];
    else lost();
  }
  async function untrack() { const w = watch; watch = null; if (!w) return; if (w[0] === 'bg') await P.BackgroundGeolocation.removeWatcher({ id: w[1] }); else navigator.geolocation.clearWatch(w[1]); }
  async function init(cb) {
    onAlert = cb.alert;
    if (!isApp) return;
    if (P.LocalNotifications) {
      try { await P.LocalNotifications.createChannel({ id: 'bus', name: 'バスのお知らせ', importance: 5, vibration: true }); } catch (e) {}
      P.LocalNotifications.addListener('localNotificationReceived', n => onAlert(n.title, n.body));
    }
    if (P.App) P.App.addListener('backButton', cb.back);
  }
  // 声。アプリ（Android）では TextToSpeech、そのほかは スマホに入っている声
  const synth = window.speechSynthesis; let turn = 0;
  if (synth) synth.getVoices();
  const canSpeak = () => !!((isApp && P.TextToSpeech) || (synth && window.SpeechSynthesisUtterance));
  function hush() { turn++; try { isApp && P.TextToSpeech ? P.TextToSpeech.stop() : synth && synth.cancel(); } catch (e) {} }
  // ことばごとの声。台湾は台湾の声、なければ ほかの中国語（広東語の香港は使わない）
  const WANT = { 'ja-JP': [/^ja/i, /Kyoko|O-ren|Nanami|Google|female/i], 'en-US': [/^en/i, /Samantha|Ava|Allison|Google US|Aria|Jenny/i, /^en.US/i], 'ko-KR': [/^ko/i, /Yuna|Google|SunHi/i], 'zh-CN': [/^(zh|cmn)(?!.*(HK|yue))/i, /Ting-?ting|Google|Xiaoxiao/i, /CN|Hans/i], 'zh-TW': [/^(zh|cmn)(?!.*(HK|yue))/i, /Mei-?jia|Google|HsiaoChen/i, /TW|Hant/i] };
  function pickVoice(l) {
    const [is, good, near] = WANT[l]; let v = synth.getVoices().filter(v => is.test(v.lang)); const n = near ? v.filter(v => near.test(v.lang)) : v; if (n.length) v = n;
    return v.find(v => good.test(v.name)) || v.find(v => v.default) || v[0] || null;
  }
  // その声が スマホに入っているか（まだ分からないときは、あることにする）
  async function hasVoice(l) {
    try { if (isApp && P.TextToSpeech) return (await P.TextToSpeech.isLanguageSupported({ lang: l })).supported; } catch (e) { return true; }
    return !synth.getVoices().length || !!pickVoice(l);
  }
  // parts = [{ text, lang }] を順番に話す。とちゅうで hush すると止まる
  async function speak(parts, { pitch, rate }) {
    hush(); const me = ++turn;
    if (isApp && P.TextToSpeech) { for (const { text, lang } of parts) { if (me !== turn) return; try { await P.TextToSpeech.speak({ text, lang, pitch, rate, category: 'playback' }); } catch (e) {} } return; }
    parts.forEach(({ text, lang }) => { const u = new SpeechSynthesisUtterance(text); u.voice = pickVoice(lang); u.lang = u.voice ? u.voice.lang.replace('_', '-') : lang; u.pitch = pitch; u.rate = rate; synth.speak(u); });
  }
  // 声で入れる。アプリでは SpeechRecognition プラグイン（iOS は Info.plist に マイクと音声認識の説明が必要）、ブラウザでは内蔵のもの。
  // 話しおわって 1.5秒 しずかになったら終わり。返すのは、聞こえた文字の候補。だめなときは 'denied' か 'none' で失敗
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let endHear = null;
  const canHear = () => !!((isApp && P.SpeechRecognition) || (!isApp && Rec));
  const unhear = () => { if (endHear) endHear(); };
  async function hear(hints) {
    unhear(); hush(); const R = isApp ? P.SpeechRecognition : null;
    if (R) { let r; try { r = await R.requestPermissions(); } catch (e) {} if (!r || r.speechRecognition !== 'granted') throw new Error('denied'); }
    return new Promise((ok, ng) => {
      let got = [], quiet, over = false, rec; const subs = [];
      const end = err => {
        if (over) return; over = true; endHear = null; clearTimeout(quiet); clearTimeout(limit);
        try { R ? Promise.resolve(R.stop()).catch(() => {}) : rec && rec.abort(); } catch (e) {}
        subs.forEach(s => Promise.resolve(s).then(x => x && x.remove()).catch(() => {}));
        got.length ? ok(got) : ng(new Error(err || 'none'));
      };
      const limit = setTimeout(end, 10000), take = l => { if (over || !l || !l.length) return; got = l.filter(Boolean); clearTimeout(quiet); quiet = setTimeout(end, 1500); };
      endHear = () => end();
      if (R) {
        subs.push(R.addListener('partialResults', e => take(e.matches)));
        R.start({ language: 'ja-JP', maxResults: 5, partialResults: true, popup: false, contextualStrings: hints }).then(r => take(r && r.matches), () => end('none'));
      } else {
        rec = new Rec(); rec.lang = 'ja-JP'; rec.interimResults = true; rec.maxAlternatives = 5;
        rec.onresult = e => { const r = e.results[e.results.length - 1]; take([...r].map(x => x.transcript)); if (r.isFinal) end(); };
        rec.onerror = e => end(/not-allowed|service-not-allowed|audio-capture/.test(e.error) ? 'denied' : 'none'); rec.onend = () => end();
        try { rec.start(); } catch (e) { end('denied'); }
      }
    });
  }
  // 画面を消さない（ブラウザでは、画面が消えると お知らせが止まるため）
  let lock = null, stay = false;
  async function awake(on) { stay = on; if (isApp || !navigator.wakeLock) return; try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!stay) lock.release(); } else if (!on && lock) await lock.release(); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (stay && document.visibilityState === 'visible') awake(true); });
  // 印刷。アプリでは iPhone の印刷画面、ブラウザでは window.print
  const canSave = !isApp;
  const print = (title, html) => isApp && P.Printer ? P.Printer.print({ title, html }).catch(() => {}) : window.print();
  // チップ（アプリの中だけ）。値段は、お店（App Store / Google Play）が返す表示をそのまま使う
  const shop = isApp ? P.NativePurchases : null;
  async function tipPrices(ids) { const { products } = await shop.getProducts({ productIdentifiers: ids, productType: 'inapp' }); return Object.fromEntries(products.map(p => [p.identifier, p.priceString])); }
  // 'ok' / 'cancel'（自分でやめた） / 'wait'（家族の許可まちなど） / 'fail'
  async function tip(id) {
    try { await shop.purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1, isConsumable: true }); return 'ok'; }
    catch (e) { const m = `${e && e.code} ${e && e.message}`; return /cancel/i.test(m) ? 'cancel' : /pending/i.test(m) ? 'wait' : 'fail'; }
  }
  const apple = /iPad|iPhone|Mac/.test(navigator.userAgent);
  const mapUrl = (lat, lon, name) => apple ? `https://maps.apple.com/?ll=${lat},${lon}&q=${encodeURIComponent(name)}` : `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  return { isApp, isSite, awake, canSave, print, wake, init, askNotify, notifyAt, cancel, here, track, untrack, mapUrl, alertNow, canSpeak, hasVoice, speak, hush, canHear, hear, unhear, tipPrices, tip };
})();
