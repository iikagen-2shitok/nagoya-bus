// 時刻表の計算。画面には さわらない（テストしやすくするため）。
'use strict';
const Core = (() => {
  let D, at = [], polesOf = [], cum = [];
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const addDay = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  function load(data) {
    D = data; at = D.stops.map(() => []); polesOf = D.stops.map(() => []); cum = [];
    D.poles.forEach((p, i) => polesOf[p[0]].push(i));
    // 乗れるところだけ。終点と、終点と同じ名前のバス停しか残っていないところは のぞく
    D.pats.forEach((p, i) => { const end = stopOf(p[2][p[2].length - 1]); let n = p[2].length - 1; while (n > 0 && stopOf(p[2][n]) === end) n--; p[2].forEach((pole, pos) => { if (pos <= n || (pos < p[2].length - 1 && stopOf(pole) !== end)) at[stopOf(pole)].push([i, pos]); }); });
  }
  // profs[f] を、始発からの分に直す
  const offs = f => cum[f] || (cum[f] = D.profs[f].reduce((a, x) => (a.push(a[a.length - 1] + x), a), [0]));

  // その日に走る「運行日の種類」
  function services(date) {
    const on = new Set();
    D.cal.forEach(([, days], i) => { if (days[date.getDay()] === '1') on.add(i); });
    (D.exc[ymd(date)] || []).forEach(([s, add]) => add ? on.add(s) : on.delete(s));
    return on;
  }
  const expired = date => ymd(date) > D.to;
  const stopOf = pole => D.poles[pole][0];

  // あるバス停から出る便。t は「きょうの0時からの分」。夜中0時すぎは、きのうの便も見る。
  function departures(stop, now, filter) {
    const m = now.getHours() * 60 + now.getMinutes(), res = [];
    const days = m < 240 ? [[addDay(now, -1), -1440], [now, 0]] : [[now, 0]];
    for (const [day, shift] of days) {
      const on = services(day);
      for (const [pat, pos] of at[stop]) {
        const p = D.pats[pat];
        if (pos === p[2].length - 1 || (filter && !filter(pat, pos))) continue;
        for (const [s, list] of D.trips[pat]) {
          if (!on.has(s)) continue;
          for (let i = 0; i < list.length; i += 2) {
            const t = list[i] + offs(list[i + 1])[pos] + shift;
            if (t >= m) res.push({ t, pat, pos, prof: list[i + 1], t0: list[i] + shift, route: p[0], head: p[1], pole: p[2][pos] });
          }
        }
      }
    }
    return res.sort((a, b) => a.t - b.t || a.pat - b.pat);
  }
  // 便が とまるバス停（乗るところから終点まで）
  function calls(dep) {
    const o = offs(dep.prof);
    return D.pats[dep.pat][2].slice(dep.pos).map((pole, i) => ({ pole, stop: stopOf(pole), t: dep.t0 + o[dep.pos + i] }));
  }
  // ここから乗りかえなしで行けるバス停
  function reachable(stop) {
    const s = new Set();
    for (const [pat, pos] of at[stop]) D.pats[pat][2].slice(pos + 1).forEach(p => s.add(stopOf(p)));
    s.delete(stop); return s;
  }
  const alightIndex = (dep, dest) => D.pats[dep.pat][2].findIndex((p, i) => i > dep.pos && stopOf(p) === dest);
  function ridesTo(stop, dest, now) {
    return departures(stop, now, (pat, pos) => {
      const q = D.pats[pat][2];
      for (let i = pos + 1; i < q.length; i++) { if (stopOf(q[i]) === dest) return true; if (stopOf(q[i]) === stop && i > pos + 1) return false; }
      return false;
    }).map(d => { const i = alightIndex(d, dest); return { ...d, arr: d.t0 + offs(d.prof)[i] }; });
  }

  // バス停の「のりば・便名・行き先」の組。同じ組は1つにまとめる
  function lines(stop) {
    const m = new Map();
    for (const [pat, pos] of at[stop]) {
      const p = D.pats[pat]; if (pos === p[2].length - 1) continue;
      const k = p[2][pos] + '/' + p[0] + '/' + p[1];
      if (!m.has(k)) m.set(k, { key: k, pole: p[2][pos], route: p[0], head: p[1], at: [] });
      m.get(k).at.push([pat, pos]);
    }
    return [...m.values()].sort((a, b) => (+D.poles[a.pole][1] || 99) - (+D.poles[b.pole][1] || 99) || a.route - b.route || a.head - b.head);
  }
  // バス停から出る「便名・行き先・終点」と本数。本数の多い順
  function goes(stop) {
    const m = new Map();
    for (const [pat, pos] of at[stop]) {
      const p = D.pats[pat]; if (pos === p[2].length - 1) continue;
      const k = p[0] + '/' + p[1]; if (!m.has(k)) m.set(k, { route: p[0], head: p[1], end: stopOf(p[2][p[2].length - 1]), n: 0 });
      m.get(k).n += D.trips[pat].reduce((a, x) => a + x[1].length / 2, 0);
    }
    return [...m.values()].sort((a, b) => b.n - a.n);
  }
  // 時刻表: [平日, 土曜, 日曜・休日] ごとに {時: [分...]}
  function timetable(line) {
    const col = D.cal.map(([n]) => n.startsWith('平日') ? 0 : n.startsWith('土曜') ? 1 : 2), res = [{}, {}, {}];
    for (const [pat, pos] of line.at) for (const [s, l] of D.trips[pat]) for (let i = 0; i < l.length; i += 2) {
      const t = l[i] + offs(l[i + 1])[pos], h = Math.floor(t / 60);
      (res[col[s]][h] = res[col[s]][h] || []).push(t % 60);
    }
    res.forEach(c => Object.values(c).forEach(a => a.sort((x, y) => x - y)));
    return res;
  }
  // 便名 → 行き先 → いちばん便の多い道すじから順に
  function routeHeads(route) {
    const m = new Map();
    D.pats.forEach((p, i) => { if (p[0] === route) { const n = D.trips[i].reduce((a, x) => a + x[1].length / 2, 0); if (!m.has(p[1])) m.set(p[1], []); m.get(p[1]).push([i, n]); } });
    return [...m].map(([head, l]) => ({ head, pats: l.sort((a, b) => b[1] - a[1]).map(x => x[0]) }));
  }

  // 便名の、始発と終点を全部。同じ始発は 1つにまとめ、終点を下にならべる。行きと帰りは 1つに数える
  function routeEnds(route) {
    const m = {}, res = [];
    D.pats.forEach((p, i) => { if (p[0] !== route) return; const a = stopOf(p[2][0]), z = stopOf(p[2][p[2].length - 1]), k = [a, z].sort((x, y) => x - y).join(), n = D.trips[i].reduce((s, x) => s + x[1].length / 2, 0); (m[k] = m[k] || { a, z, n: 0 }).n += n; });
    let l = Object.values(m).sort((x, y) => y.n - x.n);
    while (l.length) {
      const cnt = {}; l.forEach(e => new Set([e.a, e.z]).forEach(x => { const c = cnt[x] = cnt[x] || [0, 0]; c[0]++; c[1] += e.n; }));
      const hub = +Object.keys(cnt).sort((x, y) => cnt[y][0] - cnt[x][0] || cnt[y][1] - cnt[x][1] || (+x === l[0].a ? -1 : 1))[0];
      res.push({ a: hub, z: l.filter(e => e.a === hub || e.z === hub).map(e => e.a === hub ? e.z : e.a) }); l = l.filter(e => e.a !== hub && e.z !== hub);
    }
    return res;
  }
  // 便名 → 始発と終点の組ごとに、道すじ
  function routeWays(route) {
    const r = []; routeHeads(route).forEach(({ head, pats }) => pats.forEach(p => { const l = D.pats[p][2], a = stopOf(l[0]), z = stopOf(l[l.length - 1]), g = r.find(x => x.head === head && x.a === a && x.z === z); g ? g.pats.push(p) : r.push({ head, a, z, pats: [p] }); }));
    return r;
  }

  // ---- 場所 ----
  const dist = (a, b, c, d) => Math.hypot((a - c) * 110950, (b - d) * 111320 * Math.cos(a * Math.PI / 180));
  const walk = m => Math.max(1, Math.ceil(m * 1.3 / 65)); // 道は まっすぐより長い。お年寄りに合わせて ゆっくりめ
  function center(stop) { const l = polesOf[stop]; return [0, 1].map(k => l.reduce((a, p) => a + D.poles[p][2 + k], 0) / l.length); }
  function near(lat, lon, max = 1000) {
    const r = [];
    polesOf.forEach((l, stop) => { let b = 1e9, bp; for (const p of l) { const d = dist(lat, lon, D.poles[p][2], D.poles[p][3]); if (d < b) b = d, bp = p; } if (b <= max && at[stop].length) r.push({ stop, d: b, pole: bp }); });
    return r.sort((a, b) => a.d - b.d);
  }

  // ---- 文字さがし（漢字・ひらがな・カタカナ・ローマ字） ----
  const hira = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・.（）()]/g, '');
  const kan = s => hira(s).replace(/[ヶケヵゖけが]/g, 'ケ').replace(/丁目/g, '').replace(/通り|(?<=[^ぁ-ん])[とど]おり/g, '通').replace(/[一二三四五六七八九]/g, c => ' 一二三四五六七八九'.indexOf(c));
  const RO = { きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'ja',じゅ:'ju',じょ:'jo',びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo',ふぇ:'fe',てぃ:'ti',うぇ:'we',じぇ:'je',ふぁ:'fa',ふぉ:'fo',しぇ:'she',
    あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',ゔ:'vu','ー':'' };
  const squash = s => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/si/g, 'shi').replace(/ti/g, 'chi').replace(/tu/g, 'tsu').replace(/sy/g, 'sh').replace(/ty/g, 'ch').replace(/zy|jy/g, 'j').replace(/hu/g, 'fu').replace(/zi/g, 'ji').replace(/m(?=[bmp])/g, 'n').replace(/ou/g, 'o').replace(/([aeiou])\1+/g, '$1').replace(/([a-z])\1+/g, '$1').replace(/tch/g, 'ch');
  const roma = y => { let o = ''; for (let i = 0; i < y.length; i++) { const two = RO[y.substr(i, 2)]; if (two) { o += two; i++; } else o += RO[y[i]] || (/[a-z0-9]/.test(y[i]) ? y[i] : ''); } return squash(o); };
  let keys; const HG = typeof Hangul !== 'undefined' ? Hangul : typeof require !== 'undefined' ? require('./i18n.js').Hangul : null;
  // 町の名前と 丁目: 桜本町四丁目 → [桜本町, 4]。同じ町の丁目を、まとめて 順番にならべるため
  const chome = n => { const m = n.normalize('NFKC').match(/^(.+?)([一二三四五六七八九十\d]+)丁目/); return m ? [m[1], '一二三四五六七八九十'.indexOf(m[2]) + 1 || +m[2]] : [n, 0]; };
  // 「桜本町二丁目」「さくらほんまち にちょうめ」→「桜本町」「さくらほんまち」（言った丁目の バス停がないとき、町でさがす）
  const town = q => { const t = q.normalize('NFKC').replace(/\s/g, ''), r = t.replace(/([一二三四五六七八九十\d]+|いっ|いち|に|さん|よん|し|ご|ろく|なな|はっ|はち|きゅう|じゅう|じゅっ)(丁目|ちょうめ|チョウメ).*$/, ''); return r !== t && r.length > 1 ? r : ''; };
  let groups; const group = i => { if (!groups || groups.D !== D) { const m = {}; groups = { D, l: D.stops.map((s, j) => { const [a, n] = chome(s[0]); m[a] = Math.max(m[a] || 0, at[j].length); return [a, n]; }) }; groups.w = groups.l.map(([a]) => m[a]); } return [groups.w[i], ...groups.l[i]]; };
  const byGroup = (x, y) => { const a = group(x), b = group(y); return b[0] - a[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]); };
  function search(q, among) {
    keys = keys || D.stops.map(s => [kan(s[0]), hira(s[2]), roma(s[2]), HG && HG.loose(HG.conv(s[2]))]);
    if (HG && /[가-힣]/.test(q)) { const h = HG.loose(q), r = []; keys.forEach((k, i) => { const p = k[3].indexOf(h); if (p >= 0 && (among ? among.has(i) : at[i].length)) r.push([p ? 1 : 0, k[3].length, i]); }); return r.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]); }
    const latin = /^[a-zａ-ｚ0-9０-９ \-'ōūāēī]+$/i.test(q), a = latin ? squash(q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC')) : kan(q), b = hira(q);
    if (!(latin ? a : b)) return [];
    const r = [];
    D.stops.forEach((s, i) => {
      if (among ? !among.has(i) : !at[i].length) return;
      const k = keys[i], pos = latin ? [k[2].indexOf(a)] : [k[0].indexOf(a), k[1].indexOf(b)];
      const hit = pos.filter(x => x >= 0); if (hit.length) r.push([(latin ? k[2] === a : k[0] === a || k[1] === b) ? 0 : k[0].replace(/\d+$/, '') === a || town(k[1]) === b ? 1 : Math.min(...hit) ? 3 : 2, i]); // ぴったり → その町の丁目 → 始まりが同じ → 途中
    });
    return r.sort((x, y) => x[0] - y[0] || byGroup(x[1], y[1])).map(x => x[1]);
  }

  // 読みで さがす（声で入れて ちがう漢字に なったとき・少し聞きまちがえたとき）。ふつうに さがして 0件のときだけ使う
  let yomi; const plain = c => c.normalize('NFD').replace(/[\u3099\u309a]/g, '').replace(/[ぁぃぅぇぉっゃゅょゎ]/g, x => 'あいうえおつやゆよわ'['ぁぃぅぇぉっゃゅょゎ'.indexOf(x)]);
  const sub = (a, b) => a === b ? 0 : plain(a) === plain(b) ? .4 : (roma(a).slice(-1) === roma(b).slice(-1) || roma(a)[0] === roma(b)[0]) ? .8 : 1;
  const NUM = { 0: ['ぜろ', 'れい'], 1: ['いち'], 2: ['に'], 3: ['さん'], 4: ['よん', 'し'], 5: ['ご'], 6: ['ろく'], 7: ['なな', 'しち'], 8: ['はち'], 9: ['きゅう', 'く'] };
  const readings = () => { if (!yomi) { const y = typeof YOMI !== 'undefined' ? YOMI : typeof require !== 'undefined' ? require('./yomi.js') : ''; yomi = {}; y.split('|').filter(Boolean).forEach(x => { const c = [...x][0]; yomi[c] = x.slice(c.length).split(','); }); } return yomi; };
  // 似ている名前を、似ている順に n こまで。ぴったりでなくても 候補をならべるため（guess より ゆるい）
  const edit = (a, b, sb) => { let row = Array.from({ length: b.length + 1 }, (_, j) => j); for (const c of a) { const n = [row[0] + 1]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(row[j] + 1, n[j - 1] + 1, row[j - 1] + sb(c, b[j - 1])); row = n; } return row; };
  const flat = (a, b) => a === b ? 0 : 1, same = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
  function similar(q, among, n = 5) {
    keys || search('あ'); const r = [], ok = i => among ? among.has(i) : at[i].length;
    const ko = HG && /[가-힣]/.test(q), latin = !ko && /^[a-z0-9 \-'ōūāēī]+$/i.test(q.normalize('NFKC'));
    if (ko || latin) {
      const a = ko ? HG.loose(q) : squash(q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC')), min = ko ? 2 : 3; if (a.length < min) return [];
      D.stops.forEach((s, i) => { if (!ok(i)) return; const b = keys[i][ko ? 3 : 2], row = edit(a, b, flat), e = Math.min(row[b.length], ...row.slice(min).map(v => v + 1)) / a.length, p = same(a, b); const c = Math.min(e, p >= min ? .2 + .5 * (1 - p / a.length) : 9); if (c <= .5) r.push([c, b.length, i]); });
    } else {
      const names = kan(q).replace(/[、。,.!?！？]/g, ''), t = scored(q, among); if (!names) return [];
      const kana = /^[ぁ-んー]+$/.test(hira(q)) ? hira(q) : '';
      D.stops.forEach((s, i) => { if (!ok(i)) return; const k = keys[i], c = [t.has(i) ? t.get(i) : 9], p = same(names, k[0]), y = kana ? same(kana, k[1]) : 0;
        if (k[0].length > 1 && names.includes(k[0])) c.push(.3 - .02 * k[0].length); // 言葉の中に バス停の名前が入っている（大須商店街 → 大須）
        if (!kana && names.length > 1 && begins(names, k[1])) c.push(.15); // 同じ音で始まる（佐倉 → 桜山・桜通大津）
        if (!kana && p >= 2) c.push(.2 + .5 * (1 - p / names.length)); if (y >= 3) c.push(.2 + .5 * (1 - y / kana.length)); // 始まりが同じ
        const m = Math.min(...c) * (!kana && p ? .75 : 1); if (m <= .5) r.push([m, -at[i].length, i]); });
    }
    return r.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(x => x[2]);
  }
  // 便名の番号・名前が 少しちがうとき
  function similarRoute(q0, n = 5) {
    searchRoute('あ'); const latin = /^[a-z0-9 .\-]+$/i.test(q0.normalize('NFKC')), q = latin ? squash(q0.normalize('NFKC')) : tidy(q0), num = (q.match(/\d+$/) || [''])[0]; if (q.length < 2) return [];
    return rkeys.map((x, i) => { const c = Math.min(...(latin ? [x.r] : [x.k, x.y]).map(b => edit(q, b, flat)[b.length] / Math.max(q.length, b.length))); return [c - (num && num === x.n ? .15 : 0), i]; }).filter(x => x[0] <= .5).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(x => x[1]);
  }
  let last = {};
  function guess(q, among) { return last.q === q && last.among === among && last.D === D ? last.l : (last = { q, among, D, l: guess2(q, among) }).l; } // 同じ言葉を 何度も 計算しない
  function guess2(q, among) { const r = costs(q, among).filter(x => x[0] <= Math.max(.9, .24 * x[3])).sort((a, b) => a[0] - b[0] || a[1] - b[1]); return r.filter(x => x[0] <= r[0][0] + .8).slice(0, 6).map(x => x[2]); }
  const scored = (q, among) => new Map(costs(q, among).map(x => [x[2], x[0] / Math.max(3, x[3])]));
  // 声で聞こえた言葉（候補がいくつか）から、ひとつの バス停に しぼれるか。しぼれたら その番号、まようときは -1（三鷹車庫 → 猪高車庫、医者 → 一社）
  function best(l, among) {
    const low = new Map(), Y = readings();
    for (const q of l) {
      const h = [...hira(q).replace(/[、。,.!?！？ー\s]/g, '')]; if (h.length < 2 || h.length > 16 || h.some(c => !/[ぁ-ん]/.test(c) && !NUM[c] && !Y[c])) continue; // 読めない文字が あるときは 決めつけない
      for (const [c, m, i, len] of costs2(q, among)) if (len === m && c <= Math.min(1.05, .18 * m) && !(low.get(i) <= c)) low.set(i, c);
    }
    const r = [...low].sort((a, b) => a[1] - b[1]); return r.length && (r.length < 2 || r[1][1] - r[0][1] >= .35) ? r[0][0] : -1;
  }
  const gap = c => c === 'っ' ? .4 : 1; // 「っ」は 聞きおとしやすい
  // 読みで くらべて、どれだけ ちがうか [ちがい, 長さ, 番号, くらべた長さ]
  let lastC = {}; const costs = (q, among) => lastC.q === q && lastC.among === among && lastC.D === D ? lastC.l : (lastC = { q, among, D, l: costs2(q, among) }).l;
  function costs2(q, among) {
    readings();
    keys || search('あ');
    const t = [...hira(q).replace(/[、。,.!?！？ー]/g, '')].slice(0, 16).map(c => /[ぁ-ん]/.test(c) ? c : NUM[c] || yomi[c]).filter(Boolean); if (t.length < 2 && typeof t[0] !== 'object') return [];
    const memo = {}, sb = (a, b) => memo[a + b] ?? (memo[a + b] = sub(a, b)), r = [];
    D.stops.forEach((s, i) => {
      if (among ? !among.has(i) : !at[i].length) return;
      const y = keys[i][1].replace(/ー/g, ''), m = y.length, step = (row, c) => { const d = gap(c), n = [row[0] + d]; for (let j = 1; j <= m; j++) n[j] = Math.min(row[j] + d, n[j - 1] + gap(y[j - 1]), row[j - 1] + sb(c, y[j - 1])); return n; };
      let row = [0]; for (let j = 1; j <= m; j++) row[j] = row[j - 1] + gap(y[j - 1]);
      for (const x of t) { if (typeof x === 'string') { row = step(row, x); continue; } let best = row.map(v => v + 1.5); for (const w of x) { let z = row; for (const c of w) z = step(z, c); best = best.map((v, j) => Math.min(v, z[j])); } row = best; }
      let cost = row[m], len = m; for (let j = 2; j < m; j++) { const v = row[j] + .35 * Math.min(m - j, 4); if (v < cost) { cost = v; len = j; } }
      r.push([cost, m, i, len]);
    });
    return r;
  }
  // ---- バスの番号さがし（基幹2・きかん2・kikan2・期間2・基幹二号） ----
  const numeral = s => s.replace(/([一二三四五六七八九])?十([一二三四五六七八九])?/g, (_, a, b) => ' 一二三四五六七八九'.indexOf(a || '一') * 10 + (b ? '一二三四五六七八九'.indexOf(b) + 1 : 0)).replace(/[一二三四五六七八九](?=\d*$)/g, c => '一二三四五六七八九'.indexOf(c) + 1);
  const KN = [['いち', 1], ['に', 2], ['さん', 3], ['よん', 4], ['ご', 5], ['ろく', 6], ['なな', 7], ['はち', 8], ['きゅう', 9]], KANA = [...KN, ['じゅう', 10], ...KN.map(([k, n]) => ['じゅう' + k, 10 + n]), ['にじゅう', 20], ...KN.map(([k, n]) => ['にじゅう' + k, 20 + n])].sort((a, b) => b[0].length - a[0].length);
  let rkeys; const tidy = s => numeral(hira(s).replace(/[-－ー‐.。、,]/g, '').replace(/^(名古屋)?(市)?ばす(の)?/, '').replace(/(です|お願いします|おねがいします)$/, '').replace(/(号線|号系統|号車|系統|番線|番|号)?(の)?(ばす)?$/, ''));
  // 漢字まじりの言葉 q を、読み kana のとおりに 読めるか
  const reads = (q, kana) => { const Y = readings(); let at0 = new Set([0]); for (const c of q) { const n = new Set(); for (const p of at0) for (const w of /[ぁ-ん0-9a-z]/.test(c) ? [c] : Y[c] || []) if (kana.startsWith(w, p)) n.add(p + w.length); at0 = n; if (!n.size) return false; } return at0.has(kana.length); };
  const begins = (q, kana) => { const Y = readings(); let at0 = new Set([0]); for (const c of q) { const n = new Set(); for (const p of at0) for (const w of /[ぁ-ん0-9a-z]/.test(c) ? [c] : Y[c] || []) if (kana.startsWith(w, p)) n.add(p + w.length); at0 = n; if (!n.size) return false; } return true; };
  function searchRoute(q0) {
    rkeys = rkeys || D.routes.map(r => { const k = tidy(r[0]), y = tidy(r[1].map(x => x[1] || x[0]).join('')); return { k, y, r: squash(r[3]), a: y.replace(/\d+$/, ''), n: (y.match(/\d+$/) || [''])[0] }; });
    const latin = /^[a-z0-9 .\-]+$/i.test(q0.normalize('NFKC')), q = latin ? squash(q0.normalize('NFKC')) : tidy(q0); if (!q || /^\d+$/.test(q) || q.length < 2) return [];
    const ids = f => rkeys.flatMap((x, i) => f(x) ? [i] : []);
    let l = ids(x => x.k === q || x.y === q || x.r === q); if (l.length) return l;
    if (!latin) {
      const forms = [q], kn = KANA.find(([w]) => q.endsWith(w) && q.length > w.length); if (kn) forms.push(q.slice(0, -kn[0].length) + kn[1]);
      for (const f of forms) { const n = (f.match(/\d+$/) || [''])[0], a = f.slice(0, f.length - n.length); if (n && a) { l = ids(x => x.n === n && (x.a === a || reads(a, x.a))); if (l.length) return l; } }
    }
    return ids(x => x.k.startsWith(q) || x.y.startsWith(q) || x.r.startsWith(q)).slice(0, 12); // とちゅうまで（基幹 → 基幹1・基幹2）
  }

  // ---- 降りる合図 ----
  // ride: {pts:[[緯度,経度,時刻(ms)]...], dest: 降りるバス停の番号, at: 進んだ距離, len:[...]}
  function newRide(pts, dest) {
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
    return { pts, dest, len, at: 0, seen: false };
  }
  // 時刻表で知らせる時刻（1つ前のバス停を出るころ。すぐ次で降りるなら1分前）
  const planTime = r => r.dest > 1 ? r.pts[r.dest - 1][2] + 15000 : Math.max(r.pts[0][2] + 15000, r.pts[1][2] - 60000);
  // 見はりを おわりにする時刻。乗ってから: 着く時刻（おくれも入れる）の5分後。乗っていないとき: 発車の30分後。バスが おくれて進んでいる間は、さいごに進んでから15分。長くても 着く時刻の3時間後
  const rideEnd = r => { const go = r.pts[0][2], arrive = r.pts[r.dest][2] + (r.pl || 0), base = (r.p || 0) > 300 ? arrive + 3e5 : Math.max(arrive + 3e5, go + 18e5); return Math.min(Math.max(base, (r.pt || 0) + 9e5), arrive + 108e5); };
  // 位置が来るたびに呼ぶ。{fire: いま知らせるか, late: 何msおくれているか(分からなければnull)}
  function rideStep(r, lat, lon, now, acc = 0) {
    if (acc > 150) return { fire: false, late: null };
    let best = 1e9, pos = r.at;
    for (let i = 1; i <= r.dest; i++) {
      if (r.len[i] < r.at - 50 || r.len[i - 1] > r.at + 2500) continue; // 同じ所を2回通る路線でも まちがえない
      const [a, b] = [r.pts[i - 1], r.pts[i]], kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110950;
      const vx = (b[1] - a[1]) * kx, vy = (b[0] - a[0]) * ky, wx = (lon - a[1]) * kx, wy = (lat - a[0]) * ky, L = vx * vx + vy * vy;
      const u = L ? Math.min(1, Math.max(0, (wx * vx + wy * vy) / L)) : 0, d = Math.hypot(wx - u * vx, wy - u * vy);
      const p = r.len[i - 1] + u * (r.len[i] - r.len[i - 1]);
      if (d < best - 25) best = d, pos = p;
    }
    if (best > 400) return { fire: false, late: null };
    // 場所が急にとんだとき（電波の乱れ）は、すぐ信じない。バスで進める きょりを こえていたら、3回・8秒つづくまで待つ
    const far = p => 150 + 25 * Math.max(0, now - p) / 1000;
    if (pos - r.at > far(r.t || now - 20000)) {
      const c = r.c, ok = c && pos > c.pos - 100 && pos - c.pos < far(c.t);
      r.c = ok ? { pos, t: now, t0: c.t0, n: c.n + 1 } : { pos, t: now, t0: now, n: 1 };
      if (r.c.n < 3 || now - r.c.t0 < 8000) return { fire: false, late: null };
    }
    r.c = null; r.t = now; r.seen = true; r.at = Math.max(r.at, pos);
    let i = 1; while (i < r.dest && r.len[i] < r.at) i++;
    const f = (r.at - r.len[i - 1]) / Math.max(1, r.len[i] - r.len[i - 1]), sched = r.pts[i - 1][2] + f * (r.pts[i][2] - r.pts[i - 1][2]);
    if (r.at - (r.p || 0) > 50) { r.p = r.at; r.pt = now; r.pl = Math.max(0, now - sched); } // さいごに進んだ 所・時刻・そのときの おくれ
    const gap = r.len[r.dest] - r.len[r.dest - 1], line = r.dest > 1 ? r.len[r.dest - 1] + (gap < 150 ? -30 : 40) : gap < 150 ? 0 : gap * .3;
    // 道から200mより離れているとき（並行道路・回り道）は、おくれを信じない。予約を先へのばして 鳴らないことを ふせぐ
    return { fire: r.at >= line, late: best > 200 ? null : Math.max(0, now - sched) };
  }

  const hhmm = t => { t = ((t % 1440) + 1440) % 1440; return Math.floor(t / 60) + ':' + pad(t % 60); };
  return { load, get D() { return D; }, services, expired, departures, calls, reachable, ridesTo, alightIndex, lines, goes, timetable, routeHeads, routeEnds, routeWays, dist, walk, center, near, search, town, guess, best, similar, similarRoute, searchRoute, newRide, rideStep, rideEnd, planTime, hhmm, weight: s => at[s].length, polesOf: s => polesOf[s], stopOf, ymd };
})();
if (typeof module !== 'undefined') module.exports = Core;
