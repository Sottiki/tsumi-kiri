# Tsumikiri（工数ガント）

タスクの工数を入れると、PJTの日程とガントを自動で組み直す、個人用の Web アプリ。
タスクの差し込み・削除・工数の変更があっても、完了予定日と「エンド日に間に合うか」がすぐに分かる。

**公開ページ：https://sottiki.github.io/tsumi-kiri/**（初めて開くとサンプルのPJTが表示される）

![メイン画面（画面案①）](docs/images/mockup-main.png)

## できること

- **日程の自動計算**：タスクを工程の順に積み、土日・日本の祝日・休業日を除いた稼働日で、開始日と終了日を出す
- **通常 8h ／ 残業 10h**：1日の稼働時間を切り替えて、両方の完了予定を比べる。もう一方のモードの完了予定は、ガントに点線で引く
- **エンド日との比べ**：総工数・残工数・完了予定を上部のカードに出す。エンド日を超えたタスクと工程は赤、期日を過ぎたタスクには炎のアイコンを付ける
- **一覧と詳細パネルでの編集**：一覧で工数・進捗率を打つとすぐに組み直す。詳細パネルでは、優先度・期日・メモ・工程や親タスクの付け替えも変えられる
- **階層とドラッグ**：タスクは孫の階層まで。ドラッグで並べ替えられる
- **複数のPJT**：タブで切り替える。日程はPJTごとに別々に計算する
- **Excel出力**：表示中のPJTを、通常と残業の2つのシートのガントにした `.xlsx` で出す
- **元に戻す**：Ctrl+Z（Mac は ⌘Z）で戻し、Ctrl+Shift+Z でやり直す

## 使い方

1. [公開ページ](https://sottiki.github.io/tsumi-kiri/)を開く。サンプルのPJTが表示される
2. 上部でPJT名・開始日・エンド日を入れる。タブの「＋」で、新しいPJTも足せる
3. 「＋ タスク追加」でタスクを足し、工数（人日）と進捗率を入れる。日程・カード・ガントがすぐに組み直される
4. 会社の休業日や有給は「休業日・有給」で足す。全PJTで共通
5. 上司に見せるときは「Excel出力」で `.xlsx` を出す

**データの保存**

- 入力したデータは、ブラウザの中（localStorage）に自動で保存する。サーバーには送らないので、公開ページで使っても、ほかの人には見えない
- 別の端末やブラウザへ移すときは、「バックアップ」の書き出し（JSON ファイル）と読み込みを使う

**手元の PC で使う**

ビルドすると、アプリ全体が1つの HTML ファイル（`dist/index.html`）にまとまる。PC に置いて、ブラウザで開けばそのまま使える（`file://` で動く）。

```sh
npm install
npm run build   # dist/index.html ができる
```

## 画面案

画面は、次の画面案に合わせて作っている（デザインキャンバスから書き出した画像）。

| ① メイン画面 | ② Excel出力 | ③ 詳細パネル |
|---|---|---|
| ![メイン画面](docs/images/mockup-main.png) | ![Excel出力](docs/images/mockup-excel.png) | ![詳細パネル](docs/images/mockup-detail-panel.png) |

## 技術構成

- **画面**：TypeScript + React 19。状態は Zustand、ドラッグは @dnd-kit/core、見た目は CSS Modules と CSS 変数
- **ビルド**：Vite。vite-plugin-singlefile で1つの HTML にまとめる
- **Excel出力**：ExcelJS
- **祝日**：@holiday-jp/holiday_jp（データを同梱するので、通信しない）
- **テスト**：Vitest（日程の計算・データの操作）と Playwright Test（ビルドした画面を開いて操作）
- **公開**：GitHub Actions で lint・テスト・ビルドを行い、`main` に入ったら GitHub Pages に公開する
- **安全のため**
  - ページの頭に CSP を書き、外とつなぐ先を Google Fonts だけにしている。万一パッケージに悪いコードが混ざっても、データを外へ送れないようにするため
  - 公開から14日たっていないパッケージの版は入れない（`.npmrc` の `min-release-age`）。Dependabot が毎月、本番用のパッケージを上げる PR を作る

## 開発

Node.js は 26系（`.nvmrc`）。

| コマンド | 内容 |
|---|---|
| `npm install` | 依存パッケージを入れる |
| `npm run dev` | 開発サーバー（http://localhost:5173 ） |
| `npm test` | テスト（Vitest） |
| `npm run test:e2e` | 画面のテスト（Playwright Test）。先にビルドし、`dist/index.html` を開く。初回は `npx playwright install chromium` が必要 |
| `npm run lint` | ESLint と Prettier の確認 |
| `npm run build` | 型の確認と、1つの HTML（`dist/index.html`）へのビルド |

## ドキュメント

| ファイル | 内容 |
|---|---|
| [SPEC.md](SPEC.md) | 何を作るか（仕様と決定事項） |
| [DESIGN.md](DESIGN.md) | どう見せるか（色・文字・寸法・部品のトークンとルール） |
| [docs/architecture.md](docs/architecture.md) | どう作るか（技術構成・モジュール・データの流れ） |
| [docs/test-cases.md](docs/test-cases.md) | 日程計算の入力と、期待する結果 |
| [docs/tasks.md](docs/tasks.md) | 実装の段階と、タスクの一覧 |

## ライセンス

[MIT License](LICENSE)
