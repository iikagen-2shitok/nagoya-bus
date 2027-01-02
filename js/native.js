// スマホの機能（位置・通知・バイブ）。アプリの中では Capacitor、ブラウザでは画面の中のお知らせを使う。
'use strict';
const Native = (() => {
  const cap = window.Capacitor, P = (cap && cap.Plugins) || {}, isApp = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  // ウェブアプリとして みんなに出している場所（チップなど、アプリでしか使えないものを出さない）
  const isSite = !isApp && /\.github\.io$/.test(location.hostname);
  const timers = {}; let onAlert = () => {}, ctx, tune, tuned, playing;
  // ボタンを押したときに音の準備をしておく（スマホは、押したあとでないと音が出せない）
  function wake() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); if (!tune) { tune = 1; tuned = fetch('aizu.mp3').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { tune = b; }).catch(() => { tune = null; }); } } catch (e) {} }
  const quiet = () => { try { playing && playing.stop(); } catch (e) {} playing = null; };
  // 「音を ためす」: 本番と同じ曲を鳴らす。おわったら（止めたら）done。鳴らせなければ false
  async function sample(done) {
    wake(); await tuned; if (!tune || !tune.duration) return false;
    try { quiet(); const me = playing = ctx.createBufferSource(); me.buffer = tune; me.onended = () => { if (playing === me) playing = null; done(); }; me.connect(ctx.destination); me.start(); return true; } catch (e) { return false; }
  }
  // 「わかった」を押したら 音を止める
  function ring() {
    try { shake && navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {}
    if (!ctx) return;
    if (tune && tune.duration) try { quiet(); playing = ctx.createBufferSource(); playing.buffer = tune; playing.connect(ctx.destination); playing.start(); return; } catch (e) {}
    // 曲が まだ用意できていないときは、かんたんな音
    try { [0, .25, .5].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(.001, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(.3, ctx.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d + .22); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + .25); }); } catch (e) {}
  }
  // バイブ オン・オフ: オンなら、合図のあとに くり返し ふるえる（オフでも、iPhoneの設定で 通知そのものが1回ふるえることはある）
  let shake = true; const setShake = v => { shake = v; };
  // iPad は ふるえる部品が ないので、ボタンを出さない（iPhone の名乗りにも「like Mac OS X」と入っているので、Macintosh で見分ける）
  const canBuzz = () => !!(isApp ? P.Buzz && !/iPad/.test(navigator.userAgent) && !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) : navigator.vibrate && /Android/i.test(navigator.userAgent));
  function buzz() { // 3回 ふるえる
    if (!isApp) { try { navigator.vibrate([500, 300, 500, 300, 500]); } catch (e) {} return; }
    if (canBuzz()) try { P.Buzz.buzz().catch(() => {}); } catch (e) {}
  }
  const alertNow = (title, body) => { ring(); if (isApp && shake) buzz(); onAlert(title, body); };
  async function askNotify() {
    if (!isApp || !P.LocalNotifications) return true;
    const r = await P.LocalNotifications.requestPermissions(); return r.display === 'granted';
  }
  // 同じ番号の 予約と取り消しは、押した順に1つずつ行う（予約の途中で「やめる」を押しても、あとから予約が のこらないように）
  // 3秒たっても返事がなければ 先へ進み、おくれて終わったときは いちばん新しい操作を もう一度する
  const line = {}, last = {}, gen = {};
  function inLine(id, run) {
    last[id] = run;
    return line[id] = (line[id] || Promise.resolve()).then(() => {
      let over = false; const work = run(); work.then(() => { if (over && last[id] !== run) inLine(id, last[id]); });
      return Promise.race([work, new Promise(ok => setTimeout(() => { over = true; ok(false); }, 3000))]);
    });
  }
  // 通知は1回しか ふるえないので、あとから3回 つづけて出して 気づきやすくする（音の曲が とちゅうで切れないように、おわってから）
  // 番号は id に NEXT を足したもの。画面を開いている人が「わかった」を押したら、のこりは とめる
  const NEXT = 1e7, ids = id => [0, 1, 2, 3].map(k => id + k * NEXT); let rung = 0; const due = {};
  const notes = (id, at, title, body) => (shake ? [0, 7500, 10000, 12500] : [0]).map((ms, k) => ({ id: id + k * NEXT, title, body, sound: k ? 'muon.wav' : 'aizu.wav', channelId: 'bus', threadIdentifier: 'bus', schedule: { at: new Date(at + ms), allowWhileIdle: true } }));
  function still() {
    quiet(); const id = rung; rung = 0; if (!isApp || !P.LocalNotifications || !id) return;
    inLine(id, async () => { try { await P.LocalNotifications.cancel({ notifications: ids(id).slice(1).map(id => ({ id })) }); await P.LocalNotifications.removeAllDeliveredNotifications(); } catch (e) {} });
  }
  // 画面を消している間に鳴って、すぐ アプリを開いた: もう気づいたので、のこりの ふるえを とめる
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; const t = Date.now(), id = Object.keys(due).find(k => t > due[k] && t < due[k] + 15000); if (id) { rung = +id; still(); } });
  // 決まった時刻に知らせる。スマホに予約できなかったら false（アプリを開いている間だけは、かわりに ここで鳴らす）
  async function notifyAt(id, time, title, body) {
    clearTimeout(timers[id]); const me = gen[id] = (gen[id] || 0) + 1; due[id] = time;
    const ring = () => { clearTimeout(timers[id]); const wait = Math.max(0, time - Date.now()); if (wait < 2 ** 31) timers[id] = setTimeout(() => alertNow(title, body), wait); };
    if (!isApp || !P.LocalNotifications) { ring(); return !isApp; }
    const ok = await inLine(id, async () => {
      if (me !== gen[id]) return true; // もう やめたか、新しい予約に かわった
      try { await P.LocalNotifications.schedule({ notifications: notes(id, Math.max(time, Date.now() + 500), title, body) }); return true; } catch (e) { return false; }
    });
    if (me !== gen[id]) return true;
    if (!ok) ring();
    return ok;
  }
  async function cancel(id) {
    clearTimeout(timers[id]); gen[id] = (gen[id] || 0) + 1; delete due[id];
    if (isApp && P.LocalNotifications) await inLine(id, async () => { try { await P.LocalNotifications.cancel({ notifications: ids(id).map(id => ({ id })) }); } catch (e) {} });
  }

  function here() {
    const opt = { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 };
    if (isApp && P.Geolocation) return P.Geolocation.getCurrentPosition(opt).then(p => [p.coords.latitude, p.coords.longitude]);
    return new Promise((ok, ng) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), ng, opt) : ng(new Error('no gps')));
  }
  let watch, turnW = 0; // turnW: はじめている途中で やめたとき、見はりを残さないための番号
  // 乗っている間の位置。アプリでは、画面をとじていても続く
  let onLoc = null, onLost = null; // iPhone: 見はりは いつも1つ（RideGps）
  const until = at => { if (isApp && P.RideGps && onLoc) try { P.RideGps.until({ until: at }).catch(() => {}); } catch (e) {} };
  async function track(cb, title, message, lost = () => {}, end = 0) {
    await untrack(); const me = turnW; let ok = true;
    // 「使っている間だけ」の許可で足りる（合図は 画面を開いているときに始めるので）。「いつも」は もらわない
    if (isApp && P.Geolocation) try { const r = await P.Geolocation.requestPermissions({ permissions: ['location'] }); ok = !r || r.location !== 'denied'; } catch (e) { ok = false; }
    if (me !== turnW) return;
    if (!ok) lost(); // それでも下で始めてみる（あとから許可されることがある）
    if (isApp && P.RideGps) { onLoc = cb; onLost = lost; try { await P.RideGps.start({ until: end || Date.now() + 108e5 }); } catch (e) { if (me === turnW) lost(); } }
    else if (isApp && P.BackgroundGeolocation) {
      let id; try { id = await P.BackgroundGeolocation.addWatcher({ backgroundTitle: title, backgroundMessage: message, requestPermissions: false, stale: false, distanceFilter: 15 }, (l, e) => l ? cb(l.latitude, l.longitude, l.accuracy) : e && lost()); } catch (e) { if (me === turnW) lost(); return; }
      if (me !== turnW) { try { await P.BackgroundGeolocation.removeWatcher({ id }); } catch (e) {} return; }
      watch = ['bg', id];
    }
    else if (navigator.geolocation) watch = ['web', navigator.geolocation.watchPosition(p => cb(p.coords.latitude, p.coords.longitude, p.coords.accuracy), lost, { enableHighAccuracy: true, maximumAge: 5000 })];
    else lost();
  }
  async function untrack() {
    turnW++; const w = watch; watch = null; onLoc = onLost = null;
    if (isApp && P.RideGps) { try { await P.RideGps.stop(); } catch (e) {} return; } // 番号に たよらず、いつでも 全部止める
    if (!w) return; if (w[0] === 'bg') { try { await P.BackgroundGeolocation.removeWatcher({ id: w[1] }); } catch (e) {} } else navigator.geolocation.clearWatch(w[1]); }
  async function init(cb) {
    onAlert = cb.alert;
    if (!isApp) return;
    if (P.RideGps) try { await P.RideGps.stop(); await P.RideGps.addListener('loc', l => onLoc && onLoc(l.latitude, l.longitude, l.accuracy)); await P.RideGps.addListener('lost', () => onLost && onLost()); await P.RideGps.addListener('end', () => { onLoc = onLost = null; cb.end && cb.end(); }); } catch (e) {} // 画面が作り直されたとき、前の見はりを 止めてから始める
    if (P.LocalNotifications) {
      try { await P.LocalNotifications.createChannel({ id: 'bus', name: 'バスのお知らせ', importance: 5, vibration: true, sound: 'aizu.wav' }); } catch (e) {}
      try { await P.LocalNotifications.addListener('localNotificationReceived', n => { if (n.id >= NEXT) return; rung = n.id; if (shake) buzz(); onAlert(n.title, n.body); }); } catch (e) {}
    }
    if (P.App) try { await P.App.addListener('backButton', cb.back); } catch (e) {}
  }
  // 声。アプリ（Android）では TextToSpeech、そのほかは スマホに入っている声
  const synth = window.speechSynthesis; let turn = 0, saying = [];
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
    const talking = !!(synth && (synth.speaking || synth.pending)); hush(); const me = ++turn;
    if (isApp && P.TextToSpeech) { for (const { text, lang } of parts) { if (me !== turn) return; try { await P.TextToSpeech.speak({ text, lang, pitch, rate, category: 'playback' }); } catch (e) {} } return; }
    // 止めてすぐ話すと、iPhone・iPad では 声が出ないことがある。少し待つ。saying は、話しおわる前に 消えないように
    const go = () => { if (me !== turn) return; saying = []; if (synth.paused) synth.resume();
      parts.forEach(({ text, lang }) => { const u = new SpeechSynthesisUtterance(text); u.voice = pickVoice(lang); u.lang = u.voice ? u.voice.lang.replace('_', '-') : lang; u.pitch = pitch; u.rate = rate; saying.push(u); synth.speak(u); }); };
    talking ? setTimeout(go, 200) : go();
  }
  // 声で入れる。アプリでは SpeechRecognition プラグイン（iOS は Info.plist に マイクと音声認識の説明が必要）、ブラウザでは内蔵のもの。
  // 話しおわって 1.5秒 しずかになったら終わり。返すのは、聞こえた文字の候補。だめなときは 'denied' か 'none' で失敗
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let endHear = null, busy = null;
  // iPhone・iPad の ブラウザでは、中に あっても 動かないことがある（返事が まったく来ない）。そのときは キーボードの マイクで 入れる
  const touchApple = /iPad|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const canHear = () => !!((isApp && P.SpeechRecognition) || (!isApp && (Rec || touchApple)));
  const canTry = () => isApp || !!Rec;
  const hearsWell = () => isApp || !!(Rec && !navigator.standalone); // iPhone の Safari で 本当に聞きとれた（マイクが ほかで使われていないとき）。ホーム画面に置いた形は まだ分からない
  const unhear = () => { if (endHear) endHear(); };
  async function hear(hints, tell = () => {}) {
    unhear(); hush(); const R = isApp ? P.SpeechRecognition : null;
    if (R) { let r; try { r = await R.requestPermissions(); } catch (e) {} if (!r || r.speechRecognition !== 'granted') throw new Error('denied'); }
    if (busy) await busy; // 前の聞きとりが 終わりきるまで待つ（すぐ始めると、iPhone・iPad では止まってしまう）
    return new Promise((ok, ng) => {
      let got = [], quiet, limit, again, slow, over = false, rec = null, tries = 0; const subs = [];
      const away = () => { if (document.visibilityState === 'hidden') end(); };
      const end = err => {
        if (over) return; over = true; endHear = null; clearTimeout(quiet); clearTimeout(limit); clearTimeout(again); clearTimeout(slow); document.removeEventListener('visibilitychange', away);
        try { if (R) Promise.resolve(R.stop()).catch(() => {}); else if (rec) { const r = rec; r.onresult = r.onerror = r.onstart = r.onaudiostart = null; if (!r.ended) { const w = busy = new Promise(f => { r.onend = f; setTimeout(f, 700); }).then(() => { if (busy === w) busy = null; }); r.abort(); } } } catch (e) {}
        subs.forEach(s => Promise.resolve(s).then(x => x && x.remove()).catch(() => {}));
        got.length ? ok(got) : ng(new Error(err || 'none'));
      };
      // 時間を数えるのは、マイクが動きだしてから（はじめての「許可しますか」を 読んでいる間は 数えない）
      const from = ms => { clearTimeout(limit); limit = setTimeout(end, ms); };
      const take = l => { if (over || !l) return; l = l.filter(Boolean); if (!l.length) return; got = l; clearTimeout(slow); tell('text', l[0]); clearTimeout(quiet); quiet = setTimeout(end, 1500); };
      endHear = () => end(); document.addEventListener('visibilitychange', away);
      if (R) {
        from(10000); subs.push(R.addListener('partialResults', e => take(e.matches)));
        R.start({ language: 'ja-JP', maxResults: 5, partialResults: true, popup: false, contextualStrings: hints }).then(r => take(r && r.matches), () => end('none'));
        return;
      }
      const go = () => {
        if (over) return; const r = rec = new Rec(), t0 = Date.now(); let began = 0; tries++;
        r.lang = 'ja-JP'; r.interimResults = true; r.maxAlternatives = 5; from(60000);
        clearTimeout(slow); slow = setTimeout(() => tell('slow'), 9000); // 9秒たっても マイクが動きださなければ、べつの入れ方も 見せる（聞くのは 続ける。本物の iPhone では 動きだすまで 3.5秒 かかった）
        // 10秒 何も来なければ 止めて、のこりの文字を 少しだけ待つ（止めてから 文字をくれる iPhone がある）
        r.onstart = r.onaudiostart = () => { if (began) return; began = Date.now(); clearTimeout(slow); tell('on'); clearTimeout(limit); limit = setTimeout(() => { try { r.stop(); } catch (e) {} from(1500); }, 10000); };
        r.onresult = e => { const all = [...e.results], z = all[all.length - 1], join = all.length > 1 ? [all.map(x => x[0].transcript).join('')] : []; take([...join, ...[...z].map(x => x.transcript)]); if (z.isFinal && got.length) end(); };
        r.onerror = e => { if (/not-allowed|audio-capture/.test(e.error)) end('denied'); }; // ほかは onend で
        r.onend = () => { r.ended = true; if (over || r !== rec) return; if (!got.length && tries < 3 && Date.now() - (began || t0) < 2500) again = setTimeout(go, 300); else end(); }; // 始まってすぐ止まったときは、自分で やりなおす
        try { r.start(); } catch (e) { r.ended = true; if (tries < 3) again = setTimeout(go, 400); else end('none'); }
      };
      go();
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
  return { quiet, still, sample, setShake, canBuzz, buzz, isApp, isSite, awake, canSave, print, wake, init, askNotify, notifyAt, cancel, here, track, untrack, until, mapUrl, alertNow, canSpeak, hasVoice, speak, hush, canHear, touchApple, canTry, hearsWell, hear, unhear, tipPrices, tip };
})();
