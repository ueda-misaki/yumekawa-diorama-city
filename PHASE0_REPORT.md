# Phase 0 試作報告

静的ページと配信先の切り替えを実装した。公式資料で配信仕様を確認し、代替TilesetのURLを設定した。実データの描画とスクリーンショット取得は実行環境の制約で未確認。Phase 0 の描画合格基準と iPhone の実機確認は未達。

## Tilesetと根拠

| 用途 | エンドポイント・選択方法 |
| --- | --- |
| 横浜データの照会 | [PLATEAU データカタログAPI](https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets)。横浜市（14100）の建築物 LOD2 のうち、西区（14103）と中区（14104）の両方が揃えば各区、揃わなければ市全体の行を探し、カタログが返す `url` を使う。各範囲で新しい整備年度を優先し、同年度はテクスチャなしを優先する。 |
| 公式の代替Tileset | [全国の建築物 LOD2・最新整備年度の複合Tileset](https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/all-bldg-lod2-latest/tileset.json)。横浜データの照会またはルートTilesetの読み込みに失敗した場合に選ぶ。複合Tilesetを読み込んでも、カメラはみなとみらい周辺を向いたままにする。 |

国土交通省の配信サービス公式仕様はカタログの `url` を原典の配信先として説明し、複合Tilesetの仕様には `all-bldg-lod2-latest` が例示されている。自治体コードは国土交通省の行政コード表で照合した。試作環境からAPIの応答を取得できず、横浜の個別配信URLと代替Tilesetの実レスポンスは未確認。URLを組み立てて横浜の配信先を推定する処理は入れていない。 [データカタログAPI仕様](https://docs.plateauview.mlit.go.jp/api/rest/operations/datacatalogplateau-datasets/) · [3D Tiles 配信仕様](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/) · [行政コード表](https://nlftp.mlit.go.jp/ksj/gmlold/codelist/AdministrativeAreaCd_801001.html)

## 実装内容

- `index.html`、`style.css`、`app.js`、`config.js` の静的構成。CesiumJS 1.127 を CDN から読み込み、Ion の既定ベースレイヤー、ジオコーダー、アクセストークンを無効化した。背景は国土地理院の淡色地図（最大ズーム16）と楕円体地形を使う。 [地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)
- 建物の高さは `bldg:measuredHeight`、次いで `measuredHeight` を参照する。20 m 未満をピンク、20–60 m 未満をラベンダー、60–140 m 未満をミント、140 m 以上をクリームにする。有効な正の高さがない場合は灰桜色を使う。 [PLATEAU VIEW 構築マニュアルの属性例](https://www.mlit.go.jp/plateau/file/libraries/doc/plateau_doc_0009_ver04.pdf#page=20)
- コスモクロック21付近を約36秒で一周する。視点の中心からの距離は520 m、俯角19°。再生と一時停止を切り替えられ、端末で動きを減らす設定が有効なら停止状態で開始する。 [観覧車の位置](https://mapcarta.com/W363854124) · [よこはまコスモワールド公式](https://cosmoworld.jp/cosmoclock21/?lang=en)
- 描画フレームを約1秒ごとに集計して fps を表示する。クレジット「出典：国土交通省 PLATEAU を加工して作成」は読み込み中やエラー時も画面下部に表示する。
- 描画の pixelRatio は1、影は既定で無効。建物の `maximumScreenSpaceError` は軽量表示（既定）で32、解除すると12。 [CesiumJS Viewer API](https://cesium.com/downloads/cesiumjs/releases/1.127/Build/Documentation/Viewer.html)

## 検証結果

| 確認 | 結果 |
| --- | --- |
| JavaScript 構文・差分 | `app.js` と `config.js` の Node.js 構文検査、`git diff --check` が通過。 |
| 配信先切り替えとUIのロジック | 一時スクリプトのモック検証が通過。西区・中区の URL 選択、カタログ取得失敗時と区のTileset初期化失敗時の代替選択、SSE 32→12、ツアーの停止、クレジット文字列を確認した。モックは通信やCesiumの描画・スタイル評価を再現していない。 |
| カタログの実取得 | `curl` は環境の通信プロキシに接続できず失敗。Webの取得ツールでもカタログとTilesetの実レスポンスは取得できなかった。 |
| ローカルHTTPサーバー | `python3 -m http.server 8765 --bind 127.0.0.1` はソケット作成時に `Operation not permitted` で停止。 |
| ヘッドレスChromiumとスクリーンショット | ローカルファイルからの撮影も試行した。環境付属のChromiumは起動時にWebGLドメインポリシーを要求し、Playwright付属のChromiumは `setsockopt: Operation not permitted` で停止。スクリーンショットは取得できなかった。カタログ取得、HTTPサーバー、Chromiumの制限解除は承認リクエストの失敗で実行できなかった。 |

起動できる環境ではリポジトリ直下で `python3 -m http.server 8765 --bind 127.0.0.1` を実行し、ブラウザで `http://127.0.0.1:8765/` を開く。GitHub Pagesでも同じ静的ファイル構成を使える。

## 残課題

- ブラウザで確定した横浜の個別Tileset URLを記録し、代替も含めて子タイル取得とCORSを確認する。
- みなとみらいの実データで高さ属性と色の対応、観覧車の収録有無、周回中の建物との位置関係、楕円体地形と建物基部の高さ差を確認する。パステル色の街が描画されたスクリーンショットを取得する。
- 先輩の iPhone 実機で周回中の fps と軽量表示の差を確認する。

## Round 1 修正

- CesiumJS 1.127 の式パーサで構築できるように、建物の高さを `feature['bldg:measuredHeight']` と `feature['measuredHeight']` の参照式に変更した。前者が正の場合は優先し、それ以外は後者を使う。`defines` を削除し、降順のしきい値と色を `config.js` の `buildingBands` から設定した。
- 起動時は横浜市西区・中区の2024年度 LOD2（テクスチャなし）の直URLを並行して読み込む。いずれかのルートTilesetの初期化に失敗した場合に約9.8 MBのカタログを照会し、横浜市の候補が見つからない場合や照会・初期化に失敗した場合は全国LOD2複合Tilesetを使う。
- Node.js と `/tmp` に既存の Cesium 1.127.0 実パッケージで、`app.js` のスタイル定義をそのまま使って `Cesium3DTileStyle` の構築と色評価を確認した。モックfeatureは `getProperty`、`getPropertyInherited`、`getPropertyIds` を実装した。

| 高さ・属性 | 評価結果 |
| --- | --- |
| 10 m（`bldg:measuredHeight` を優先） | ピンク `#f8b8d1` |
| 35 m（文字列の `measuredHeight`） | ラベンダー `#d3b9f5` |
| 100 m（前者が 0 のため `measuredHeight` を使用） | ミント `#aee9d4` |
| 290 m | クリーム `#fff0bb` |
| 属性なし | 灰桜色 `#eadde8` |

直URLが両方成功した場合のカタログ照会の省略、片方が失敗した場合の一部読み込み済みTilesetの破棄とカタログへの切り替え、カタログの照会失敗・候補なし・候補の初期化失敗時の全国版への切り替えをモックで確認した。Node.js の構文検査と `git diff --check` は通過。実ブラウザでの描画と配信先への実通信は今回未確認。
