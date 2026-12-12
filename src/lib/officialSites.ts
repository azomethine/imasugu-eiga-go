/**
 * 映画館の公式サイト（予約ページが分かる館はその上映スケジュール・予約ページ）。
 *
 * 上映データに「その回の公式予約ページ」が無いときに、MovieWalker の代わりに開く先。
 * キーは MovieWalker の映画館 ID（例: th241）。
 *
 * ・2026-12-12 に MovieWalker の各映画館ページに載っている「公式サイト」リンクを
 *   1 館ずつ見て書き写したもの。推測で作った URL は入れていない。
 * ・TOHOシネマズは上映データの予約リンクに入っている劇場番号（site_cd）から
 *   上映スケジュールページを指している（MovieWalker の公式リンクと番号が一致することを確認済み）。
 * ・ここに無い映画館は、今まで通り MovieWalker の上映ページを開く。
 */
export const OFFICIAL_SITES: Record<string, string> = {
  // 予約リンクが 1 件も無い映画館
  th824: 'https://www.bunkamura.co.jp/cinema_miyashita/', // Bunkamuraル・シネマ 渋谷宮下
  th865: 'https://lumiarc.jp/', // LumiArc GINZA
  th241: 'https://www.smt-cinema.com/site/saitama/', // MOVIXさいたま
  th614: 'https://www.smt-cinema.com/site/kameari/index.html', // MOVIX亀有
  th486: 'https://www.smt-cinema.com/site/kawaguchi/', // MOVIX川口
  th119: 'https://www.smt-cinema.com/site/akishima/', // MOVIX昭島
  th131: 'https://tjoy.jp/tjoy-prince-shinagawa', // T・ジョイPRINCE品川
  th130: 'https://tjoy.jp/t-joy_seibu_oizumi', // T・ジョイSEIBU大泉
  th839: 'https://tjoy.jp/t-joy_emiterrace_tokorozawa', // T・ジョイエミテラス所沢
  th256: 'https://www.unitedcinemas.jp/ygc/index.html', // YEBISU GARDEN CINEMA
  th760: 'http://www.cinemasunshine.co.jp/theater/gdcs/', // グランドシネマサンシャイン 池袋
  th681: 'https://tjoy.jp/kounosu-cinema', // こうのすシネマ
  th833: 'https://theaterguild.co/movie/space/daikanyama/', // シアターギルド代官山
  th612: 'https://www.unitedcinemas.jp/satte/', // シネプレックス幸手
  th59: 'http://www.cinemart.co.jp/theater/shinjuku/', // シネマート新宿
  th170: 'http://www.cinemavera.com/', // シネマヴェーラ渋谷
  th849: 'https://www.cinemasunshine.co.jp/theater/misato/', // シネマサンシャイン三郷
  th266: 'http://www.cinemasunshine.co.jp/theater/heiwajima/', // シネマサンシャイン平和島
  th708: 'https://cinema1900.wixsite.com/home', // シネマノヴェチェント
  th180: 'http://www.art-center.jp/tokyo/', // シネマブルースタジオ
  th319: 'http://www.eurospace.co.jp/', // ユーロスペース
  th727: 'http://www.unitedcinemas.jp/odaiba/', // ユナイテッド・シネマ アクアシティお台場
  th118: 'http://www.unitedcinemas.jp/kamisato/', // ユナイテッド・シネマ ウニクス上里
  th245: 'http://www.unitedcinemas.jp/minamifuruya/', // ユナイテッド・シネマ ウニクス南古谷
  th819: 'https://www.unitedcinemas.jp/chichibu/index.html', // ユナイテッド・シネマ ウニクス秩父
  th110: 'http://www.unitedcinemas.jp/wakaba/', // ユナイテッド・シネマ わかば
  th60: 'http://www.unitedcinemas.jp/kasukabe/', // ユナイテッド・シネマ 春日部
  th304: 'http://www.unitedcinemas.jp/toshimaen/', // ユナイテッド・シネマとしまえん
  th485: 'http://www.unitedcinemas.jp/niza/', // ユナイテッド・シネマ新座
  th499: 'http://www.unitedcinemas.jp/urawa/', // ユナイテッド・シネマ浦和
  th194: 'http://www.laputa-jp.com/', // ラピュタ阿佐ヶ谷
  th364: 'http://www.unitedcinemas.jp/toyosu/', // ローソン・ユナイテッドシネマ 豊洲
  th264: 'http://www.unitedcinemas.jp/iruma/', // ローソン・ユナイテッドシネマ入間
  th322: 'http://www.shimotakaidocinema.com/', // 下高井戸シネマ
  th362: 'https://www.smt-cinema.com/site/marunouchi/', // 丸の内ピカデリー
  th69: 'http://cinemaodeon.jp/', // 吉祥寺オデヲン
  th91: 'http://www.k-scalaza.com/', // 川越スカラ座
  th309: 'https://tjoy.jp/shinjuku_wald9', // 新宿バルト9
  th432: 'https://www.smt-cinema.com/site/shinjuku/', // 新宿ピカデリー
  th566: 'http://www.wasedashochiku.co.jp/', // 早稲田松竹
  th520: 'https://topmuseum.jp/', // 東京都写真美術館ホール
  th317: 'https://www.smt-cinema.com/site/togeki/', // 東劇
  th193: 'https://www.humax-cinema.co.jp/ikebukuro/', // 池袋HUMAXシネマズ
  th239: 'http://fukayacinema.jp/', // 深谷シネマ
  th123: 'https://www.humax-cinema.co.jp/shibuya/', // 渋谷HUMAXシネマ
  th764: 'https://www.cinequinto.com/white/', // 渋谷パルコ8F ホワイト シネクイント
  th368: 'http://www.shogakukan.co.jp/jinbocho-theater/', // 神保町シアター
  th654: 'http://www.kadokawa-cinema.jp/yurakucho/', // 角川シネマ有楽町

  // 一部の回だけ予約リンクがある映画館（リンクの無い回の行き先）
  th794: 'https://cinema-neko.com/', // CINEMA NEKO
  th487: 'http://www.ks-cinema.com/', // K's cinema
  th829: 'https://kinocinema.jp/shinjuku/', // kino cinéma 新宿
  th759: 'https://kinocinema.jp/tachikawa/', // kino cinéma 立川高島屋 S.C.館
  th567: 'https://pole2.co.jp/', // ポレポレ東中野
  th680: 'https://tollywood.jp/', // 下北沢トリウッド
  th125: 'https://www.cinemarosa.net/', // 池袋シネマ・ロサ
  th380: 'http://www.towerhall.jp/2event/event_cinepal.html', // 船堀シネパル
  th856: 'https://cinemalice.theater/', // シネマリス
  th564: 'http://www.cinequinto.com/shibuya/', // SPACE PART 3 by PARCO
  th163: 'http://www.ct-21.jp/', // シネティアラ21
  th124: 'http://www.imageforum.co.jp/theatre/index.html', // シアター・イメージフォーラム
  th257: 'http://cinemacity.co.jp/', // 立川シネマシティ
  th197: 'https://ttcg.jp/cineka_omori/', // キネカ大森
  th56: 'https://ttcg.jp/human_shibuya/', // ヒューマントラストシネマ渋谷
  th378: 'https://ttcg.jp/theatre_shinjuku/', // テアトル新宿
  th113: 'http://ttcg.jp/human_yurakucho/', // ヒューマントラストシネマ有楽町

  // TOHOシネマズ（上映スケジュール・予約ページ）
  th252: 'https://hlo.tohotheater.jp/net/schedule/041/TNPI2000J01.do', // シャンテ
  th702: 'https://hlo.tohotheater.jp/net/schedule/075/TNPI2000J01.do', // ららぽーと富士見
  th735: 'https://hlo.tohotheater.jp/net/schedule/080/TNPI2000J01.do', // 上野
  th107: 'https://hlo.tohotheater.jp/net/schedule/009/TNPI2000J01.do', // 六本木ヒルズ
  th265: 'https://hlo.tohotheater.jp/net/schedule/006/TNPI2000J01.do', // 南大沢
  th858: 'https://hlo.tohotheater.jp/net/schedule/090/TNPI2000J01.do', // 大井町
  th426: 'https://hlo.tohotheater.jp/net/schedule/012/TNPI2000J01.do', // 府中
  th705: 'https://hlo.tohotheater.jp/net/schedule/076/TNPI2000J01.do', // 新宿
  th689: 'https://hlo.tohotheater.jp/net/schedule/073/TNPI2000J01.do', // 日本橋
  th742: 'https://hlo.tohotheater.jp/net/schedule/081/TNPI2000J01.do', // 日比谷
  th774: 'https://hlo.tohotheater.jp/net/schedule/084/TNPI2000J01.do', // 池袋
  th376: 'https://hlo.tohotheater.jp/net/schedule/043/TNPI2000J01.do', // 渋谷
  th783: 'https://hlo.tohotheater.jp/net/schedule/085/TNPI2000J01.do', // 立川立飛
  th173: 'https://hlo.tohotheater.jp/net/schedule/040/TNPI2000J01.do', // 西新井
  th361: 'https://hlo.tohotheater.jp/net/schedule/092/TNPI2000J01.do', // 錦糸町（楽天地・オリナス）
};
