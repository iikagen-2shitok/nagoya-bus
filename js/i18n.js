// ことばの表。{漢字|かんじ} は ふりがな。左の文は、画面の日本語（ふりがなを取ったもの）と同じにする。
'use strict';
const LANGS = [['ja', '{日本語|にほんご}', 'ja'], ['nagoya', '{名古屋弁|なごやべん}', 'ja'], ['en', 'English', 'en'], ['ko', '한국어', 'ko'], ['zhs', '简体中文（中国）', 'zh-Hans'], ['zht', '繁體中文（台灣）', 'zh-Hant']];
const DIALECT = { // 名古屋弁。のっていない文は、ふつうの日本語で出る
  'まもなく': 'もうじき {来|く}るでよ', '★ まもなく': '★ もうじき {来|く}るでよ',
  'きょうは、このあとのバスはありません': 'きょうは、もう バス あれせんでよ',
  '← もどる': '← もどろまい',
  
  '降りる場所を 決める': '{降|お}りるとこ {決|き}めよまい', 'どこで 降りますか？': 'どこで {降|お}りやぁす？',
  'ここから乗る': 'ここから {乗|の}ろまい', 'ここでおりる': 'ここで おりるでね',
  'お知らせを やめる': 'お{知|し}らせ やめとくわ', '近づいたら しらせる': '{近|ちか}づいたら {教|おし}えたるわ',
  '降りる合図を オン': '{降|お}りるとき {教|おし}えたるわ', '降りる合図を オフ': '{教|おし}えんでも ええわ', 'いまは オンです': 'いまは オンだでね', '1つ前を すぎたら ふるえます': '1つ{前|まえ}を すぎたら ふるえるでよ',
  '降りるバス停を 押すと、降りる合図が 使えます。': '{降|お}りるバス{停|てい}を {押|お}してちょ。{降|お}りるとき {教|おし}えたるでよ。',
  'このバスが とまるバス停': 'このバスが とまるとこ',
  '近くの<br>バス停': '{近|ちか}くの<br>バス{停|てい}だがね', 'まわりの<br>お店': 'まわりの<br>お{店|みせ}だがね', 'おトクな<br>きっぷ': 'どえりゃあ<br>おトクなきっぷ', 
  '今いる場所を 調べています': '{今|いま}おるとこを {調|しら}べとるで、ちょっと {待|ま}ってちょ', '今いる場所が 分かりませんでした。近くのバス停を 選んでください。': '{今|いま}おるとこが {分|わ}からんかったわ。{近|ちか}くのバス{停|てい}を {選|えら}んでちょ。',
  '今いる場所から': '{今|いま}おるとこから', '今いる場所': '{今|いま}おるとこ', '乗るバス停を 押してください。': '{乗|の}るバス{停|てい}を {押|お}してちょ。',
  '1km以内に 市バスのバス停は ありません。': '1km{以内|いない}に {市|し}バスのバス{停|てい}は あれせんわ。', '1km以内に ありません。': '1km{以内|いない}には あれせんわ。',
  'ちがう場所で 調べる': 'ちがうとこで {調|しら}べよまい', '行き先を 検索': '{行|い}くとこを さがそまい', 'ほかの 場所を 入力': 'ほかのとこを {入|い}れてちょ', 'えらびなおす': 'えらびなおすわ',
  '乗るバスを えらぶ': '{乗|の}るバスを えらんでちょ', 'もっと見る': 'もっと {見|み}よまい', '今日は 終わり': '{今日|きょう}は {終|お}わってまった',
  'まだ 空いています': 'まだ {空|あ}いとるよ', '入っています': '{入|はい}っとるよ', 'できた': 'できたがね',
  '下から 選ぶと、ここに 入ります。3つまで 入れられます。': '{下|した}から {選|えら}んでちょ。3つまで {入|い}れれるでよ。', 'まもなく 到着します': 'もうじき {来|く}るでよ', 'あと <b>%1</b>分で 到着します': 'あと <b>%1</b>{分|ふん}で {来|く}るでよ',
  
  'まだ ありません。バス停を 決めると、ここに 次のバスが 出ます。': 'まだ あれせんよ。バス{停|てい}を {決|き}めてちょ。ここに {次|つぎ}のバスが {出|で}るでよ。', 'いちばん 早い': 'いっちゃん {早|はや}い', '声で 聞く': '{声|こえ}で {聞|き}こまい', 'いつものバス停を 変える': 'いつものバス{停|てい}を {変|か}えよまい', '3つ 入っています。変えるときは、どれかを 外してください。': '3つ {入|はい}っとるよ。{変|か}えるときは、どれか {外|はず}してちょ。',
  '見たい便を えらんでください。': '{見|み}たい{便|びん}を えらんでちょ。', 'バス停を 押すと、時刻表が 出ます。': 'バス{停|てい}を {押|お}してちょ。{時刻表|じこくひょう}が {出|で}るでよ。',
  'とまる所が ちがうバスが あります。': 'とまるとこが ちがうバスも あるでよ。', 'まわりのお店': 'まわりのお{店|みせ}だがね', 'おトクなきっぷ': 'どえりゃあ おトクなきっぷ',
  'どこまで 乗っても 同じねだんです。': 'どこまで {乗|の}っても {同|おな}じねだんだがね。', 
  
  
  'ここから 乗りかえなしで 行ける バス停は 見つかりません。': 'ここから {乗|の}りかえなしで {行|い}ける バス{停|てい}は {見|み}つからんわ。', '見つかりません。ひらがなで ためしてください。': '{見|み}つからんわ。ひらがなで ためしてちょ。',
  'つぎで降りるよ': 'つぎで {降|お}りてちょうよ', 'つぎで\n降りるよ': 'つぎで\n{降|お}りてちょうよ', 'まもなく バスが来ます': 'もうじき バスが {来|く}るでよ', 'まもなく\nバスが来ます': 'もうじき\nバスが {来|く}るでよ', 'わかった': 'わかったがね', 'ありがとう ございます！': 'ありがとうね、どえりゃあ うれしいがね！', '設定': '{設定|せってい}'
};
// 日本語 | English | 한국어 | 简体 | 繁體
const TABLE = `
まもなく|Due now|곧 도착|即将到站|即將到站
あと%1分|in %1 min|%1분 후|%1分钟后|%1分鐘後
あと%1時間|in %1 h|%1시간 후|%1小时后|%1小時後
あと%1時間%2分|in %1 h %2 min|%1시간 %2분 후|%1小时%2分钟后|%1小時%2分鐘後
1階|1F (ground floor)|1층|1楼|1樓
地下1階|B1F|지하 1층|地下1楼|地下1樓
外の道路|On the street|바깥 도로|外面的路边|外面的路邊
きょうは、このあとのバスはありません|No more buses today|오늘은 더 이상 버스가 없습니다|今天没有后续班次了|今天沒有後續班次了
← もどる|← Back|← 뒤로|← 返回|← 返回
★ いつものバス停|★ My stops|★ 내 정류장|★ 常用车站|★ 常用站牌
いつものバス停|My stops|내 정류장|常用车站|常用站牌
降りる場所を 決める|Choose where to get off|내릴 곳 정하기|选择下车站|選擇下車站
乗り場|Platform|승강장|站台|月台
れい：おおぞね、きかん2|e.g. ozone, kikan2|예: ozone, kikan2, 오조네|例：ozone, kikan2、大曽根|例：ozone, kikan2、大曽根
最初|Next|첫 번째|第一班|第一班
次|2nd|두 번째|下一班|下一班
その次|3rd|세 번째|再下一班|再下一班
ここから乗る|Get on here|여기서 승차|在此上车|在此上車
ここでおりる|Get off here|여기서 하차|在此下车|在此下車
終点|Last stop|종점|终点站|終點站
のバスを見ています|bus selected|버스를 보고 있습니다|的班次（已选）|的班次（已選）
お知らせを やめる|Cancel the alert|알림 취소|取消提醒|取消提醒
近づいたら しらせる|Alert me before it leaves|버스 시간 알림|发车前提醒我|發車前提醒我
発車の 5分前|5 min before departure|출발 5분 전|发车前5分钟|發車前5分鐘
%1が 近づいたら 知らせます|We will alert you near %1|%1에 가까워지면 알려 드립니다|快到%1时会提醒您|快到%1時會提醒您
降りる合図は オンです|Get-off alert is on|하차 알림이 켜져 있습니다|下车提醒已开启|下車提醒已開啟
オフ|Turn off|끄기|关闭|關閉
バイブで ふるえないとき|If it does not vibrate|진동이 울리지 않을 때|不振动时|不震動時
iPhoneの「設定」で、「サウンドと触覚」を ひらいてください。|On your iPhone, open Settings, then Sounds & Haptics.|iPhone의 ‘설정’에서 ‘사운드 및 햅틱’을 여세요.|请在 iPhone 的“设置”中打开“声音与触感”。|請在 iPhone 的「設定」中打開「聲音與觸覺回饋」。
「触覚」を「常に再生」にして、「システムの触覚」を オンにすると、ふるえます。|Set Haptics to Always Play and turn on System Haptics.|‘햅틱’을 ‘항상 재생’으로 하고 ‘시스템 햅틱’을 켜면 진동합니다.|将“触感”设为“始终播放”，并打开“系统触感反馈”，就会振动。|將「觸覺回饋」設為「永遠播放」，並開啟「系統觸覺回饋」，就會震動。
バイブ：オン|Vibration: on|진동: 켬|振动：开|震動：開
バイブ：オフ|Vibration: off|진동: 끔|振动：关|震動：關
音を ためす|Try the sound|소리 들어 보기|试听声音|試聽聲音
音を 止める|Stop the sound|소리 멈추기|停止声音|停止聲音
マナーモードでは 鳴りません|No sound in silent mode|무음 모드에서는 울리지 않습니다|静音模式下不会响|靜音模式下不會響
音を 鳴らせませんでした|Could not play the sound|소리를 재생하지 못했습니다|无法播放声音|無法播放聲音
もう一度 押してください。|Please press it again.|다시 눌러 주세요.|请再按一次。|請再按一次。
降りる合図を オフ|Turn off get-off alert|하차 알림 끄기|关闭下车提醒|關閉下車提醒
いまは オンです|It is on now|지금 켜져 있습니다|现在已开启|現在已開啟
降りる合図を オン|Turn on get-off alert|하차 알림 켜기|开启下车提醒|開啟下車提醒
1つ前を すぎたら ふるえます|Vibrates after the stop before yours|한 정거장 전을 지나면 진동합니다|过了前一站就会震动|過了前一站就會震動
このバスが とまるバス停|Stops on this bus|이 버스가 서는 정류장|本班车停靠站|本班車停靠站
降りるバス停を 押すと、降りる合図が 使えます。|Tap your stop to use the get-off alert.|내릴 정류장을 누르면 하차 알림을 쓸 수 있습니다.|点一下要下车的车站，就能使用下车提醒。|點一下要下車的站，就能使用下車提醒。
なごやバスなび|Nagoya Bus Navi|나고야 버스 내비|名古屋公交导航|名古屋公車導航
非公式アプリ|Unofficial app|비공식 앱|非官方应用|非官方App
この時刻表は 古くなっています。時間が ちがうことが あります。バス停の 時刻表を 見てください。|This timetable is out of date. Times may be wrong. Please check the timetable at the stop.|이 시간표는 오래되었습니다. 시간이 다를 수 있습니다. 정류장의 시간표를 확인해 주세요.|此时刻表已过期，时间可能不正确。请查看车站的时刻表。|此時刻表已過期，時間可能不正確。請查看站牌的時刻表。
春は 時刻表が 変わることが あります。バス停の 時刻表も 見てください。|Timetables may change in spring. Please also check the timetable at the stop.|봄에는 시간표가 바뀔 수 있습니다. 정류장의 시간표도 확인해 주세요.|春季时刻表可能会变更。也请查看车站的时刻表。|春季時刻表可能會變更。也請查看站牌的時刻表。
近くの<br>バス停|Stops<br>near me|가까운<br>정류장|附近的<br>车站|附近的<br>站牌
お気に入りの<br>時刻表|My<br>timetables|내<br>시간표|常用<br>时刻表|常用<br>時刻表
まわりの<br>お店|Shops<br>nearby|주변<br>가게|附近的<br>商店|附近的<br>商店
おトクな<br>きっぷ|Tickets<br>& passes|승차권<br>안내|优惠<br>车票|優惠<br>車票
ほかの いつものバス停|My other stops|다른 내 정류장|其他常用车站|其他常用站牌
設定|Settings|설정|设置|設定
このアプリについて|About this app|앱 정보|关于本应用|關於本App
近くのバス停|Stops near me|가까운 정류장|附近的车站|附近的站牌
今いる場所を 調べています|Finding your location…|현재 위치를 찾고 있습니다|正在查找您的位置…|正在查詢您的位置…
今いる場所が 分かりませんでした。近くのバス停を 選んでください。|We couldn't find your location. Please choose a stop near you.|현재 위치를 찾지 못했습니다. 가까운 정류장을 선택해 주세요.|无法获取您的位置。请选择附近的车站。|無法取得您的位置。請選擇附近的站牌。
%1 から|From %1|%1에서|从 %1|從 %1
今いる場所から|From where you are|현재 위치에서|从您的位置|從您的位置
1km以内・近い順|Within 1 km, nearest first|1km 이내, 가까운 순|1公里内・由近到远|1公里內・由近到遠
歩いて|Walk|도보|步行|步行
分| min|분|分钟|分鐘
乗るバス停を 押してください。|Tap the stop where you will get on.|탈 정류장을 눌러 주세요.|请点选上车的车站。|請點選上車的站牌。
1km以内に 市バスのバス停は ありません。|There are no City Bus stops within 1 km.|1km 이내에 시버스 정류장이 없습니다.|1公里内没有市营公交车站。|1公里內沒有市營公車站牌。
ちがう場所で 調べる|Search from another place|다른 곳에서 찾기|从其他地点查找|從其他地點查詢
★ いつものバス停から 外す|★ Remove from my stops|★ 내 정류장에서 빼기|★ 从常用车站移除|★ 從常用站牌移除
☆ いつものバス停に 入れる|☆ Add to my stops|☆ 내 정류장에 추가|☆ 加入常用车站|☆ 加入常用站牌
地図アプリで ひらく|Open in Maps|지도 앱에서 열기|在地图应用中打开|在地圖App中開啟
時刻表を 見る・印刷|View or print timetable|시간표 보기·인쇄|查看／打印时刻表|查看／列印時刻表
どこで 降りますか？|Where will you get off?|어디에서 내리세요?|您在哪里下车？|您在哪裡下車？
行き先を 検索|Search where you are going|목적지 검색|搜索目的地|搜尋目的地
ほかの 場所を 入力|Type another stop|다른 정류장 입력|输入其他车站|輸入其他站名
えらびなおす|Change|다시 선택|重新选择|重新選擇
乗るバスを えらぶ|Choose your bus|탈 버스 선택|选择要坐的公交|選擇要搭的公車
着く|arr.|도착|到达|抵達
もっと見る|Show more|더 보기|查看更多|查看更多
ほかのバスを えらぶ|Choose another bus|다른 버스 선택|选择其他班次|選擇其他班次
または 行き先から えらぶ|Or choose by destination|또는 행선지로 선택|或按目的地选择|或依目的地選擇
行き先：|To: |행선지: |开往：|開往：
今日は 終わり|No more today|오늘 운행 종료|今天已结束|今天已結束
入っています|Added|추가됨|已加入|已加入
まだ 空いています|Empty|비어 있음|空|空
開く|Open|열기|打开|開啟
外す|Remove|빼기|移除|移除
%1 行き|To %1|%1행|开往%1|開往%1
ほか %1|+%1 more|외 %1개|另有%1条|另有%1條
えらんだ バスだけが 出ます。いくつでも えらべます。|Only the buses you choose are shown. You can choose as many as you like.|선택한 버스만 표시됩니다. 몇 개든 선택할 수 있습니다.|只显示所选的公交。可选多条。|只顯示所選的公車。可選多條。
ぜんぶの バス|All buses|모든 버스|全部公交|全部公車
いまは ぜんぶの バスが 出ます|All buses are shown now|지금은 모든 버스가 표시됩니다|现在显示全部公交|目前顯示全部公車
できた|Done|완료|完成|完成
の 近く|(nearby)|근처|附近|附近
大きなバス停|Major stops|큰 정류장|大型车站|大型站牌
名前で さがす|Search by name|이름으로 찾기|按站名查找|依站名查詢
お気に入りの時刻表|My timetables|내 시간표|常用时刻表|常用時刻表
まだ ありません。バス停を 決めると、ここに 次のバスが 出ます。|Nothing here yet. Choose a stop to see its next buses here.|아직 없습니다. 정류장을 정하면 여기에 다음 버스가 표시됩니다.|还没有内容。选择车站后，这里会显示下一班车。|還沒有內容。選擇站牌後，這裡會顯示下一班車。
バス停を 決める|Choose a stop|정류장 정하기|选择车站|選擇站牌
＋ ふやす|+ Add|+ 추가|＋ 添加|＋ 新增
次のバス・降りる場所を 決める|Next buses / where to get off|다음 버스·내릴 곳 정하기|下一班车・选择下车站|下一班車・選擇下車站
ここは 終点です。ここから 出るバスの 時刻表を 見られます。|This is the last stop. You can see timetables for buses leaving from here.|이곳은 종점입니다. 여기서 출발하는 버스의 시간표를 볼 수 있습니다.|这里是终点站。可以查看从这里发车的时刻表。|這裡是終點站。可以查看從這裡發車的時刻表。
見たい便を えらんでください。|Choose a bus.|보고 싶은 노선을 선택해 주세요.|请选择要查看的线路。|請選擇要查看的路線。
ぜんぶ まとめて|All together|모두 한꺼번에|全部一起|全部一起
印刷する|Print|인쇄|打印|列印
印刷用ファイルを 保存|Save a file to print|인쇄용 파일 저장|保存打印用文件|儲存列印用檔案
このバス停の 次のバス|Next buses from this stop|이 정류장의 다음 버스|本站下一班车|本站下一班車
このバス停の ほかの時刻表|Other timetables at this stop|이 정류장의 다른 시간표|本站其他时刻表|本站其他時刻表
基幹バス|Key Route Bus|기간 버스 (주요 노선)|基干公交|基幹公車
巡回バス|Loop buses|순환 버스|巡回公交|巡迴公車
ゆとりーとライン|Yutorito Line (guideway bus)|유토리토 라인|Yutorito Line（导轨公交）|Yutorito Line（導軌公車）
そのほか|Other|기타|其他|其他
すべての便名|All routes|전체 노선|全部线路|全部路線
始発と 終点を えらぶ|Choose first and last stop|기점과 종점 선택|选择起点和终点|選擇起點和終點
始発|From|기점|起点|起點
%1 を 通る|via %1|%1 경유|经过 %1|經過 %1
とまる所が ちがうバスが あります。|Some buses make different stops.|정차하는 곳이 다른 버스가 있습니다.|部分班次停靠站不同。|部分班次停靠站不同。
か所| stops|개 정류장|站|站
とまるバス停|Stops|정차 정류장|停靠站|停靠站
バス停を 押すと、時刻表が 出ます。|Tap a stop to see its timetable.|정류장을 누르면 시간표가 나옵니다.|点选车站可查看时刻表。|點選站名可查看時刻表。
時刻表|Timetable|시간표|时刻表|時刻表
コンビニ|Convenience stores|편의점|便利店|便利商店
スーパー|Supermarkets|슈퍼마켓|超市|超市
カフェ|Cafes|카페|咖啡店|咖啡店
ファストフード|Fast food|패스트푸드|快餐|速食
ファミレス|Family restaurants|패밀리 레스토랑|家庭餐厅|家庭餐廳
ドラッグストア|Drugstores|드러그스토어|药妆店|藥妝店
まわりのお店|Shops nearby|주변 가게|附近的商店|附近的商店
1km以内に ありません。|None within 1 km.|1km 이내에 없습니다.|1公里内没有。|1公里內沒有。
お店のデータ|Shop data|가게 데이터|商店数据|商店資料
市バスに 1回 乗る|One City Bus ride|시버스 1회 승차|乘坐市营公交1次|搭乘市營公車1次
どこまで 乗っても 同じねだんです。|The fare is the same however far you go.|어디까지 타도 요금이 같습니다.|无论坐多远，票价都一样。|無論搭多遠，票價都一樣。
バス全線 一日乗車券|One-day bus pass|버스 전 노선 1일 승차권|公交全线一日票|公車全線一日券
市バスに 一日中 何回でも 乗れます。3回 乗ると おトクです。|Unlimited City Bus rides for one day. It pays off from 3 rides.|시버스를 하루 종일 몇 번이든 탈 수 있습니다. 3번 타면 이득입니다.|一天内可无限次乘坐市营公交。坐3次就划算。|一天內可無限次搭乘市營公車。搭3次就划算。
ドニチエコきっぷ|Donichi Eco Ticket (weekends & holidays)|도니치 에코 티켓 (주말·공휴일)|周末环保票（Donichi Eco）|週末環保票（Donichi Eco）
土曜・日曜・休日と 毎月8日だけ。市バスと 地下鉄に 一日中 乗れます。|Only on Saturdays, Sundays, holidays and the 8th of each month. Unlimited City Bus and subway rides for the day.|토·일·공휴일과 매월 8일만 사용 가능. 시버스와 지하철을 하루 종일 탈 수 있습니다.|仅限周六、周日、节假日及每月8日。可全天乘坐市营公交和地铁。|僅限週六、週日、假日及每月8日。可全天搭乘市營公車和地鐵。
バス・地下鉄 全線 一日乗車券|One-day bus & subway pass|버스·지하철 전 노선 1일 승차권|公交・地铁全线一日票|公車・地鐵全線一日券
市バスと 地下鉄に 一日中 乗れます。毎日 使えます。|Unlimited City Bus and subway rides for one day. Valid any day.|시버스와 지하철을 하루 종일 탈 수 있습니다. 매일 사용 가능합니다.|可全天乘坐市营公交和地铁。每天都能使用。|可全天搭乘市營公車和地鐵。每天都能使用。
おトクなきっぷ|Tickets & passes|승차권 안내|优惠车票|優惠車票
おとな|Adult|어른|成人|成人
子ども|Child|어린이|儿童|兒童
円| yen|엔|日元|日圓
障害のある人の 割引|Discount for people with disabilities|장애인 할인|残障人士优惠|身心障礙者優惠
市バスに 1回 乗るときの ねだんです。|Fare for one City Bus ride.|시버스를 1회 탈 때의 요금입니다.|乘坐市营公交1次的票价。|搭乘市營公車1次的票價。
使える人|Who can use it|이용할 수 있는 사람|适用对象|適用對象
身体障害者手帳、療育手帳（愛護手帳）、精神障害者保健福祉手帳を 持っている人や、特別支援学校に 通う人などです。|People with a Japanese certificate for a physical, intellectual or mental disability, students at special needs schools, and some others.|일본의 신체·지적·정신 장애인 수첩을 가진 사람, 특별지원학교 학생 등입니다.|持有日本身体、智力或精神残障手册的人，以及特别支援学校的学生等。|持有日本身體、智能或精神障礙手冊的人，以及特別支援學校的學生等。
乗るときに すること|When you ride|탈 때 할 일|乘车时|搭車時
手帳などを かならず 持っていきます。現金のときは、運転士に「割引です」と 言って、手帳などを 見せてから はらいます。|Always carry your certificate. If paying cash, tell the driver you have a discount and show it before paying.|수첩 등을 꼭 가지고 가세요. 현금으로 낼 때는 기사에게 할인 대상이라고 말하고 수첩 등을 보여 준 뒤 내세요.|请务必携带手册等证件。使用现金时，请告诉司机享受优惠，并在付款前出示证件。|請務必攜帶手冊等證件。使用現金時，請告訴司機享有優惠，並在付款前出示證件。
いっしょに 乗る 介護の人|Companions|함께 타는 돌봄 동반자|同行的护理人员|同行的照護人員
介護や 付き添いが 必要なときは、3人まで 割引に なることが あります。最初から 最後まで いっしょに 乗るときだけです。|If you need care or a companion, up to 3 people may also get the discount, only when they ride with you the whole way.|돌봄이나 동반이 필요한 경우 최대 3명까지 할인될 수 있습니다. 처음부터 끝까지 함께 탈 때만입니다.|需要护理或陪同时，最多3人可能享受优惠，仅限全程同行。|需要照護或陪同時，最多3人可能享有優惠，僅限全程同行。
割引に ならない きっぷ|Tickets with no discount|할인되지 않는 표|不适用优惠的车票|不適用優惠的車票
一日乗車券と ドニチエコきっぷは、割引に なりません。|One-day passes and the Donichi Eco Ticket are not discounted.|1일 승차권과 도니치 에코 티켓은 할인되지 않습니다.|一日票和周末环保票不适用优惠。|一日票和週末環保票不適用優惠。
くわしい 決まりを 公式ページで 見る|See the full rules on the official page|자세한 규정을 공식 페이지에서 보기|在官方网页查看详细规定|在官方網頁查看詳細規定
乗り場の 地図を 見る|See the boarding place on a map|승차장 지도 보기|查看乘车点地图|查看乘車處地圖
%1こ 見つかりました|%1 found|%1개를 찾았습니다|找到%1个|找到%1個
乗りかえなしでは 行けません。近くの 行ける バス停です。|No direct bus there. These nearby stops can be reached.|갈아타지 않고는 갈 수 없습니다. 갈 수 있는 가까운 정류장입니다.|无法直达。以下是可直达的附近站点。|無法直達。以下是可直達的附近站點。
ほかの %1こも 見る|Show %1 more|%1개 더 보기|再显示%1个|再顯示%1個
見つかりません|Nothing found|찾을 수 없습니다|未找到|找不到
乗りつぎの 割引|Transfer discount|환승 할인|换乘优惠|轉乘優惠
交通ICカード マナカで 90分以内に 乗りつぐと、おとな 80円、子ども 40円 安くなります。|Transfer within 90 minutes using a manaca IC card and save 80 yen (adult) or 40 yen (child).|교통카드 마나카(manaca)로 90분 이내에 환승하면 어른 80엔, 어린이 40엔 할인됩니다.|使用manaca交通IC卡在90分钟内换乘，成人优惠80日元，儿童优惠40日元。|使用manaca交通IC卡在90分鐘內轉乘，成人優惠80日圓，兒童優惠40日圓。
子どもの ねだんは、6歳から 11歳までです。ゆとりーとラインの 高架の区間は、ねだんが ちがいます。|Child fares are for ages 6 to 11. Fares differ on the elevated section of the Yutorito Line.|어린이 요금은 6세부터 11세까지입니다. 유토리토 라인의 고가 구간은 요금이 다릅니다.|儿童票价适用于6至11岁。Yutorito Line高架区间票价不同。|兒童票價適用於6至11歲。Yutorito Line高架區間票價不同。
2026年12月に 名古屋市交通局のページで 確かめた ねだんです。|Prices checked on the Transportation Bureau City of Nagoya website in December 2026.|2026년 12월에 나고야시 교통국 홈페이지에서 확인한 요금입니다.|票价于2026年12月在名古屋市交通局网站确认。|票價於2026年12月在名古屋市交通局網站確認。
公式ページで 見る|See the official page|공식 페이지에서 보기|查看官方网页|查看官方網頁
変える|Change|변경|更改|變更
名古屋駅|Nagoya Station|나고야역|名古屋站|名古屋站
名古屋駅の 次のバス|Next buses from Nagoya Sta.|나고야역의 다음 버스|名古屋站的下一班车|名古屋站的下一班車
栄の 次のバス|Next buses from Sakae|사카에의 다음 버스|荣的下一班车|榮的下一班車
決める|Set|정하기|设置|設定
非公式アプリです|This is an unofficial app|비공식 앱입니다|本应用为非官方应用|本App為非官方App
「なごやバスなび」は、個人が 作った アプリです。名古屋市交通局とは 関係ありません。|"Nagoya Bus Navi" was made by an individual. It is not connected with the Transportation Bureau City of Nagoya.|'나고야 버스 내비'는 개인이 만든 앱입니다. 나고야시 교통국과 관계가 없습니다.|“名古屋公交导航”由个人制作，与名古屋市交通局无关。|「名古屋公車導航」由個人製作，與名古屋市交通局無關。
データの出どころ|Data sources|데이터 출처|数据来源|資料來源
時刻表・バス停：名古屋市「市バスGTFS-JPデータ」（2026年3月28日改正）を 使いやすい形に 直しました。|Timetables and stops: adapted from the City of Nagoya "City Bus GTFS-JP data" (revised March 28, 2026).|시간표·정류장: 나고야시 '시버스 GTFS-JP 데이터'(2026년 3월 28일 개정)를 가공하여 사용했습니다.|时刻表・车站：由名古屋市“市营公交GTFS-JP数据”（2026年3月28日修订）加工而成。|時刻表・站牌：由名古屋市「市營公車GTFS-JP資料」（2026年3月28日修訂）加工而成。
データのページ|Data page|데이터 페이지|数据页面|資料頁面
お店|Shops|가게|商店|商店
文字|Font|글꼴|字体|字型
プライバシーポリシー|Privacy policy|개인정보 처리방침|隐私政策|隱私權政策
お問い合わせ|Contact|문의|联系我们|聯絡我們
集める情報|Information we collect|수집하는 정보|收集的信息|收集的資訊
「降りる合図」が オンの間は、画面を 消していても 使うことが あります。|While the get-off alert is on, location may be used even when the screen is off.|하차 알림이 켜져 있는 동안에는 화면이 꺼져 있어도 위치를 사용할 수 있습니다.|下车提醒开启期间，即使屏幕关闭也可能使用位置信息。|下車提醒開啟期間，即使螢幕關閉也可能使用位置資訊。
応援（チップ）|Tips|응원 (팁)|支持（打赏）|支持（打賞）
お金の 支払いは、App Storeなどの お店が 行います。カード番号や 名前は、このアプリに とどきません。|Payments are handled by the App Store or other app store. This app never receives your card number or name.|결제는 App Store 등 앱 스토어가 처리합니다. 카드 번호나 이름은 이 앱에 전달되지 않습니다.|付款由App Store等应用商店处理。本应用不会收到您的卡号或姓名。|付款由App Store等應用程式商店處理。本應用程式不會收到您的卡號或姓名。
ウェブ版|Web version|웹 버전|网页版|網頁版
ブラウザで 見る ウェブ版は、GitHubという 会社の サーバーに おいています。安全のために、見た人の IPアドレス（ネットの 住所のような 番号）が GitHubに 記録されます。|The web version is hosted on GitHub's servers. For security, GitHub logs the IP address of visitors.|웹 버전은 GitHub라는 회사의 서버에 있습니다. 보안을 위해 방문자의 IP 주소가 GitHub에 기록됩니다.|网页版存放在GitHub公司的服务器上。为了安全，GitHub会记录访问者的IP地址。|網頁版存放在GitHub公司的伺服器上。為了安全，GitHub會記錄訪客的IP位址。
ほかの会社|Other companies|다른 회사|其他公司|其他公司
声や 支払いを あつかう Appleや Google、GitHubは、それぞれの 会社の きまりで 情報を 守ります。|Apple, Google and GitHub, which handle speech, payments or hosting, protect information under their own privacy policies.|음성이나 결제를 처리하는 Apple, Google, GitHub는 각 회사의 규정에 따라 정보를 보호합니다.|处理语音或付款的Apple、Google和GitHub按照各自的规定保护信息。|處理語音或付款的Apple、Google和GitHub依各自的規定保護資訊。
やめたいとき|Turning things off|그만두고 싶을 때|想停止时|想停止時
今いる場所と マイクは、スマホの 設定で いつでも 止められます。|You can turn off location and microphone access at any time in your phone's settings.|위치와 마이크 사용은 휴대폰 설정에서 언제든지 끌 수 있습니다.|您可以随时在手机设置中关闭位置和麦克风权限。|您可以隨時在手機設定中關閉位置和麥克風權限。
お問い合わせの メール|Emails to us|문의 메일|咨询邮件|諮詢郵件
もらった メールは、返事を するためだけに 使います。「消してほしい」と 書いてもらえれば 消します。|We use your email only to reply to you. Ask us to delete it and we will.|보내 주신 메일은 답장하는 데에만 사용합니다. 삭제를 요청하시면 삭제합니다.|您的邮件仅用于回复。如果您要求删除，我们会删除。|您的郵件僅用於回覆。如果您要求刪除，我們會刪除。
このアプリは、あなたの情報を 集めません。名前や メールアドレスの 登録も ありません。|This app does not collect your information. You never register a name or email address.|이 앱은 사용자의 정보를 수집하지 않습니다. 이름이나 이메일 등록도 없습니다.|本应用不收集您的信息，也无需注册姓名或邮箱。|本App不收集您的資訊，也無需註冊姓名或電子郵件。
今いる場所|My location|현재 위치|我的位置|我的位置
近くのバス停や お店を 出すときと、「降りる合図」のときだけ 使います。スマホの中だけで 計算し、どこにも 送りません。|Used only to show nearby stops and shops, and for the get-off alert. It is processed on your phone and never sent anywhere.|가까운 정류장과 가게 표시, '하차 알림'에만 사용합니다. 휴대폰 안에서만 계산하며 어디에도 보내지 않습니다.|仅用于显示附近的车站和商店，以及“下车提醒”。只在手机内计算，不会发送到任何地方。|僅用於顯示附近的站牌和商店，以及「下車提醒」。只在手機內計算，不會傳送到任何地方。
あなたのスマホの中だけに 残ります。アプリを 消すと、いっしょに 消えます。|Saved only on your phone. They are deleted when you delete the app.|휴대폰 안에만 저장됩니다. 앱을 삭제하면 함께 지워집니다.|只保存在您的手机里。删除应用后会一并删除。|只儲存在您的手機裡。刪除App後會一併刪除。
広告|Advertising|광고|广告|廣告
広告は ありません。人の動きを 調べる しくみも 入れていません。|There are no ads and no tracking.|광고가 없습니다. 사용자를 추적하는 기능도 없습니다.|没有广告，也没有任何跟踪功能。|沒有廣告，也沒有任何追蹤功能。
晴れ|Sunny|맑음|晴|晴
曇り|Cloudy|흐림|多云|多雲
雨|Rain|비|雨|雨
大雨|Heavy rain|큰비|大雨|大雨
雪|Snow|눈|雪|雪
このあと 雨かも|Maybe rain later|나중에 비 올 수도|稍后可能下雨|稍後可能下雨
このあと 雪かも|Maybe snow later|나중에 눈 올 수도|稍后可能下雪|稍後可能下雪
今日の 天気予報|Today's forecast|오늘의 일기예보|今天的天气预报|今天的天氣預報
天気|Weather|날씨|天气|天氣
天気：気象庁の 予報を 短く 直しました。|Weather: shortened from the Japan Meteorological Agency (JMA) forecast.|날씨: 일본 기상청 예보를 짧게 고쳤습니다.|天气：根据日本气象厅的预报缩写。|天氣：根據日本氣象廳的預報縮寫。
気象庁の 天気予報|JMA weather forecast|일본 기상청 일기예보|日本气象厅天气预报|日本氣象廳天氣預報
トップの 天気は、気象庁の ページから もらいます。今いる場所は 送りません。IPアドレス（ネットの 住所のような 番号）は、気象庁に 伝わります。|The weather on the home screen comes from the Japan Meteorological Agency (JMA) website. Your location is not sent. JMA can see your IP address (a number that works like an address on the internet).|첫 화면의 날씨는 일본 기상청 사이트에서 가져옵니다. 현재 위치는 보내지 않습니다. IP 주소(인터넷 주소 같은 번호)는 기상청에 전달됩니다.|首页的天气来自日本气象厅网站。不会发送您的位置。IP地址（类似网络住址的号码）会传给气象厅。|首頁的天氣來自日本氣象廳網站。不會傳送您的位置。IP位址（類似網路住址的號碼）會傳給氣象廳。
地図アプリ|Maps app|지도 앱|地图应用|地圖App
地図|Map|지도|地图|地圖
「地図」や「地図アプリで ひらく」を 押すと、その場所が 地図アプリに 伝わります。|When you tap "Map" or "Open in Maps", that place is passed to the maps app.|'지도'나 '지도 앱에서 열기'를 누르면 해당 장소가 지도 앱에 전달됩니다.|点选“地图”或“在地图应用中打开”时，该地点会传给地图应用。|點選「地圖」或「在地圖App中開啟」時，該地點會傳給地圖App。
バス停の名前から|By stop name|정류장 이름으로|按站名|依站名
時|Hour|시|时|時
平日|Weekdays|평일|平日|平日
土曜|Saturday|토요일|周六|週六
日曜・休日|Sun. & holidays|일요일·공휴일|周日・节假日|週日・假日
メーグルは、月曜日が お休みです。月曜日が 祝日のときは 走り、次の平日が お休みです。|The Me~guru bus does not run on Mondays. If Monday is a holiday it runs, and the next weekday is off.|메구루 버스는 월요일에 쉽니다. 월요일이 공휴일이면 운행하고 다음 평일에 쉽니다.|Me~guru观光巴士周一停运。周一为节假日时照常运行，下一个平日停运。|Me~guru觀光巴士週一停駛。週一為假日時照常行駛，下一個平日停駛。
バスが|Bus|버스|公交|公車
とおる ところ|lane|통로|车道|車道
おりる ところ|Get off|하차장|下车处|下車處
きた|North|북|北|北
にし|West|서|西|西
みなみ|South|남|南|南
つうろ|Aisle|통로|通道|通道
なごやバスなび（非公式）　データ：名古屋市 市バスGTFS-JP CC BY 4.0　2026年3月28日改正|Nagoya Bus Navi (unofficial)  Data: City of Nagoya City Bus GTFS-JP, CC BY 4.0, revised March 28, 2026|나고야 버스 내비(비공식) 데이터: 나고야시 시버스 GTFS-JP CC BY 4.0 2026년 3월 28일 개정|名古屋公交导航（非官方）　数据：名古屋市 市营公交GTFS-JP CC BY 4.0　2026年3月28日修订|名古屋公車導航（非官方）　資料：名古屋市 市營公車GTFS-JP CC BY 4.0　2026年3月28日修訂
ここから 乗りかえなしで 行ける バス停は 見つかりません。|No stop found that you can reach from here without changing buses.|여기서 갈아타지 않고 갈 수 있는 정류장을 찾지 못했습니다.|没有找到从这里可直达的车站。|沒有找到從這裡可直達的站牌。
見つかりません。ひらがなで ためしてください。|Not found. Try typing it in Roman letters.|찾지 못했습니다. 로마자로 입력해 보세요.|未找到。请尝试输入罗马字。|找不到。請嘗試輸入羅馬字。
お知らせが 使えません|Notifications are off|알림을 사용할 수 없습니다|无法使用通知|無法使用通知
スマホの設定で、このアプリの 通知を オンにしてください。|Please turn on notifications for this app in your phone's settings.|휴대폰 설정에서 이 앱의 알림을 켜 주세요.|请在手机设置中开启本应用的通知。|請在手機設定中開啟本App的通知。
まもなく バスが来ます|Your bus is coming soon|곧 버스가 옵니다|公交即将到站|公車即將到站
まもなく\\nバスが来ます|Your bus is\\ncoming soon|곧 버스가\\n옵니다|公交\\n即将到站|公車\\n即將到站
%1発|departs %1|%1 출발|%1发车|%1發車
つぎで降りるよ|Get off at the next stop|다음에 내리세요|下一站下车|下一站下車
つぎで\\n降りるよ|Get off at\\nthe next stop|다음에\\n내리세요|下一站\\n下车|下一站\\n下車
次は %1 です|Next: %1|다음은 %1입니다|下一站：%1|下一站：%1
降りる合図|Get-off alert|하차 알림|下车提醒|下車提醒
降りるバス停が近づいたら知らせます|We'll alert you when your stop is near|내릴 정류장이 가까워지면 알려 드립니다|快到下车站时会提醒您|快到下車站時會提醒您
やめる|Stop|취소|取消|取消
の 5分前に お知らせ|– alert 5 min before|5분 전에 알림|发车前5分钟提醒|發車前5分鐘提醒
わかった|OK|확인|知道了|知道了
よみこめませんでした。もういちど ひらいてください。|Couldn't load. Please open the app again.|불러오지 못했습니다. 다시 열어 주세요.|加载失败，请重新打开。|載入失敗，請重新開啟。
いつものバス停を 変える|Change my stops|내 정류장 변경|更改常用车站|變更常用站牌
作った人|Made by|만든 사람|制作者|製作者
3つ 入っています。変えるときは、どれかを 外してください。|You have 3 stops. To change, remove one first.|3개가 모두 찼습니다. 바꾸려면 하나를 빼 주세요.|已有3个车站。如需更改，请先移除一个。|已有3個站牌。如需更改，請先移除一個。
バスターミナル|Bus terminals|버스 터미널|公交总站|公車總站
名古屋駅・栄 バスターミナル|Nagoya Sta. & Sakae bus terminals|나고야역·사카에 버스 터미널|名古屋站・荣 公交总站|名古屋站・榮 公車總站
栄|Sakae|사카에|荣（栄）|榮（栄）
JRゲートタワー 1階|JR Gate Tower 1F|JR 게이트타워 1층|JR Gate Tower 1楼|JR Gate Tower 1樓
オアシス21|Oasis 21|오아시스 21|Oasis 21|Oasis 21
名古屋駅 バスターミナル|Nagoya Station Bus Terminal|나고야역 버스 터미널|名古屋站公交总站|名古屋站公車總站
栄 バスターミナル|Sakae Bus Terminal|사카에 버스 터미널|荣（栄）公交总站|榮（栄）公車總站
入口と 目印|Entrances and landmarks|입구와 표지|入口与标志物|入口與地標
バスターミナルの 入口と 目印|Terminal entrances and landmarks|버스 터미널 입구와 표지|总站入口与标志物|總站入口與地標
バスターミナルの図|Map of the bus terminal|버스 터미널 그림|公交总站示意图|公車總站示意圖
のりば|Platforms|승강장|站台|月台
JRゲートタワーの北、KITTE名古屋の西に あります。1階です。|North of JR Gate Tower and west of KITTE Nagoya, on 1F (ground floor).|JR 게이트타워의 북쪽, KITTE 나고야의 서쪽 1층에 있습니다.|位于JR Gate Tower北侧、KITTE名古屋西侧的1楼。|位於JR Gate Tower北側、KITTE名古屋西側的1樓。
のりばの ドアの 左の壁に、行き先が 書いてあります。|Destinations are written on the wall to the left of each platform door.|승강장 문 왼쪽 벽에 행선지가 적혀 있습니다.|站台门左侧的墙上写有目的地。|月台門左側的牆上寫有目的地。
のりば 21・22は、ターミナルの 外の道路に あります。|Platforms 21 & 22 are on the street, outside the terminal.|승강장 21·22는 터미널 바깥 도로에 있습니다.|站台21、22在总站外面的路边。|月台21、22在總站外面的路邊。
のりば 11〜25は、ターミナルの 外の道路に あります。|Platforms 11–25 are on the street, outside the terminal.|승강장 11~25는 터미널 바깥 도로에 있습니다.|站台11〜25在总站外面的路边。|月台11〜25在總站外面的路邊。
JR名古屋駅の 入口|JR Nagoya Station entrance|JR 나고야역 입구|JR名古屋站入口|JR名古屋站入口
JR名古屋駅の 建物から、そのまま つながっています。|Directly connected to the JR Nagoya Station building.|JR 나고야역 건물에서 바로 이어집니다.|与JR名古屋站大楼直接相连。|與JR名古屋站大樓直接相連。
JRゲートタワーの 入口|JR Gate Tower entrance|JR 게이트타워 입구|JR Gate Tower入口|JR Gate Tower入口
目印は、桜通口の タクシー乗り場です。桜通口を 出て 左へ 進み、ゲートタワーの1階を まっすぐ 通りぬけます。|Landmark: the taxi stand at the Sakura-dori Exit. Go out of that exit, turn left, and walk straight through 1F of the Gate Tower.|표지는 사쿠라도리 출구의 택시 승강장입니다. 출구로 나와 왼쪽으로 가서 게이트타워 1층을 곧장 통과합니다.|标志物是樱通口的出租车站。出樱通口后向左走，直行穿过Gate Tower 1楼。|地標是櫻通口的計程車站。出櫻通口後向左走，直行穿過Gate Tower 1樓。
歩道の 入口|Sidewalk entrance|보도 쪽 입구|人行道入口|人行道入口
目印は、「中央郵便局」の交差点です。その 角の 歩道に あります。|Landmark: the "Chuo Yubinkyoku" (中央郵便局) intersection. It is on the sidewalk at the corner.|표지는 '중앙우체국(中央郵便局)' 교차로입니다. 그 모퉁이 보도에 있습니다.|标志物是“中央郵便局”路口，入口在路口转角的人行道旁。|地標是「中央郵便局」路口，入口在路口轉角的人行道旁。
KITTE名古屋の 入口|KITTE Nagoya entrance|KITTE 나고야 입구|KITTE名古屋入口|KITTE名古屋入口
目印は、KITTE名古屋の 建物です。1階を 通りぬけます。|Landmark: the KITTE Nagoya building. Walk through its 1F.|표지는 KITTE 나고야 건물입니다. 1층을 통과합니다.|标志物是KITTE名古屋大楼，穿过1楼即到。|地標是KITTE名古屋大樓，穿過1樓即到。
オアシス21の 中に あります。目印は、高い 所にある 大きな ガラスの屋根です。のりばは、道路より 少し低い 所です。|Inside Oasis 21. Landmark: the big glass roof high above. The platforms are slightly below street level.|오아시스 21 안에 있습니다. 표지는 높은 곳에 있는 큰 유리 지붕입니다. 승강장은 도로보다 조금 낮은 곳에 있습니다.|位于Oasis 21内。标志物是高处的大玻璃屋顶。站台比路面略低。|位於Oasis 21內。地標是高處的大玻璃屋頂。月台比路面略低。
南の 入口|South entrance|남쪽 입구|南入口|南入口
目印は、「4A」と 書いた 出口です。その 近くの 坂を 下りると、自動ドアが あります。|Landmark: the exit marked "4A". Go down the slope near it to the automatic door.|표지는 '4A'라고 적힌 출구입니다. 근처 경사로를 내려가면 자동문이 있습니다.|标志物是写着“4A”的出口。沿附近的坡道下去就是自动门。|地標是寫著「4A」的出口。沿附近的坡道下去就是自動門。
西の 入口|West entrance|서쪽 입구|西入口|西入口
目印は、オアシス21の 下の広場「銀河の広場」です。エスカレーターか エレベーターで 上がります。|Landmark: "Galaxy Plaza" (銀河の広場), the lower plaza of Oasis 21. Take the escalator or elevator up.|표지는 오아시스 21 아래쪽의 '은하의 광장(銀河の広場)'입니다. 에스컬레이터나 엘리베이터로 올라갑니다.|标志物是Oasis 21下层的“银河广场（銀河の広場）”。乘自动扶梯或电梯上楼。|地標是Oasis 21下層的「銀河廣場（銀河の広場）」。搭手扶梯或電梯上樓。
北の 入口|North entrance|북쪽 입구|北入口|北入口
目印は、1番のりばです。ターミナルの 北の端に あります。|Landmark: Platform 1. It is at the north end of the terminal.|표지는 1번 승강장입니다. 터미널의 북쪽 끝에 있습니다.|标志物是1号站台，位于总站最北端。|地標是1號月台，位於總站最北端。
ほかの バス|Other buses|다른 버스|其他公交|其他公車
ぎんがの|Galaxy|은하의|银河|銀河
ひろば|Plaza|광장|广场|廣場
KITTE|KITTE|KITTE|KITTE|KITTE
JRゲートタワー|JR Gate Tower|JR 게이트타워|JR Gate Tower|JR Gate Tower
4A|4A|4A|4A|4A
お気に入りの<br>バス停|Favorite<br>stops|즐겨찾기<br>정류장|收藏的<br>车站|收藏的<br>站牌
お気に入りの バス停|Favorite stops|즐겨찾기 정류장|收藏的车站|收藏的站牌
10こ 入っています。変えるときは、どれかを 外してください。|You have 10 stops. To change, remove one first.|10개가 모두 찼습니다. 바꾸려면 하나를 빼 주세요.|已有10个车站。如需更改，请先移除一个。|已有10個站牌。如需更改，請先移除一個。
下から 選ぶと、ここに 入ります。10こまで 入れられます。|Choose stops below to add them here. You can add up to 10.|아래에서 선택하면 여기에 추가됩니다. 10개까지 넣을 수 있습니다.|从下面选择后会加入这里，最多10个。|從下面選擇後會加入這裡，最多10個。
まだ ありません。10こまで 入れられます。|Nothing here yet. You can add up to 10 stops.|아직 없습니다. 10개까지 넣을 수 있습니다.|还没有内容。最多可加入10个。|還沒有內容。最多可加入10個。
お気に入りを ふやす・外す|Add or remove favorites|즐겨찾기 추가·빼기|添加／移除收藏|新增／移除收藏
★ お気に入りから 外す|★ Remove from favorites|★ 즐겨찾기에서 빼기|★ 从收藏移除|★ 從收藏移除
☆ お気に入りに 入れる|☆ Add to favorites|☆ 즐겨찾기에 추가|☆ 加入收藏|☆ 加入收藏
いつものバス停・お気に入り|My stops and favorites|내 정류장·즐겨찾기|常用车站・收藏|常用站牌・收藏
作っている人を 応援|Support the maker|만든 사람 응원하기|支持开发者|支持開發者
もらった 応援は、アプリを もっと 使いやすく 直すために 使います。|Your support goes toward making this app easier to use.|보내 주신 응원은 앱을 더 쓰기 쉽게 고치는 데 사용합니다.|您的支持将用于让应用更好用。|您的支持將用於讓應用程式更好用。
1回だけの 支払いです。毎月 かかることは ありません。|One-time payment. You will not be charged every month.|한 번만 결제됩니다. 매달 청구되지 않습니다.|仅支付一次，不会按月扣费。|僅付款一次，不會按月扣款。
いまは チップを 使えません。あとで もういちど ひらいてください。|Tips are not available now. Please try again later.|지금은 팁을 사용할 수 없습니다. 나중에 다시 열어 주세요.|目前无法打赏，请稍后再试。|目前無法打賞，請稍後再試。
読みこんでいます|Loading…|불러오는 중입니다|正在加载…|載入中…
お金は かかりません|You will not be charged|요금이 청구되지 않습니다|不会收费|不會收費
ここは 確認用の ページです。アプリに なると、ここで チップが できます。|This is a preview page. Tips will work here in the app.|이곳은 확인용 페이지입니다. 앱이 되면 여기서 팁을 줄 수 있습니다.|这是预览页面。在应用中可在此打赏。|這是預覽頁面。在App中可在此打賞。
運転手の コアラ：はち太|Koala bus driver: Hachita|버스 기사 코알라: 하치타|考拉司机：Hachita（はち太）|無尾熊司機：Hachita（はち太）
はち太も、とても よろこんでいます。|Hachita is very happy, too.|하치타도 무척 기뻐하고 있어요.|Hachita也非常高兴。|Hachita也非常高興。
いつも ありがとうございます。|Thank you for using this app.|늘 이용해 주셔서 감사합니다.|感谢您一直以来的使用。|感謝您一直以來的使用。
使いやすさを 大切に しているので、広告は ありません。ぜんぶ 無料です。|We care about ease of use, so there are no ads. Everything is free.|사용하기 편한 앱을 위해 광고를 넣지 않았습니다. 모두 무료입니다.|为了方便好用，本应用没有广告，全部免费。|為了方便好用，本App沒有廣告，全部免費。
気に入ったら、応援してもらえると うれしいです。|If you like it, we'd be happy to have your support.|마음에 드셨다면 응원해 주시면 기쁘겠습니다.|如果您喜欢，欢迎支持我们。|如果您喜歡，歡迎支持我們。
チップを しなくても、全部 使えます。|You can use everything without leaving a tip.|팁을 주지 않아도 모두 사용할 수 있습니다.|不打赏也可以使用全部功能。|不打賞也可以使用全部功能。
ありがとう ございます！|Thank you!|감사합니다!|谢谢您！|謝謝您！
確認を 待っています|Waiting for approval|승인을 기다리고 있습니다|正在等待确认|正在等待確認
許可が 出ると、チップが 届きます。|Your tip will arrive once it is approved.|승인되면 팁이 전달됩니다.|获得批准后，打赏就会送达。|獲得核准後，打賞就會送達。
チップが できませんでした|The tip did not go through|팁을 보내지 못했습니다|打赏未成功|打賞未成功
お金は かかっていないか、App Storeなどの 購入の 記録で たしかめてください。|Please check your purchase history in the App Store or Google Play to see whether you were charged.|요금이 청구되었는지 App Store 등의 구매 내역에서 확인해 주세요.|请在App Store等的购买记录中确认是否已扣费。|請在App Store等的購買紀錄中確認是否已扣款。
金額を 決める|Choose an amount|금액 정하기|选择金额|選擇金額
この 金額で 応援|Send this amount|이 금액으로 응원|以此金额支持|以此金額支持
減らす|Less|줄이기|减少|減少
増やす|More|늘리기|增加|增加
いちばん 早い|Next bus|가장 빠른 버스|最早一班|最早一班
まもなく 到着します|Arriving now|곧 도착합니다|即将到站|即將到站
あと <b>%1</b>分で 到着します|Arrives in <b>%1</b> min|<b>%1</b>분 후 도착합니다|<b>%1</b>分钟后到站|<b>%1</b>分鐘後到站
時刻表の 時間です。おくれることが あります。|Times are from the timetable. Buses may run late.|시간표 기준 시각입니다. 늦어질 수 있습니다.|时间以时刻表为准，可能会晚点。|時間以時刻表為準，可能會誤點。
下から 選ぶと、ここに 入ります。3つまで 入れられます。|Choose stops below to add them here. You can add up to 3.|아래에서 선택하면 여기에 추가됩니다. 3개까지 넣을 수 있습니다.|从下面选择后会加入这里，最多3个。|從下面選擇後會加入這裡，最多3個。
あと<b>%1</b>分|<b>%1</b> min|<b>%1</b>분 후|还有<b>%1</b>分钟|還有<b>%1</b>分鐘
音声で 入力|Voice input|음성으로 입력|语音输入|語音輸入
マイク|Microphone|마이크|麦克风|麥克風
＋ ふやす|+ Add|+ 추가|＋ 添加|＋ 新增
いっぱいです|List is full|가득 찼습니다|已满|已滿
見つかりません。もういちど 話してください。|Not found. Please say it again.|찾을 수 없습니다. 다시 말해 주세요.|未找到，请再说一次。|找不到，請再說一次。
聞いています|Listening…|듣고 있습니다|正在聆听|正在聆聽
マイクが 使えません|Microphone not available|마이크를 사용할 수 없습니다|无法使用麦克风|無法使用麥克風
聞きとれませんでした|Sorry, I did not catch that|알아듣지 못했습니다|没有听清|沒有聽清楚
キーボードの マイクの しるしを 押しても、声で 入れられます。|You can also tap the microphone on your keyboard.|키보드의 마이크 표시를 눌러도 음성으로 입력할 수 있습니다.|也可以点按键盘上的麦克风进行语音输入。|也可以點按鍵盤上的麥克風進行語音輸入。
もういちど、バス停の名前だけを ゆっくり 話してください。|Please say only the stop name again, slowly.|정류장 이름만 천천히 다시 말해 주세요.|请再慢慢说一次车站名称。|請再慢慢說一次站牌名稱。
マイクは、「音声で 入力」を 押したときだけ 使います。声を 文字に するために、AppleやGoogleに 送られることが あります。このアプリは 声を 残しません。|The microphone is used only when you tap “Voice input”. Your voice may be sent to Apple or Google to turn it into text. This app does not keep your voice.|마이크는 "음성으로 입력"을 누를 때만 사용합니다. 음성을 글자로 바꾸기 위해 Apple이나 Google로 전송될 수 있습니다. 이 앱은 음성을 저장하지 않습니다.|仅在点按“语音输入”时使用麦克风。为转换成文字，语音可能会发送给Apple或Google。本应用不会保存语音。|僅在點按「語音輸入」時使用麥克風。為轉換成文字，語音可能會傳送給Apple或Google。本App不會保存語音。
声で 聞く|Listen|음성으로 듣기|语音播报|語音播報
この ことばの 声が ありません|No voice for this language|이 언어의 음성이 없습니다|没有该语言的语音|沒有此語言的語音
スマホの 設定で、読み上げの 声を 入れてください。|Please add a text-to-speech voice in your phone’s settings.|휴대폰 설정에서 음성 읽기용 음성을 추가해 주세요.|请在手机设置中添加朗读语音。|請在手機設定中加入朗讀語音。
今のバス|Live bus|버스 위치|实时公交|公車動態
「今のバス」を 押すと、名古屋市交通局の ページが ひらきます。そのバス停の 名前が ページに 伝わります。|Tapping "Live bus" opens the Transportation Bureau City of Nagoya website. The name of that stop is passed to the page.|'버스 위치'를 누르면 나고야시 교통국 페이지가 열립니다. 해당 정류장 이름이 페이지에 전달됩니다.|点按“实时公交”会打开名古屋市交通局的网页，该站名会传给网页。|點按「公車動態」會開啟名古屋市交通局的網頁，該站名會傳給網頁。
画面を つけたままに してください|Keep the screen on|화면을 켜 두세요|请保持屏幕常亮|請保持螢幕開啟
よみこめませんでした。|Couldn't load.|불러오지 못했습니다.|加载失败。|載入失敗。
もういちど ためす|Try again|다시 시도|再试一次|再試一次
場所を 調べています|Finding your location|위치를 찾고 있습니다|正在查找位置|正在查詢位置
お知らせを 予約できませんでした。画面を ひらいたままに してください。|The alert could not be scheduled. Please keep this screen open.|알림을 예약하지 못했습니다. 화면을 켜 두세요.|无法预约提醒。请保持屏幕打开。|無法預約提醒。請保持螢幕開啟。
場所が 分からないので、時刻表の 時間で 知らせます。|Your location is unknown, so the alert will follow the timetable.|위치를 알 수 없어 시간표 시각에 맞춰 알려 드립니다.|无法获取位置，将按时刻表的时间提醒您。|無法取得位置，將依時刻表的時間提醒您。
お店のデータを よみこめませんでした。|Couldn't load the shop data.|가게 정보를 불러오지 못했습니다.|店铺数据加载失败。|店家資料載入失敗。
そろそろ降ります|Your stop may be near|곧 내릴 정류장일 수 있습니다|可能快到站了|可能快到站了
そろそろ\\n降ります|Your stop may be near|곧 내릴 정류장일 수 있습니다|可能快到站了|可能快到站了
%1 が 近いかもしれません。バスが おくれていると、まだ 先です。外や 放送で たしかめてください。|%1 may be near. If the bus is late, it is still ahead. Please check outside or listen to the announcements.|%1 정류장이 가까울 수 있습니다. 버스가 늦으면 아직 멀었습니다. 밖이나 안내 방송으로 확인해 주세요.|%1可能快到了。如果公交晚点，则还没到。请看窗外或听广播确认。|%1可能快到了。如果公車誤點，則還沒到。請看窗外或聽廣播確認。
時刻表の 時間で 知らせています。バスが おくれていると、まだ 先です。外や バスの 放送で たしかめてください。|This alert follows the timetable. If the bus is late, your stop is still ahead. Please check outside or listen to the bus announcements.|시간표 시각에 맞춘 알림입니다. 버스가 늦으면 아직 멀었습니다. 밖이나 버스 안내 방송으로 확인해 주세요.|这是按时刻表时间的提醒。如果公交晚点，则还没到。请看窗外或听车内广播确认。|這是按時刻表時間的提醒。如果公車誤點，則還沒到。請看窗外或聽車內廣播確認。
基幹バス新出来町線は、降りるときです。|On the Key Route Shin-Dekimachi Line, do this when you get off.|기간버스 신데키마치선은 내릴 때 합니다.|干线公交新出来町线则在下车时办理。|幹線公車新出來町線則在下車時辦理。
最後に 直した日|Last updated|마지막 수정일|最后更新日期|最後更新日期
バス停を さがす|Find a stop|정류장 찾기|查找车站|尋找站牌
バス停の名前か、バスの番号を 話してください。|Say a stop name or a bus number.|정류장 이름이나 버스 번호를 말해 주세요.|请说出车站名称或公交编号。|請說出站牌名稱或公車編號。
バスの番号で さがす|Find by bus number|버스 번호로 찾기|按公交编号查找|依公車編號尋找
このバスを 見る|See this bus|이 버스 보기|查看此公交|查看此公車
バス停の名前|Stop name|정류장 이름|车站名称|站牌名稱
白い らんに 文字を 打つか、「押して 話す」を 押してください。|Type in the white box, or tap "Tap and speak".|흰 칸에 글자를 입력하거나 "눌러서 말하기"를 누르세요.|请在白色框输入文字，或点按“点按说话”。|請在白色框輸入文字，或點按「點按說話」。
白い らんに 文字を 打ってください。|Type in the white box.|흰 칸에 글자를 입력하세요.|请在白色框输入文字。|請在白色框輸入文字。
すこし 待ってください|Please wait a moment|잠시 기다려 주세요|请稍等|請稍等
マイクを 使う 準備を しています。「許可」と 出たら 押してください。|Getting the microphone ready. If asked, tap Allow.|마이크를 준비하고 있습니다. '허용'이 나오면 눌러 주세요.|正在准备麦克风。如果出现“允许”，请点按。|正在準備麥克風。如果出現「允許」，請點按。
通話中や、ほかのアプリが マイクを 使っていると 聞きとれません。下の らんに 文字でも 入れられます。|It cannot hear you during a call or while another app uses the microphone. You can also type below.|통화 중이거나 다른 앱이 마이크를 쓰고 있으면 들을 수 없습니다. 아래 칸에 입력할 수도 있습니다.|通话中或其他应用正在使用麦克风时无法听取。也可以在下面输入文字。|通話中或其他應用程式正在使用麥克風時無法聽取。也可以在下面輸入文字。
乗る場所と 降りる場所で 検索|Search by start and stop|타는 곳과 내리는 곳으로 검색|按上下车站搜索|依上下車站搜尋
バスを さがす|Find a bus|버스 찾기|查找公交|尋找公車
乗る場所|Get on at|타는 곳|上车站|上車站
降りる場所|Get off at|내리는 곳|下车站|下車站
先に 乗る場所を 選んでください。|Choose where you get on first.|먼저 타는 곳을 골라 주세요.|请先选择上车站。|請先選擇上車站。
チップは、App Storeの アプリから できるように なります。この ページでは、お金は かかりません。|Tips will be possible in the App Store app. Nothing is charged on this page.|팁은 App Store 앱에서 할 수 있게 됩니다. 이 페이지에서는 돈이 들지 않습니다.|小费功能将在 App Store 的应用中提供。本页面不会收费。|小費功能將在 App Store 的應用程式中提供。本頁面不會收費。
乗る時間|Get on|타는 시각|上车时间|上車時間
降りる時間|Get off|내리는 시각|下车时间|下車時間
降りる場所を えらびなおす|Change where to get off|내리는 곳 다시 선택|重新选择下车站|重新選擇下車站
もしかして|Did you mean|혹시|您是不是要找|您是不是要找
漢字の読み|Kanji readings|한자 읽기|汉字读音|漢字讀音
押して さがす|Tap to search|눌러서 찾기|点按查找|點按尋找
トップに もどる|Top page|처음 화면으로|返回首页|返回首頁
押して 話す|Tap and speak|눌러서 말하기|点按说话|點按說話
ことば|Language|언어|语言|語言`;
const I18N = (() => {
  const t = { en: {}, ko: {}, zhs: {}, zht: {} };
  TABLE.trim().split('\n').forEach(l => { const [k, ...v] = l.split('|').map(x => x.replace(/\\n/g, '\n')); ['en', 'ko', 'zhs', 'zht'].forEach((g, i) => t[g][k] = v[i]); });
  t.nagoya = DIALECT; return t;
})();
// かな → ハングル（韓国の外来語の書き方に合わせた、よみの目安）
const Hangul = (() => {
  const C = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', VO = { a: 'ㅏ', i: 'ㅣ', u: 'ㅜ', e: 'ㅔ', o: 'ㅗ', ya: 'ㅑ', yu: 'ㅠ', yo: 'ㅛ', wa: 'ㅘ', eu: 'ㅡ' };
  const row = (s, c, i) => [...s].map((k, n) => [k, [c, 'aiueo'[n], i]]);
  const M = Object.fromEntries([...row('あいうえお', 'ㅇ'), ...row('かきくけこ', 'ㅋ', 'ㄱ'), ...row('がぎぐげご', 'ㄱ'), ...row('さしすせそ', 'ㅅ'), ...row('ざじずぜぞ', 'ㅈ'), ...row('たちつてと', 'ㅌ', 'ㄷ'), ...row('だぢづでど', 'ㄷ'), ...row('なにぬねの', 'ㄴ'), ...row('はひふへほ', 'ㅎ'), ...row('ばびぶべぼ', 'ㅂ'), ...row('ぱぴぷぺぽ', 'ㅍ'), ...row('まみむめも', 'ㅁ'), ...row('らりるれろ', 'ㄹ'),
    ['す', ['ㅅ', 'eu']], ['ず', ['ㅈ', 'eu']], ['づ', ['ㅈ', 'eu']], ['ぢ', ['ㅈ', 'i']], ['ち', ['ㅊ', 'i', 'ㅈ']], ['つ', ['ㅆ', 'eu']], ['や', ['ㅇ', 'ya']], ['ゆ', ['ㅇ', 'yu']], ['よ', ['ㅇ', 'yo']], ['わ', ['ㅇ', 'wa']], ['を', ['ㅇ', 'o']], ['ゔ', ['ㅂ', 'u']]]);
  const mk = (c, v, f = 0) => String.fromCharCode(0xAC00 + (C.indexOf(c) * 21 + V.indexOf(VO[v])) * 28 + f);
  function conv(s) {
    let o = '', head = true, last = '';
    for (let i = 0; i < s.length; i++) {
      const k = s[i], n = s[i + 1] || '';
      if ((k === 'ん' || k === 'っ') && o) { const c = o.charCodeAt(o.length - 1) - 0xAC00; if (c >= 0 && c % 28 === 0) o = o.slice(0, -1) + String.fromCharCode(c + 0xAC00 + (k === 'ん' ? 4 : 19)); last = ''; continue; }
      if (k === 'ー' || (k === 'う' && /[ou]$/.test(last)) || (k === 'お' && /o$/.test(last))) { last = ''; continue; }
      const m = M[k]; if (!m) { o += k; head = !/[0-9０-９]/.test(k); last = ''; continue; }
      let [c, v, ini] = m; if (head && ini) c = ini;
      const y = 'ゃゅょ'.indexOf(n), e = 'ぁぃぅぇぉ'.indexOf(n);
      if (n && y >= 0) { v = (c === 'ㅈ' || c === 'ㅊ' ? ['a', 'u', 'o'] : ['ya', 'yu', 'yo'])[y]; i++; } else if (n && e >= 0) { v = 'aiueo'[e]; i++; }
      o += mk(c, v); last = v; head = false;
    }
    return o;
  }
  // さがすとき: 카/가 のような ちがいを気にしない
  const loose = s => [...s.replace(/\s/g, '')].map(ch => { const c = ch.charCodeAt(0) - 0xAC00; if (c < 0 || c > 11171) return ch; const a = C[Math.floor(c / 588)], b = { ㅋ: 'ㄱ', ㄲ: 'ㄱ', ㅌ: 'ㄷ', ㄸ: 'ㄷ', ㅊ: 'ㅈ', ㅉ: 'ㅈ', ㅆ: 'ㅈ', ㅍ: 'ㅂ', ㅃ: 'ㅂ' }[a] || a; return String.fromCharCode(0xAC00 + C.indexOf(b) * 588 + c % 588); }).join('');
  return { conv, loose };
})();
if (typeof module !== 'undefined') module.exports = { I18N, Hangul, LANGS };
