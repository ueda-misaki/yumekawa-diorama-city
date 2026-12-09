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

## Round 2 改善

| 優先度 | GPT独立レビューの指摘 | 対応 |
| --- | --- | --- |
| 1 | 初期構図とツアー、低fps・タブ復帰時の時間管理 | ランドマークタワー、横浜湾、観覧車を含むよう湾側から俯瞰する構図を設定。読み込み中は固定し、建物タイルが可視になってから4秒間保持する。俯瞰からパシフィコ横浜・帆形ホテル方面の低空、ランドマークタワー、観覧車周辺を経て俯瞰に戻る。区間の秒数と視点は `config.js` で調整できる。カメラは `preUpdate` で Cesium Clock の秒差分を使って更新し、タブ復帰・再生時は時間の基準を取り直す。 |
| 2 | コスモクロック21の追加 | 東経139.6369度、北緯35.4553度付近に、ピンクの発光リムとスポーク、24個のゴンドラを配置した。回転はツアーと同じ経過時間を使い、停止中とタブ非表示中は止まる。観覧車は追加した演出モデルで、画面クレジットにも「観覧車は演出モデル」と記載した。 |
| 3 | 視点方位による建物の色変化 | 現地の東・北・上を基準に方向を固定した白色の `DirectionalLight` を使用する。強度の初期値は2.0。 |
| 4 | 遠景の霧とジオラマ枠 | `scene.fog` を有効にし、描画の深度を使って遠景に淡いピンクを重ねる。初期値は2,050–4,500 mで、距離・色・濃さを設定できる。画面の上下にCSSのグラデーションを重ねる。 [CesiumJS Fog API](https://cesium.com/downloads/cesiumjs/releases/1.127/Build/Documentation/Fog.html) |
| 5 | 片区成功時の保持、期限と代替配信、失敗時の後処理 | 各区は初期化でき次第追加し、次の候補に進んでも追加済みのTilesetを保持する。ルートTilesetの受付期限は各URLで12秒とし、期限後に解決したオブジェクトは破棄する。各配信段階で建物の可視化を最大18秒待ち、建物がまだ一度も見えていない場合にカタログ照会、次いで全国配信へ進む。最終失敗時はViewerを破棄し、遅延イベントからのステータス更新を止める。 |
| 6 | 軽量表示と停止時の描画 | 軽量ONではSSE 32・解像度スケール0.8、OFFではSSE 12・解像度スケール1.0。停止中は `requestRenderMode` を有効にし、fps欄に「待機」と表示する。再生、軽量表示切替、リサイズ時に再描画を要求する。 |

Node.js の構文検査（`app.js`、`config.js`、`scene-effects.js`）と `git diff --check` は通過。モックでは、初期視点の保持、低fps時の経過時間、タブ復帰時の基準リセット、観覧車の停止、軽量表示と再描画要求、片区表示時の代替省略、期限後のTileset破棄、カタログ・全国配信への移行、最終失敗時のViewer破棄とステータス保持を確認した。実ブラウザでの初期構図、観覧車と実建物の位置関係、霧と照明の見え方、実配信および端末fpsは未確認。

## Round 3 改善

- 建物の高さ帯の色と凡例を更新した。下表はモックで比較した HSL 明度で、4色とも明度が上がり、彩度が下がった。
- 昼は白色の平行光を強度 3.0、地平線から約74°に設定した。夕は暖色の平行光（`#ffd2ab`、強度 2.7、約34°）に加え、背景を `#f9d7cd`、遠景の霞を `#f8cbbb` に切り替える。初期値は昼。「昼」「夕」の選択状態をボタンに表示し、一時停止中の切り替えでも再描画する。
- `cameraTour` の初期キーフレームの距離を 1,230 m から 875 m に縮め、湾側の水辺とタワーを含むよう注視点・方位・俯角を調整した。16:9・水平画角60°での簡易投影では、観覧車のリムは画面幅の約8.1%で、タワーの上端と基部、および湾側の水辺の確認点が画面内に入った。
- 「ラベル表示」を既定で有効にした。ランドマークタワー、コスモクロック21、パシフィコ横浜、インターコンチネンタルホテル、横浜赤レンガ倉庫、日本丸メモリアルパークの6件を概算の座標と高さに配置した。文字は白で濃いピンクの縁取りと半透明クリーム色の背景を付け、遠方で縮小し、建物に遮られた位置でも表示する。 [ランドマークタワー](https://en.wikipedia.org/wiki/Yokohama_Landmark_Tower) · [コスモクロック21](https://mapcarta.com/W363854124) · [パシフィコ横浜](https://en.wikipedia.org/wiki/Pacifico_Yokohama) · [インターコンチネンタルホテル](https://www.innpedia.com/hotels/intercontinental-yokohama-grand) · [横浜赤レンガ倉庫](https://nippon-atlas.com/en/s/Q5363823/) · [日本丸メモリアルパーク](https://jp.geoview.info/ri_ben_wanmemoriarupaku%2C20036073763w)

| 高さ帯 | Round 2 の色・明度 | Round 3 の色・明度 |
| --- | --- | --- |
| 低層 | `#f8b8d1`・84.7% | `#f6d2e0`・89.4% |
| 中層 | `#d3b9f5`・84.3% | `#ded3f8`・90.0% |
| 高層（ミント） | `#aee9d4`・79.8% | `#c9ecde`・85.7% |
| 高層（クリーム） | `#fff0bb`・86.7% | `#fdf3d5`・91.4% |

Node.js の構文検査（`app.js`、`config.js`、`scene-effects.js`）と `git diff --check` は通過。モックではラベル6件の名称・座標・高さ・表示切替、昼夕の光源方向・強度・色と背景・霞の差分、昼設定への復帰、選択状態、停止中の再描画要求を確認した。Round 2 のツアーと配信先切替のモックも通過した。Round 3 の実ブラウザ描画は未確認。
