// 今日の天気（名古屋をふくむ 愛知県西部）。気象庁の予報文を 短いことばに 直すだけで、自分では予報しない。取れないとき・古いときは 何も出さない
'use strict';
const Weather = (() => {
  const URL = 'https://www.jma.go.jp/bosai/forecast/data/forecast/230000.json', AREA = '230010', H = 36e5, day = t => Math.floor((t + 9 * H) / (24 * H)); // 日本の日付
  // 返すもの: sun 晴れ / cloud 曇り / rain 雨 / heavy 大雨 / snow 雪 / rainLater・snowLater このあと降るかも / null
  function pick(data, t) {
    try {
      const d = data[0], age = t - Date.parse(d.reportDatetime); if (!(age > -H && age < 13 * H)) return null; // 5時・11時・17時に 新しくなる
      const [w, p] = d.timeSeries, area = x => x.areas.find(a => a.area.code === AREA), i = w.timeDefines.findIndex(x => day(Date.parse(x)) === day(t)); if (i < 0) return null;
      const s = area(w).weathers[i].replace(/\s/g, ''), m = s.match(/^(晴|くもり|曇|大雨|暴風雨|雨|雪|大雪|暴風雪)/), k = m ? m[1] : { 1: '晴', 2: 'くもり', 3: '雨', 4: '雪' }[area(w).weatherCodes[i][0]];
      if (!k) return null; if (/雪/.test(k)) return 'snow'; if (/雨/.test(k)) return /大雨|激しく|暴風雨/.test(s) ? 'heavy' : 'rain';
      // 「時々 雨」「所により 雨」: 今日のこれからの 降水確率が 30%以上のときだけ「このあと 雨かも」
      const pops = p.timeDefines.map((x, j) => [Date.parse(x), +area(p).pops[j]]).filter(([x]) => day(x) === day(t) && x + 6 * H > t).map(x => x[1]);
      if (/[雨雪]|みぞれ/.test(s) && pops.some(x => x >= 30)) return /雨|みぞれ/.test(s) ? 'rainLater' : 'snowLater';
      return k === '晴' ? 'sun' : 'cloud';
    } catch (e) { return null; }
  }
  let data = null, got = 0, tried = 0;
  // 30分たったら 取りなおす。だめだったら 5分は 待つ。場所などは 何も送らない
  function load(done) {
    const t = Date.now(); if (t - got < H / 2 || t - tried < H / 12) return; tried = t;
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 15000);
    fetch(URL, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', signal: c.signal }).then(r => r.ok ? r.json() : null).then(j => { if (j) { data = j; got = Date.now(); done(); } }).catch(() => {}).finally(() => clearTimeout(stop));
  }
  return { URL, pick, load, now: () => data && pick(data, Date.now()) };
})();
if (typeof module !== 'undefined') module.exports = Weather;
