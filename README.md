# 今すぐ映画にGO（imasugu-eiga-go）

今いる場所から半径◯km以内、今から◯分以内に始まる映画をすぐ探せる iOS アプリ（Expo / React Native）。

## 現状
- Supabase が未設定のときは **仮データ**（`src/lib/mockProvider.ts`）で動きます。起動した場所の周りに架空の映画館を置き、今の時刻を基準に上映を作っています。

## iPhone で動かす
1. iPhone に「Expo Go」アプリを入れる
2. PC で `npm install` → `npx expo start`
3. 表示された QR コードを iPhone のカメラで読む

※ Expo Go の iPhone 版では地図は Apple マップで表示されます。Google マップにするには開発ビルド（`npx eas-cli@latest build --profile development`）と Google Maps の API キーが必要です。

## iPhone の Safari で使う（ブラウザ版）
`https://azomethine.github.io/imasugu-eiga-go/` を iPhone の Safari で開き、検索画面の下の「データ：ログイン」からログインします。共有ボタン →「ホーム画面に追加」でアプリのように開けます。

- main が更新されるたびに、Actions の「pages」が自動で作り直して GitHub Pages に置きます。
- 置かれるのはアプリの画面だけで、上映データは入っていません。データは Supabase にあり、ログインした本人しか読めません。
- 地図はピンの一覧になる簡易版です。

## 構成
- `src/app/index.tsx` … 検索画面（距離・時間を選ぶ）
- `src/app/results.tsx` … 結果画面（リスト／地図の切り替え、近い順／早い順）
- `src/components/ResultsMap.tsx` … 地図（`.web.tsx` はブラウザ確認用の簡易版）
- `src/lib/` … 型、距離計算、仮データ、データ取得元

## 本物のデータを使う（Supabase）
上映データは Supabase に置き、ログインした本人だけが読めるようにしています。
上映データは別の非公開の仕組みが毎日 Supabase に入れています（このリポジトリには取得の仕組みもデータも入っていません）。
1. Supabase で新しいプロジェクトを作り、SQL Editor で `supabase/schema.sql` を全部実行する
2. Authentication → Sign In / Providers で「Allow new users to sign up」をオフにする（自分以外が登録できないように）
3. Authentication → Users →「Add user」で自分のメールとパスワードのユーザーを作る
4. `supabase/schema.sql` の一番下の行（readers に自分を入れる行）を、メールアドレスを書き換えて実行する
5. Project URL と publishable キーを `src/lib/supabaseConfig.ts` に書く（公開しても大丈夫なキー）
6. アプリの検索画面の下の「データ：ログイン」からログインする
