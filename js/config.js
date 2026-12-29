// 公開の前に決めるもの。からの項目は、画面に出ない（押しても動かないボタンを作らないため）
'use strict';
const CONFIG = {
  build: 'b31ac6bfad53', // 版の印。scripts/build_sw.js が入れる
  nowBus: 'https://www.kotsu.city.nagoya.jp/rp/bus/stand_access.html?name=', // 交通局の「市バス接近情報」。うしろに バス停の名前を付けると、そのバス停のページがひらく。「近くの」「いつもの」「お気に入り」の一覧の横にだけ出す
  contactEmail: 'iikagen2shitok@gmail.com',      // アプリ専用の問い合わせメール
  // 運転手の動物の絵。www/img/ の中の絵の名前を書く。
  // 背景が透明な PNG、正方形、顔から胸まで。からのときは、このアプリのために描いたコアラを出す
  driver: 'img/drive.webp', // バスの運転手の絵
  // チップ（アプリ内課金・消耗型）。id は App Store Connect と Google Play で作る商品と同じにする
  tips: [['tip_100', 100], ['tip_200', 200], ['tip_300', 300], ['tip_500', 500], ['tip_1000', 1000], ['tip_2000', 2000], ['tip_3000', 3000]],
  tipButtons: ['tip_100', 'tip_300', 'tip_500'], // すぐ押せるボタン。ほかは「金額を決める」で選ぶ
  springFrom: '20270320', // この日から 時刻表の期限までは「春は時刻表が変わることがある」と出す（今の時刻表は 2026年3月28日に始まった）。時刻表を新しくしたら、次の年に直す
  privacyDate: '2026-12-29' // プライバシーポリシーを最後に直した日（時刻表の日付ではない）
};
