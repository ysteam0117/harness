# 3. 機能要件

| ID | 機能 | 優先度 | 概要 |
| --- | --- | --- | --- |
| <a id="f-01"></a>F-01 | 対話形式でのハーネス生成 | MUST | プロジェクトを作るときに質問に答えると、条件に合ったハーネス一式が生成される |
| <a id="f-02"></a>F-02 | 使用AIの選択 | MUST | Claude Code・Codexから複数選択できる。選んだAIごとに設定ファイル（`CLAUDE.md`、`AGENTS.md`等）を生成する |
| <a id="f-03"></a>F-03 | AIの追加 | SHOULD | 共通ルールには手を加えずに、アダプタを追加するだけで対応AIを増やせる |
| <a id="f-04"></a>F-04 | 共通ルールの一元管理 | MUST | AIに依存しないルールは1か所で管理し、各AI向けのファイルはそこから生成・参照する |
| <a id="f-05"></a>F-05 | プロジェクト種別の選択 | MUST | Webアプリ／APIのみ／モバイルアプリ等から選べる |
| <a id="f-06"></a>F-06 | フロントエンド・バックエンドの有無の選択 | MUST | 有無を選べる。種別から確定する場合は質問を省略する |
| <a id="f-07"></a>F-07 | 技術スタックの選択 | MUST | フロントエンド・バックエンド・インフラを**別々の質問**で選ぶ（後から選択肢を追加したときに、自由に組み合わせられるようにするため）。言語・フレームワークに加え、**データアクセス方式**（MyBatis／JPA／Prisma等）と**オブジェクトマッパー**（MapStruct／手書き等）を選べる。選択肢は言語・DBに応じて絞り込む |
| [F-08](#f-08) | 回答の整合性チェック | MUST | 回答どうしの組み合わせを確認する。技術的に成り立たない場合はエラーとして選び直してもらい、成り立つが推奨しない場合は警告を表示して**そのまま続行できる**（技術的に可能であればクライアントの希望を優先するため） |
| <a id="f-09"></a>F-09 | DBの選択 | MUST | 有無と種類を選べる。ありの場合、マイグレーション・シード・削除用スクリプトのルールと、`.env.example`の該当する項目を生成する。DB用のコンテナは、PostgreSQLの場合だけ`docker-compose.yml`に含める（[C-36](common/project-env.md#c-36)） |
| <a id="f-10"></a>F-10 | 認証方式の選択 | MUST | 認証なし・アプリ独自認証・外部IdPによるOIDC認証・両方式の併用から選べる。認証ありの場合、方式に応じたログインUI・認証／認可テスト・セキュリティ確認項目をルールに加える。CLIの対話では聞かず、要件定義で決める（既定は「未定」。`--answers`に書いたときだけその値を使い、マージ済みの認証のひな形を出す。#79） |
| <a id="f-11"></a>F-11 | インフラ・デプロイ先の選択 | MUST | デプロイ先（初回はCloudflare）を選べる。開発環境はDocker（[C-36](common/project-env.md#c-36)）、環境は開発・検証・本番の3つ（[C-40](common/project-env.md#c-40)）で固定とし、環境ごとの設定・IaC（[C-39](common/project-env.md#c-39)）・デプロイの手順と承認のルール（[C-41](common/project-env.md#c-41)）を生成する |
| <a id="f-12"></a>F-12 | CIの選択 | MUST | CIの利用は、[F-16](#f-16)の「品質チェックの実行場所」の質問で決める（GitHub Actionsを含む場合にCIを使う）。CIの種類は初回はGitHub Actionsのみとし、ワークフローファイルとマージ条件を生成する |
| <a id="f-13"></a>F-13 | 公開・非公開の選択 | MUST | 公開の場合、MITライセンスの`LICENSE`を生成し、READMEの作成とコミット前の秘密情報チェックを必須にする。秘密情報のルール（[C-05](common/security.md#c-05)）自体は、公開・非公開にかかわらず適用する |
| <a id="f-14"></a>F-14 | 開発人数の選択 | MUST | 1人／複数人を選べる。どちらもレビューは実装したAIとは別のAIで行う（[C-33](common/workflow.md#c-33)）。複数人の場合はコンフリクト防止の手順（[F-15](#f-15)）を加える |
| [F-15](#f-15) | コンフリクト防止の手順 | MUST | 複数人の場合、作業開始前・push前・マージ前にリモートの最新状態と比べて衝突を検査する。衝突があれば自動プッシュを止めてユーザーに報告する |
| [F-16](#f-16) | 技術スタックに応じた品質チェック | MUST | 選択された技術スタックに応じて品質チェックを自動で選び、実行場所（ローカル／GitHub Actions／両方）に応じた設定を生成する |
| [F-17](#f-17) | Superpowers利用案内 | MUST | Claude Code・Codex向けの生成設定にSuperpowersの作業フローを反映し、READMEに環境別の導入・利用確認手順を含める |
| [F-18](#f-18) | 知見の蓄積と配布 | MUST | SQLの書き分けやインデックス設計などの判断基準（ヒューリスティクス）をハーネスのリポジトリに蓄積し、選んだ技術スタックに関係するものを生成するプロジェクトへ配布する |
| [F-19](#f-19) | バージョンの調査と選定理由の記録 | MUST | 選んだ技術について、最新の安定版などを調べたうえで採用するバージョンを決め、なぜそのバージョンにしたかを記録する |
| [F-20](#f-20) | ファイル保存の選択 | MUST | 利用者がアップロードするファイルを扱うかと、ファイルの種類を選べる。扱う場合は、非公開の保存先（初回はCloudflare R2）とアップロード処理のひな形を生成する。CLIの対話では聞かず、要件定義で決める（既定は「未定」。`--answers`に書いたときだけ生成する。#79） |
| [F-21](#f-21) | AI向け設定ファイルの構成 | MUST | 共通ルールの核を`AGENTS.md`に、分野別の詳細をSkillに分けて生成し、役割ごとのエージェントの定義から必要なSkillだけを読み込ませる |
| [F-22](#f-22) | 共通仕様とテンプレートの対応の確認 | MUST | 共通仕様の各項目が、生成するテンプレート（`AGENTS.md`・Skill・エージェントの定義）のどこかに反映されているかを自動で確認する |
| [F-23](#f-23) | ハーネスの改善の提案の仕組みの生成 | MUST | 改善の提案（[C-78](common/workflow.md#c-78)）を記録するIssueテンプレート・ラベル・設定を生成し、ハーネス側で提案を集める手段を用意する |
| [F-24](#f-24) | 技術プロファイル | MUST | ライブラリごとのルールを「技術プロファイル」として持ち、利用者が選んだライブラリのルールだけを生成するプロジェクトに入れる。共通の部分は1か所に書いて引用する |
| [F-25](#f-25) | AIの権限の設定と秘密情報の確認の生成 | MUST | 危険なコマンドに確認を求め・禁止するAIの設定、足りない秘密情報の項目を名前だけで確かめるスクリプト、秘密情報の入力の手順書を生成する |
| [F-26](#f-26) | 共通仕様の判定に必要な質問 | MUST | 個人情報・管理者の機能・重要な操作・共同編集・組織の単位・変更の即時の配信・可用性を質問し、回答からASVSのレベルや有効にするルールを判定する。生成時に聞き（未定も可）、要件定義で確認する |
| [F-27](#f-27) | 生成済みのプロジェクトへのハーネスの更新 | MUST | 同じ回答で新しいひな形からハーネスが管理するファイルを作り直し、プロジェクトで書き換えた部分は消さずに差分を示して選ばせる。更新はIssue・PRで行う |
| [F-28](#f-28) | CLI本体 | MUST | `create`・`update`・`status`・`adopt`のコマンド、使うライブラリ、対応するOS、途中でやめた場合の扱い、配布の方法を定める |
| [F-29](#f-29) | 既存のプロジェクトへのハーネスの導入 | MUST | `harness adopt`で、既存の構成・要件・コードを調べて読み、合う技術プロファイルとハーネスを足す。既存のファイルは上書きせず印で囲んで統合し、既存の違反は基準線で扱い段階的に減らす |
| [F-30](#f-30) | Orca連携と統括AIによる進行（任意） | SHOULD | 利用者がOrca連携を選んだときだけ、統括の指示と進行の記録のひな形を生成し、統括AIが担当を起動して進める手順と、利用量の上限に達したときの待機・再開を定める。選ばなければ今と同じ生成物で、Orcaがなくてもすべてのコマンドが使える |

<a id="f-08"></a>

## F-08：回答の整合性チェック

#### チェック結果の段階

| 段階 | 意味 | CLIの動き |
| --- | --- | --- |
| エラー | 技術的に成り立たない | 理由を示し、選び直してもらう |
| 警告 | 成り立つが、推奨しない | 理由とリスクを示す。そのまま続行できる |
| 情報 | 問題はないが、知っておくべきこと | 表示だけする |

- 警告を承知で続行した場合は、その内容を生成するプロジェクトのADRに自動で記録する（[C-35](common/workflow.md#c-35)）
- ルールはCLIのプログラムに直接書かず、一覧のデータファイルとして管理し、技術スタックや種別を追加したときにルールを足すだけで済むようにする（[C-38](common/design-principles.md#c-38)）

#### 初回のルール

| # | 条件 | 段階 | 理由 |
| --- | --- | --- | --- |
| 1 | 認証が「なし」以外（アプリ独自認証・OIDC・併用）で、DBが「なし」 | エラー | 利用者とセッションを保存する場所がない（セッションをDBに保存し、ログアウトでサーバー側も無効にするため。C-16） |
| 2 | ファイルのアップロードを使い、DBが「なし」 | エラー | ファイルの持ち主を記録できず、権限の確認と削除時の後始末（[C-63](common/security.md#c-63)）ができない |
| 3 | ファイルのアップロードを使い、認証が「なし」 | 警告 | 誰でもアップロードでき、いたずらや容量の浪費につながる。公開のファイルとして扱う場合（[C-63](common/security.md#c-63)の公開の手順）に限って成り立つ |
| 4 | 開発人数が「複数人」で、品質チェックの実行場所が「ローカルのみ」 | 警告 | マージの前に、他の人の変更も含めた品質チェックが自動で行われない |
| 5 | リポジトリが「公開」で、品質チェックの実行場所が「ローカルのみ」 | 警告 | 外部からのPRを自動でチェックできない |
| 6 | DBが「PostgreSQL」 | 情報 | 外部のDBサービスの契約が必要になり、D1より構成と費用が増える |
| 7 | バージョンで「最新の安定版」を選び、検証済みより新しい | 警告 | ハーネスでの動作を確認していない（[F-19](#f-19)） |
| 8 | このPCに必要なツールがない、またはバージョンが足りない | 警告 | 生成はできるが、そのままでは起動・テストできない。導入手順を表示する（[F-19](#f-19)） |
| 9 | アプリ名が命名規則（英小文字・数字・ハイフン。先頭と末尾はハイフンにできない）に合わない | エラー | コンテナ名等に使えない。先頭・末尾のハイフンは、コマンドの引数と取り違えられ、Dockerのコンテナ名にも使えない（[C-36](common/project-env.md#c-36)） |
| 10 | 生成先のフォルダが既に存在し、中身がある | エラー | 既存のファイルを上書きしてしまう |
| 11 | バックエンドが「Spring Boot」で、デプロイ先が「Cloudflare」（`spring-boot-on-workers`） | エラー | Spring Boot（Java）はCloudflare Workersで動かせない |
| 12 | バックエンドが「Hono」で、デプロイ先が「コンテナ」（`hono-needs-workers`） | エラー | ハーネスのHonoの構成はWorkersを前提にしており、コンテナ向けの構成（Dockerfile・デプロイの設定）を持たない |
| 13 | バックエンドが「Spring Boot」で、DBが「Cloudflare D1」（`spring-boot-with-d1`） | エラー | D1はWorkersの中からだけ使えるDBで、Spring Bootからは接続できない |
| 14 | バックエンドが「Spring Boot」で、認証が「アプリ独自認証」「OIDC」「併用」のいずれか（`spring-boot-with-auth`） | エラー | 認証の仕組み（セッション・OIDC）がまだHonoの構成にだけあり、Spring Bootの認証は未提供（認証が「なし」「未定」なら当たらない） |

#### 後から追加するルールの例

- モバイルアプリなのに、フロントエンドにWeb専用の技術を選んだ（警告）

（バックエンドにSpring Bootを選び、デプロイ先にCloudflare Workersを選んだ場合は、ルール11として追加済み（Issue #40））

## 生成するファイルの構成（仮決め）

アプリ側の構成は、これまでの共通仕様から仮決めする。AI向けの部分の配置はF-21に従う。

```text
<アプリ名>/
├─ AGENTS.md                    共通ルールの核（全AI共通の本体、[F-21](#f-21)）
├─ CLAUDE.md                    `@AGENTS.md`で本体を読み込み、Claude固有の内容だけを書く
├─ .claude/
│  ├─ skills/                   プロジェクトのルールのSkill（分野別、[F-21](#f-21)）
│  └─ agents/                   [C-66](common/workflow.md#c-66)の役割ごとのエージェントの定義
├─ （Codex用のSkill・エージェントの定義：置き場所は未決定事項を参照）
├─ .harness/
│  └─ config.yaml               CLIへの回答、使ったハーネスのバージョン、役割ごとの段の既定の記録、ハーネスが管理するファイルの指紋（F-27）
├─ README.md
├─ LICENSE                      公開リポジトリの場合のみ。MITライセンス
├─ docs/
│  ├─ requirements.md           要件定義書のひな形
│  ├─ tech-stack.md             技術とバージョン・選定理由（[C-62](common/quality-test.md#c-62)・[F-19](#f-19)）
│  ├─ testing/                  テストの種類ごとの環境構築の手順書（[C-69](common/quality-test.md#c-69)）、ペネトレーションテストの手順書のひな形（[C-82](common/quality-test.md#c-82)）
│  └─ adr/                      設計判断の記録（[C-35](common/workflow.md#c-35)）。警告を承知で続行した内容も記録（[F-08](#f-08)）
├─ prototype/                   プロトタイプ（HTML・CSS・JavaScript、C-76）。本番のコードに流用しない
├─ frontend/                    React（[C-06](common/frontend.md#c-06)のディレクトリ構成、仮のアイコン [C-55](common/frontend.md#c-55)）
├─ backend/                     Hono（[C-03](common/backend.md#c-03)の層構成、ロガー [C-30](common/backend.md#c-30) 等）
│  └─ db/
│     ├─ migrations/            マイグレーション（[C-37](common/backend.md#c-37)）
│     └─ seeds/                 テスト用のシード（[C-37](common/backend.md#c-37)）
├─ e2e/                         Playwright（[C-24](common/quality-test.md#c-24)）
├─ infra/                       Terraform（[C-39](common/project-env.md#c-39)）
├─ docker-compose.yml           開発環境（[C-36](common/project-env.md#c-36)）
├─ .env.example                 環境変数の見本（[C-05](common/security.md#c-05)）
├─ .node-version                実行環境のバージョン（[C-62](common/quality-test.md#c-62)）
├─ .gitignore
├─ .github/
│  ├─ pull_request_template.md  PRのテンプレート（「知見」の欄を含む、[F-18](#f-18)）
│  ├─ ISSUE_TEMPLATE/           親Issue・子Issueのテンプレート（[C-07](common/workflow.md#c-07)）
│  └─ workflows/                品質チェック（[F-16](#f-16)）
└─ package.json                 品質チェックとテストを1つのコマンドで実行（[C-61](common/quality-test.md#c-61)）
```

| ファイル・フォルダ | 生成する条件 |
| --- | --- |
| `LICENSE`（MIT） | リポジトリが「公開」の場合 |
| `backend/db/`、`docker-compose.yml`のDBのコンテナ | DBあり。DB用のコンテナはPostgreSQLの場合だけ |
| 認証の処理とテストのひな形 | 認証あり（方式に応じて変わる）。`--answers`で明示したときだけ。既定の「未定」では出さない（#79） |
| アップロード処理とテストのひな形、R2のIaC | ファイルのアップロードを使う（[F-20](#f-20)）。`--answers`で明示したときだけ。既定の「未定」では出さない（#79） |
| `.github/workflows/` | 品質チェックの実行場所がGitHub Actionsを含む |
| `.github/`（全体） | リポジトリの置き場所が「GitHub」 |
| `docs/issues/`・`.githooks/`・取り込みのコマンド | リポジトリの置き場所が「使わない（手元のGitだけ）」（[C-83](common/workflow.md#c-83)） |
| Orca向けの統括の指示・進行の記録のひな形（`docs/orca/`。案、確定は#62） | Orca連携が「使う」（[F-30](#f-30)）。「使わない」の生成物は、この行がない場合と同一 |
| それ以外 | 常に生成する。ブランチ保護の設定手順（[C-42](common/workflow.md#c-42)）はREADMEに記載し、仮のアイコンの差し替え用Issue（[C-55](common/frontend.md#c-55)）は常に作成する |

<a id="f-15"></a>

## F-15：コンフリクト防止の手順

`git status`は手元の状態しか分からないため、リモートの最新状態を取得して比較する。

| タイミング | やること | 使うコマンド（例） |
| --- | --- | --- |
| 作業開始前 | リモートの最新状態を取得し、最新の`main`からブランチを作る | `git fetch`、`git switch -c` |
| 作業開始前 | 他の人が同じファイルを触っているオープン中のPRがないか確認する | `gh pr list`、`gh pr diff` |
| push前 | 最新の`main`を取り込み、コンフリクトがないか確認する | `git fetch` → `git merge-tree` |
| マージ前 | PRがコンフリクトなしでマージ可能か確認する | `gh pr view --json mergeable` |

<a id="f-16"></a>

## F-16：技術スタックに応じた品質チェック

- 品質チェックは、フロントエンド共通プロファイルとバックエンド別プロファイルに分け、選択した技術スタックに応じて組み合わせる。
- 品質チェックの実行場所を「ローカルのみ」「GitHub Actions」「ローカルとGitHub Actionsの両方」から選べるようにする。GitHub Actionsを利用できない案件では、ローカルのみを選べる。
- GitHub Actionsを実行場所に選んだ場合は、CIを利用する設定とし、CIの種類はGitHub Actionsに整合させる。ローカルのみを選んだ場合は、品質チェックのためのGitHub Actionsワークフローを生成しない。
- 選んだ実行場所に応じて、ローカル実行用スクリプト、GitHub Actionsワークフロー、または両方を生成する。ローカル実行用スクリプトは、GitHub Actionsを選んだ場合に必ず生成するとは限らない。
- 全体確認は、選んだ実行場所で行う。「両方」を選んだ場合は、手元とGitHub Actionsの両方で行う。手元の対象検証、commit・push前の秘密情報確認、CIに含まれない必須確認は[C-61](common/quality-test.md#c-61)に従う。
- 現時点の候補構成は次のとおりとする。記載したツールは候補であり、確定した採用決定ではない。

| プロファイル | チェック領域 | ツール候補 |
| --- | --- | --- |
| React／TypeScript共通 | Lint・React規約 | ESLint、TypeScript／React用プラグイン |
| React／TypeScript共通 | 型チェック | TypeScript compiler（`tsc`） |
| Hono（TypeScript） | Lint・型チェック・バグ検出等 | フロントエンドと共通のTypeScript系ツール |
| Spring Boot（Java） | Lint・命名・書式・import | Checkstyle |
| Spring Boot（Java） | 型チェック | Java compiler |
| Spring Boot（Java） | バグ・null・並行処理 | SpotBugs |
| Spring Boot（Java） | 複雑度・設計上の問題 | PMD |
| Python | Lint・書式・import・複雑度 | Ruff |
| Python | 型チェック | Pyright |
| 各プロファイル | セキュリティ静的解析 | ツール候補と適用方法は未決定 |

- 静的解析、テスト、ビルドはそれぞれ別のチェック領域として定義する。
- テストには単体テスト・結合テスト・E2Eテストを含める。技術スタックに応じてテストフレームワークと実行方法を定義する。
- テストの設計と信頼性の確保（テストオラクル、要求との照合、ミューテーションテスト、再現性の確認等）はC-25に従う。
- GitHub Actionsを利用する場合、選択した品質チェックをワークフローに反映し、必要なチェックをマージ条件に含める。
- 各ツールの詳細設定（ルールセット、厳しさ、閾値、除外対象、警告とエラーの扱い等）、ツールのバージョン、実行順序、合格条件は、プロファイルごとの設計時に決定する。CLIの質問で個々の設定を利用者に選ばせるか、標準設定を自動生成するかも未決定とする。

<a id="f-17"></a>

## F-17：Superpowers利用案内

- 選択されたAI環境向けの設定ファイルに、[C-11](common/workflow.md#c-11)のSuperpowers利用フローと適用する場面を反映する。
- READMEにはClaude Code・Codexそれぞれの導入手順、導入後の利用確認方法、プラグインを利用できない場合の対応を記載する。
- プラグインはユーザーのAI環境に導入するものとして案内し、プロジェクト生成時に自動インストールしない。

<a id="f-18"></a>

## F-18：知見の蓄積と配布

経験から来る判断基準（ヒューリスティクス）を、全プロジェクトで参照できるようにする。

### 貯める

- 知見は、このハーネスのリポジトリの`knowledge/`に、分野別のフォルダ・テーマごとのファイルで置く（例：`knowledge/db/sql-complexity.md`）

```text
knowledge/
├─ frontend/   例：コンポーネントを分割する目安、useMemoを使う目安
├─ backend/    例：Repository／DAOのどちらにするかの目安
├─ db/         例：SQLの書き分け、インデックス設計
└─ general/    分野をまたぐもの。例：共通化するか、しないかの目安
```

- 知見の使い方のルールはC-56に従う
- 知見はハーネスと一緒にバージョン管理し（[C-08](common/workflow.md#c-08)）、追加・変更はPRで行う
- 1件ごとに、次の項目をそろえて書く。書き方の見本は`knowledge/README.md`に置く

| 項目 | 内容 |
| --- | --- |
| 状態 | 仮説／検証中／確立／廃止（下記） |
| 種類 | 性能／設計 |
| 基準 | 判断のルール |
| 理由 | その基準にした理由 |
| 例外 | 当てはまらない場面 |
| 確かめ方 | 何を、どの道具で測って確かめるか |
| 根拠 | 実測値や、きっかけになった事例（ADRへのリンク等） |
| 対象 | 実測・適用した条件の範囲（DB・ライブラリとバージョン、データ量、実行環境等） |
| 適用の記録 | 適用した日付・プロジェクト・結果を1行ずつ追記する |

- 知見は絶対のルールではない。当てはまらない場面では、[C-10](common/backend.md#c-10)と同じく実測に基づいて判断し、その結果を根拠として知見に反映する

### 知見の種類と確かめ方

| 種類 | 対象の例 | 確かめ方 |
| --- | --- | --- |
| 性能 | SQLの書き方、useMemoの使い方、リストの仮想化、ページング | 知見に従った場合・従わない場合を、同じ条件で実測して比べる（実行計画、再描画の回数と時間、表示速度、応答時間、バンドルサイズ等） |
| 設計 | コンポーネントの分割、共通化の判断、Repository／DAOの構成 | 1回の測定では確かめられないため、代わりの指標（同じ種類の変更で触ったファイル数、不具合の数、複雑度、重複、依存の違反、レビューの指摘の回数等）を、複数のプロジェクト・長い期間で集めて傾向を見る |

- 設計の知見は、証明ではなく「複数の実績で反する結果が出ていない」という確からしさで扱う
- 自動で測れる指標（バンドルサイズ、複雑度、重複、依存の違反、SQLの発行数、実行計画等）は、CIで毎回測って結果をファイルとして保存し、根拠として参照できるようにする
- 具体的な計測の道具は、技術スタック別に定める

### 実測を根拠として使うときのルール

実測で言えるのは「その条件の下では効率が良い」までであり、ほかの条件でも成り立つとは限らない。実測を根拠にするときは、次を守る。

- **MUST**：実測の結果には、測った条件（データ量、端末・ブラウザ、ライブラリのバージョン、実行環境等）を一緒に記録する
- **MUST**：何を良くしたいのか（速さ・メモリ・通信量・費用等）を、測る前に決める
- **MUST**：「意味のある差」の基準（例：何ms以上の差なら効果ありとするか）を、測る前に決める
- **MUST**：比べる対象どうしは、同じ条件・同じ実行の中で複数回測り、中央値とばらつき（95パーセンタイル等）を記録する。1回だけの結果で判断しない
- **SHOULD**：準備運転（ウォームアップ）の後に測る。起動直後・キャッシュなしの状態の速さを知りたい場合は、分けて測る
- **SHOULD**：実験用の環境の結果に加えて、可能なら本番の実測値（利用者の実際の表示速度等）でも確かめる
- **MUST**：知見の「対象」は、実測した条件の範囲で書く。範囲を広げるには、別の条件での実測を追加する

### 知見の状態

| 状態 | 意味 | 次の状態へ進む条件 |
| --- | --- | --- |
| 仮説 | 考えとしてはあるが、まだ検証していない | 1つのプロジェクトで適用し、結果を記録した |
| 検証中 | 1件以上の実績がある | 2つ以上のプロジェクトで結果が一致した、または実測データで裏付けられた |
| 確立 | 繰り返し確かめられ、反する結果が出ていない | — |
| 廃止 | 当てはまらない例が多く、使わなくなった | — |

- 状態を変えるときは、根拠（適用の記録・実測データ）を示す
- 廃止した知見は消さずに残し、廃止の理由を書く

### 配る

- CLIは、選んだ技術スタックに関係する知見だけを、生成するプロジェクトにSkill等の形で出力する
- AIが常に読むルールには含めず、「SQLを書くとき」「インデックスを追加するとき」など、必要な場面でだけ読み込ませる
- 生成済みプロジェクトへの反映方法は、ハーネスの更新方法（Issue #7）で決める

### 育てる

#### 記録するきっかけ

実装の流れの中で、次の場面を知見の記録のきっかけにする。

| きっかけ | 例 | 関係するルール |
| --- | --- | --- |
| 知見に当てはまらない判断をした | 3テーブルのJOINだが、Repositoryに書いた | [C-56](common/design-principles.md#c-56) |
| 実測の結果が出た | N+1の検証、実行計画、SQLの発行数、表示速度 | [C-10](common/backend.md#c-10) |
| レビューで指摘を受けた | 別のAIから同じ種類の指摘が繰り返される | [C-33](common/workflow.md#c-33) |
| 不具合の原因を突き止めた | E2Eテストの失敗を調べて分かった原因 | [C-24](common/quality-test.md#c-24) |
| 手戻りが起きた | 設計を途中でやり直した | — |

#### 記録の方法

- **MUST**：生成するプロジェクトのPRテンプレートに「知見」の欄を設け、PRごとに必ず記入する。AIがPRを作るときも必ず記入する。該当しない項目は「なし」と書く
  - 参照した知見
  - 当てはまらなかった知見と、その理由・根拠
  - 新しい気づき（知見の候補）
- 大きな判断や実測の詳細は、そのプロジェクトのADR（[C-35](common/workflow.md#c-35)）に記録し、PRからリンクする
- 個人の下書き（`tech-notes`等）に残した知見も、固まったものは同じ流れでハーネスへ移す

#### 見直し

- 次の2つのタイミングで、知見を見直す
  - ハーネスの新しいバージョンを出すとき
  - 月に1回
- 見直しでは、AIが各プロジェクトのPRの「知見」の欄・ADR・CIに保存した計測結果を集め、次の案を出す
  - 知見の状態を進める・廃止する
  - 新しい知見を登録する
  - 既存の知見の「対象」「例外」を更新する
- 知見の登録・状態の変更は、AIが勝手に行わず、人の承認を得てからハーネスへPRで反映する

<a id="f-19"></a>

## F-19：バージョンの調査と選定理由の記録

#### 目的

最新の安定版などを調べたうえで採用するバージョンを決め、**なぜそのバージョンにしたかを明確にする**。決めたバージョンはC-62に従って固定する。

#### 流れ

1. 質問では技術（React・Hono等）だけを選び、バージョンは聞かない
2. CLIが、選んだ技術のバージョンを調べる
   - ライブラリ・ツール：最新の安定版（開発版・試験版は選ばない）
   - Node.js等の実行環境：長期サポート版（LTS）
   - Javaのプロジェクトの場合：依存（ライブラリ）はMaven Centralの登録情報を、Javaの版はAdoptiumの登録情報（公開されているLTSの一覧）を調べる。Javaの版は、プロファイルが宣言する使える範囲の中の、LTSの最新を選ぶ
   - あわせて、ハーネスのリリースごとに動作を確認した**検証済みのバージョン**を示す
3. このPCで必要なツール（Node.js・Docker・wrangler等）が使えるか、バージョンが足りているかを確認する。足りない場合は導入手順を表示する（CLIが勝手にインストールしない）
4. 検証済みのバージョンと最新の安定版を並べて表示し、どちらを採用するか選ばせる。最新の安定版が検証済みより新しい場合は、「動作を確認していない」という注意書きを出す（[F-08](#f-08)と同じく、止めずに警告だけ出す）
5. 決まったバージョンの一覧を表示し、承認されてから生成する

#### 記録

- 生成するプロジェクトの`docs/tech-stack.md`に、技術ごとに次を記録する
  - 採用したバージョン
  - 選定理由（例：「2026-09-29時点の最新の安定版」「ハーネス検証済み」「LTS」）
  - 調べた日と、そのとき確認した最新の安定版・検証済みのバージョン
- 以後のバージョンの更新は、[C-62](common/quality-test.md#c-62)の手順で行い、同じ文書を更新する

#### 導入時の範囲の見直し（Issue #6）

- プロファイルの`version_ranges`は、原因のパッケージを`range_causes`に持つ。生成（`create`）の確認の前と、導入（`adopt`）のときに、CLIは原因のパッケージの最新の安定版の`peerDependencies`を読み、範囲の外に原因が対応している新しい安定版があれば知らせる（読むだけ。登録情報を取得できなければ飛ばして続ける）
- 知らせるときは、ハーネスの改善の提案（[C-78](common/workflow.md#c-78)）の下書きを画面に表示する。ファイルへの出力・自動の起票はしない。試していない候補は「未試行」と明記する
- 範囲の外の版を**試す**のは、`create` だけで、利用者が選んだときだけ（質問に「はい」と答える、または`--try-wider-ranges`）。`adopt` では試さない
  - 生成したプロジェクトとは別の一時フォルダに、候補ごとに別のプロジェクトを作り、対象と原因のパッケージだけを候補の版に置き換えて、`npm install` と `npm run check` を実行する。生成したプロジェクトは変えない
  - 試しの失敗・中断・後始末の失敗では、`create` の終了コードを変えない
  - 通った結果も失敗した結果も、改善の提案の下書きに載せる（通った：範囲を広げる案、失敗：範囲は今のまま、失敗した手順と原因の候補を確かめる）

<a id="f-20"></a>

## F-20：ファイル保存の選択

- 「ファイルのアップロードを使うか」と「扱うファイルの種類（画像／動画／その他の文書、複数選択）」は、CLIの対話では聞かず、要件定義で決める（#79）。既定は「未定」で、`--answers`に書いたときだけ、次を生成する。決まったら`.harness/config.yaml`の`answers`と要件定義書を更新し、実装は[C-63](common/security.md#c-63)に沿って行う
- 使う場合、CLIは次を生成する
  - 非公開の保存先（初回はCloudflare R2）を作るIaCのコード（[C-39](common/project-env.md#c-39)）
  - ローカルの開発環境の設定。wranglerがR2をローカルに再現するため、D1と同じく本番と互換性のある環境で開発する（[C-36](common/project-env.md#c-36)）
  - `.env.example`の該当する項目
  - [C-63](common/security.md#c-63)に沿ったアップロード処理のひな形と、必須のテストのひな形
- 扱うファイルの種類に応じて、サイズの上限・許可する形式の初期値を設定する。動画を選んだ場合は、直接送る方式（[C-63](common/security.md#c-63)）のひな形も生成する
- 動画の変換（Cloudflare Stream等）は、初回のハーネスの対象外とする

<a id="f-21"></a>

## F-21：AI向け設定ファイルの構成

#### ファイルの役割

| ファイル | 役割 |
| --- | --- |
| `AGENTS.md` | 共通ルールの核。全AI共通の本体（[F-04](#f-04)）。冒頭に日本語での表示のルール（[C-67](common/workflow.md#c-67)）を書く |
| `CLAUDE.md` | `@AGENTS.md`で本体を読み込み、Claude固有の内容（エージェントの呼び出し方等）だけを書く |
| Skill | 分野別の詳細ルール。必要な作業のときだけ読み込む。Claude Codeは`.claude/skills/<名前>/SKILL.md`、Codexは`.agents/skills/<名前>/SKILL.md`（中身は同じ） |
| エージェントの定義（`.claude/agents/`等） | [C-66](common/workflow.md#c-66)の役割ごとの定義。読み込む Skill と役割の権限を記し、モデルや推論レベルは起動時に選ぶ |
| `.harness/config.yaml` | CLIへの回答、使ったハーネスのバージョン（[C-08](common/workflow.md#c-08)）、役割ごとの段の既定の記録（[C-66](common/workflow.md#c-66)）、Orca連携の選択（[F-30](#f-30)）。ハーネスの更新（[F-27](#f-27)）にも使う |

- Skillの書き方（`SKILL.md`）はClaude CodeとCodexでほぼ共通のため、中身は1つを元にして、置き場所だけをAIごとに出し分ける（アダプタ、[F-03](#f-03)）
- 共有の範囲はC-68に従う
- Orca連携（[F-30](#f-30)）のためにSkillを足すときは、この節のSkillの表と`scripts/check-spec-coverage.ts`の`SKILL_FOLDERS`も合わせて更新する（#62）。#59の時点では、Skillを足すかは決めない
- 上の「Issue #7」は旧リポジトリの番号で、ハーネスの更新の機能（[F-27](#f-27)）を指していた。Orca連携の親Issue（新しいリポジトリの#7）とは別である

#### ひな形とAIごとの出力（アダプタ）

ハーネスのひな形は、AIに依存しない1つのもとから作り、CLIが選んだAIに応じて出し分ける（[F-03](#f-03)・[F-04](#f-04)）。

| ひな形（ハーネスのリポジトリ） | Claude Codeへの出力 | Codexへの出力 |
| --- | --- | --- |
| `templates/AGENTS.md` | `AGENTS.md`（`CLAUDE.md`から読み込む） | `AGENTS.md` |
| `templates/CLAUDE.md` | `CLAUDE.md` | 出力しない |
| `templates/skills/<名前>/SKILL.md` | `.claude/skills/<名前>/SKILL.md` | `.agents/skills/<名前>/SKILL.md` |
| `templates/ai-settings/` | `.claude/settings.json` | `.codex/rules/default.rules` |
| `templates/agents/<名前>.md` | `.claude/agents/<名前>.md`（冒頭の`claude:`の設定と本文） | `.codex/agents/<名前>.toml`（冒頭の`codex:`の設定と、本文を`developer_instructions`に入れる） |

- エージェントのひな形の冒頭には、Claude Code 用（`tools`）と Codex 用（`name`・`sandbox_mode`）の設定を両方書き、本文は共通にする。同梱の定義は `model`・`model_reasoning_effort` を固定しない。明示値を持つ従来の形式の描画には引き続き対応する
- Codexのエージェントの`sandbox_mode`は、編集しない役割（`planner`・`plan_reviewer`・`code_reviewer`）を`read-only`にする。実効の読み取り専用は、親から引き継いだ承認・サンドボックスも確認する。確かめられない場合は承認された読み取り専用の別セッションを使うか待つ。テストを実行する`quality_checker`は、キャッシュ等が作られるため`workspace-write`にし、指示で編集を禁じる
- Codexのエージェント名は、公式の例に合わせて英小文字とアンダースコア（`plan_reviewer`等）にする
- Codexはエージェントを自動では起動しないため、Skill「実装の進め方」に、名前を指定して起動する方法を書く
- 置き場所・形式は2026年9月時点の公式ドキュメント（Codex：Build skills／Subagents）で確認した。変更された場合は見直す

### 核とSkillの分け方

「知らないまま作業すると、どの作業でも違反しうるか」を基準に分ける。核は短く保つ。

**核（`AGENTS.md`に常に書く）**

- 日本語での表示（[C-67](common/workflow.md#c-67)）
- 作業の流れ：Issue → ブランチ → PR、Issueの分け方、`main`の保護、ブランチ名・コミット・PR（[C-01](common/workflow.md#c-01)・[C-07](common/workflow.md#c-07)・[C-21](common/workflow.md#c-21)〜[C-23](common/workflow.md#c-23)・[C-42](common/workflow.md#c-42)）。GitHubを使わない場合の代わり（[C-83](common/workflow.md#c-83)）
- 実装の進め方の要点と、立ち止まる条件（[C-66](common/workflow.md#c-66)）
- 秘密情報・テストデータの禁止事項（[C-05](common/security.md#c-05)）、テストで本物の外部APIを呼ばないこと（[C-70](common/quality-test.md#c-70)）
- AIの作業ルール（[C-53](common/design-principles.md#c-53)）、完了の定義（[C-34](common/workflow.md#c-34)）と、完了の定義に含める設計書（[C-81](common/workflow.md#c-81)）、プロジェクト固有のルールの置き場所（[C-80](common/workflow.md#c-80)）
- 知見の使い方（[C-56](common/design-principles.md#c-56)）と、各Skill・文書の場所の案内
- 破壊的な操作（[C-75](common/design-principles.md#c-75)）、ハーネスの改善の提案（[C-78](common/workflow.md#c-78)）、要件定義とIssueへの分割（[C-76](common/workflow.md#c-76)）、エラーのもみ消しの禁止（[C-71](common/error-response.md#c-71)）、テスト後の後始末（[C-69](common/quality-test.md#c-69)）
- 構成（[C-02](common/project-env.md#c-02)）、ライブラリの追加とバージョンの固定（[C-32](common/quality-test.md#c-32)・[C-62](common/quality-test.md#c-62)）、メンテナンス性（[C-38](common/design-principles.md#c-38)）
- `CLAUDE.md`：日本語での表示（[C-67](common/workflow.md#c-67)）、Superpowers（[C-11](common/workflow.md#c-11)）、共有の範囲（[C-68](common/workflow.md#c-68)）、役割ごとのエージェントと工程での段の選び方（[C-66](common/workflow.md#c-66)）、別のAIによるレビュー（[C-33](common/workflow.md#c-33)）

**Skill（その作業のときだけ読み込む）**

| Skill | 含める共通仕様 | 主に読む役割 |
| --- | --- | --- |
| 実装の進め方 | [C-76](common/workflow.md#c-76)・[C-66](common/workflow.md#c-66)・[C-33](common/workflow.md#c-33)・[C-34](common/workflow.md#c-34)・[C-35](common/workflow.md#c-35)・[C-07](common/workflow.md#c-07)・[C-80](common/workflow.md#c-80)・[C-81](common/workflow.md#c-81) | 統括（要件定義・Issueへの分割・Issueの実装を始めるとき）、認証・アップロードの決定の記録や照合に関わる担当 |
| バックエンド | [C-03](common/backend.md#c-03)・[C-04](common/backend.md#c-04)・[C-10](common/backend.md#c-10)・[C-30](common/backend.md#c-30)・[C-31](common/backend.md#c-31)・[C-37](common/backend.md#c-37)・[C-64](common/backend.md#c-64)・[C-65](common/backend.md#c-65)・[C-74](common/backend.md#c-74)・[C-57](common/design-principles.md#c-57) | 計画・実装・コードレビュー |
| フロントエンド | [C-06](common/frontend.md#c-06)・[C-43](common/frontend.md#c-43)〜[C-52](common/frontend.md#c-52)・[C-54](common/frontend.md#c-54)・[C-55](common/frontend.md#c-55)・[C-77](common/frontend.md#c-77)・[C-57](common/design-principles.md#c-57) | 計画・実装・コードレビュー |
| テスト | [C-24](common/quality-test.md#c-24)〜[C-26](common/quality-test.md#c-26)・[C-69](common/quality-test.md#c-69)・[C-70](common/quality-test.md#c-70)・[C-60](common/quality-test.md#c-60)・[C-61](common/quality-test.md#c-61)・[C-79](common/quality-test.md#c-79)・[C-82](common/quality-test.md#c-82)・[C-52](common/frontend.md#c-52) | テスト・品質チェック（ほかの役割もテストを計画・作成・レビュー・検証するとき） |
| セキュリティ | [C-09](common/security.md#c-09)・[C-12](common/security.md#c-12)〜[C-20](common/security.md#c-20)・[C-27](common/security.md#c-27)〜[C-29](common/security.md#c-29)・[C-58](common/security.md#c-58)・[C-59](common/security.md#c-59)・[C-63](common/security.md#c-63)・[C-72](common/security.md#c-72) | 計画・コードレビュー（影響大のとき） |
| エラー応答・API | [C-15](common/error-response.md#c-15)・[C-71](common/error-response.md#c-71)・[C-73](common/error-response.md#c-73)・[C-31](common/backend.md#c-31) | 実装・コードレビュー |
| 環境・デプロイ | [C-36](common/project-env.md#c-36)・[C-39](common/project-env.md#c-39)〜[C-41](common/project-env.md#c-41)・[C-08](common/workflow.md#c-08) | 統括（デプロイの承認を依頼するとき） |
| レビュー | [C-33](common/workflow.md#c-33)・[C-66](common/workflow.md#c-66)・[C-80](common/workflow.md#c-80)と、レビューの実行方法（別のAIの実行時の注意等） | 計画レビュー・コードレビュー |
| 知見 | [F-18](#f-18)・[C-56](common/design-principles.md#c-56)と、該当する`knowledge/`の知見 | 全役割（判断に迷ったとき） |
| 既存のプロジェクトへの導入 | [C-05](common/security.md#c-05)・[C-76](common/workflow.md#c-76) | 統括（導入の前。[F-29](#f-29)。ハーネスを使う人だけが読み、導入先には配らない） |

- 各役割のエージェントの定義に、読み込むSkillを書き、役割ごとに必要なルールだけを読み込ませる

<a id="f-22"></a>

## F-22：共通仕様とテンプレートの対応の確認

Skillなどのテンプレートは共通仕様の要点を写したものなので、共通仕様だけを変えてテンプレートを直し忘れると、生成されるプロジェクトに古いルールが配られてしまう。これを防ぐ。

- ハーネスのリポジトリのPRテンプレートに、「共通仕様を変えた場合は、対応するテンプレートも直したか」の確認欄を設ける。どの番号がどのSkillに対応するかは、[F-21](#f-21)の表で確かめる
- CLIの開発時に、次を自動で確かめるチェックを作り、CIで実行する
  - 共通仕様の各番号（C-xx）が、[F-21](#f-21)の表でいずれかの核・Skillに割り当てられていること
  - 各テンプレートの冒頭に、もとになった共通仕様の番号の一覧があり、[F-21](#f-21)の表と一致していること
- 共通仕様の番号を追加したのに、どのテンプレートにも割り当てていない場合は、チェックを失敗にする

<a id="f-23"></a>

## F-23：ハーネスの改善の提案の仕組みの生成

- CLIは、生成するプロジェクトに次を用意する
  - Issueテンプレート（`.github/ISSUE_TEMPLATE/harness-feedback.md`）
  - `harness-feedback`のラベル（作成の手順をREADMEに記載する）
  - `.harness/config.yaml`の記録する場所の設定：`feedback_target`（`project`が既定、`harness`も選べる）と、`harness`の場合の`harness_repo`（ハーネスのリポジトリ）
- 記録する場所の設定は質問せず、既定の`project`で生成する。`harness`に変えたい人は、設定ファイルを書き換える
- ハーネスのリポジトリには、各プロジェクトから`harness-feedback`のラベルが付いたIssueを集めて一覧にする手順（`gh`コマンド等）を用意し、月1回の見直しで使う

<a id="f-24"></a>

## F-24：技術プロファイル

使うライブラリはハーネスで1つに決めず、利用者が選ぶ。選んだライブラリに合わせたルールを、技術プロファイルとして読み込む。Javaなど、言語が変わっても同じ仕組みで対応する。

### 流れ

| # | 段階 | 誰が | 内容 |
| --- | --- | --- | --- |
| 1 | 選択肢の表示 | CLI | 選んだ言語・DBで使えるライブラリだけを表示する |
| 2 | 選択 | 利用者 | 使うライブラリを決める |
| 3 | バージョンの確認 | CLI | その時点の最新の安定版と、検証済みのバージョンを調べて示す（[F-19](#f-19)） |
| 4 | 選定の確定 | 利用者 | バージョンを確定する。生成したプロジェクトで固定する（[C-62](common/quality-test.md#c-62)） |
| 5 | ルールの読み込み | CLI | 選んだライブラリのプロファイルのルールを、Skillとして生成するプロジェクトに入れる |

### 構成

```text
templates/profiles/
└─ <分類>/                     例：data-access、logger、http-client、test-framework、backend-framework、build（Gradle）
   ├─ _shared/                 分類の中で共通の部分
   └─ <ライブラリ>/
      ├─ profile.yaml          対応する言語・DB、バージョンを調べるパッケージ名（packages）、
      │                         回答に合うときだけ足すパッケージ（packages_when。例：PostgreSQLのときだけpg）、
      │                         開発でだけ使うパッケージ（dev_packages。packages・packages_when の一部。生成する package.json の devDependencies に入れ、残りは dependencies に入れる）、
      │                         検証済みのバージョン（verified_versions）、
      │                         組み合わせの条件のうち版の範囲で表せるもの（version_ranges。例：Vitestは4系）と文章の説明（compatibility_notes）、
      │                         npmで入れない道具（external_tools。例：k6。バージョンの調査の対象にしない）、
      │                         検証済みのバージョンのないパッケージ（unverified。最新の安定版を使い、未検証の警告を出す）、
      │                         引用する共通の部分（includes）、必要なほかのプロファイル（requires）、
      │                         package.json に加える設定（package_json）、出力するファイルの対応（files）、
      │                         回答に合うときだけ出すファイル（files_when。例：DBの種類で変わるスキーマ・vitest.config.ts）、
      │                         回答に合うときだけ足す package.json の項目（package_json_when。例：DBのscripts、バックエンドごとのscripts）、
      │                         wrangler.jsonc に加える設定（wrangler）と、回答に合うときだけ足す設定（wrangler_when。例：D1・Hyperdrive・R2）、
      │                         Gradle の設定（gradle。ecosystem が maven のとき。プラグイン・版をBOMが決める依存・依存の種類ごとの座標。Issue #39・#40）
      ├─ SKILL.md              そのライブラリ固有のルール
      └─ files/                生成するプロジェクトへ出力する、動作を確かめたコード・設定のひな形
```

- `profile.yaml`の`includes`に、引用する共通の部分を書く。CLIは、共通の部分とライブラリ固有の部分をつないで、1つのSkill（例：`data-access-drizzle`）として出力する
- 共通のSkill（`backend`等）には、ライブラリに依存するところに「詳しい書き方は、選んだライブラリのSkillを読む」という案内だけを書く
- 同じルールを複数のプロファイルに書かない。共通にできる部分は`_shared/`に書いて引用する
- `profile.yaml`に対応する言語・DBを書き、合わない組み合わせは選択肢に出さない。回答の組み合わせで合わないものは、整合性チェック（[F-08](#f-08)）でエラーにする
- プロファイルも、共通仕様とテンプレートの対応の確認（[F-22](#f-22)）の対象にする

### 重要なルールの良い例・悪い例

- 技術プロファイルの`SKILL.md`には、重要なルール（セキュリティ・エラー処理・データアクセス・入力検証・状態の管理）ごとに、**良い例と悪い例のコード**を載せる。AIが書き方に迷わず、例を真似して書けるようにし、書き方のブレを減らすため
- 例は、**テストで動作を確かめたものに限る**。悪い例も、問題が起きること（例：SQLインジェクションで全件が返る、クエリの数が件数に比例して増える）を、テストで示す。テストで示せない悪い例は載せない
- 例は、プロファイルの`files/`のテストのファイルに書く。範囲を`// #region example:<名前>`〜`// #endregion`で囲み、`SKILL.md`には、生成するときに差し込む。**コードを`SKILL.md`に書き写さない**（直したときに食い違うため）
  - 書き方：`{{example:<生成するプロジェクトでの出力先のパス>#<名前>}}`（例：`{{example:backend/src/rules-examples/sql-injection.db.test.ts#parameterized}}`）。範囲の行を除いて、`ts`のコードブロックにする
  - 差し込みは、プロファイルの`files`・`files_when`の選択が終わった出力の一覧から行う。DBの種類で変わる例（D1の`db.batch`・PostgreSQLの`db.transaction`）は、同じ出力先に、DBごとの中身を`files_when`で出し、`SKILL.md`は1つの書き方のまま、選んだDBの例が入る
  - 出力にないパス・範囲がない・範囲が2つある場合は、生成を止める（出さない通りの例は差し込めない）。差し込んだコードの中の`{{ }}`は、展開しない
- 例のファイルは、生成するプロジェクトの`backend/src/rules-examples/`・`frontend/src/rules-examples/`に置く。ハーネスが管理するファイル（[F-27](#f-27)）で、消さない。例のテストは、毎回の品質チェック（`npm run check`）で動き、例が壊れないようにする
  - PostgreSQLの例は、実際のDBで確かめる。`pg`はWorkersのテストの中で読み込めないため、Node.jsの別の設定（`vitest.db.config.ts`）で動かす。`npm test`の後（`posttest`）に`npm run test:db`が自動で動き、検証用のDBにつなぐ。例のテストは、その接続だけの一時的な表だけを使い、マイグレーション・シード・既存のデータには触れない
- 共通のSkill（`backend`・`error-api`・`security`・`testing`）には例を置かず、「書き方の例は、選んだライブラリのSkillを読む」という案内だけを書く
- 初回に載せる例：Drizzle（SQLインジェクション・N+1・トランザクション・楽観的ロック・生SQLの検証）、Hono（Controller と Service の役割・入力の検証・エラーの投げ方）。フロントエンド：状態とフォーム（サーバーのデータをコピーしない・更新後の取り直し・4つの状態・入力エラーの表示と多重送信の防止）、Axios（`apiClient`だけを使う・失敗をもみ消さない）、ロガー（`console.log`で秘密の値を出さない）（#85）。テストの道具には、Testing Library でリンクを待つ例（`frontend/src/rules-examples/async-query.test.tsx`）を載せる（#101）

### バージョンの選び方

- ハーネスの要件定義書にはバージョンの番号を書かない。バージョンは、プロジェクトを生成するときに決めて固定する
- ハーネスのリリースごとに、ひな形で動作を確かめたバージョンを、`profile.yaml`の「検証済みのバージョン」として記録する
- 最新の**安定版**を選ぶ。RC・ベータなどの試験版は選ばない
- 最新の安定版が、検証済みのバージョンと大きな版（MAJOR）で違う場合は、「ひな形で動作を確認していない」という警告を出す（[F-08](#f-08)と同じく、止めずに知らせる）

### 初回に用意するプロファイル

| 分類 | プロファイル | 含める道具・部品 | 状態 |
| --- | --- | --- | --- |
| バックエンドのフレームワーク | Hono | `app.onError`・`app.notFound`（[C-73](common/error-response.md#c-73)）、`secureHeaders`（[C-58](common/security.md#c-58)）、`cors`（[C-29](common/security.md#c-29)）、`csrf`（[C-28](common/security.md#c-28)）、`@hono/zod-validator`（[C-27](common/security.md#c-27)）、`app.routes`（GETの検証、[C-28](common/security.md#c-28)） | 作成済み（Issue #19） |
| データアクセス | Drizzle ORM | D1は`db.batch()`でトランザクション（`db.transaction()`は使えない）、PostgreSQLのドライバは`pg` | 作成済み（試作で確認済み：Issue #18） |
| ロガー | 自作の共通ロガー | JSONを標準出力に出す小さな共通の部品。伏せ字・OpenTelemetryの項目名・監査ログ（[C-30](common/backend.md#c-30)）をひな形で用意する | 作成済み（Issue #19） |
| フロントエンドの組み立て・画面の切り替え | Vite＋React Router | Cloudflare公式のViteの部品（`@cloudflare/vite-plugin`）で、画面（React）とAPI（Hono）を同じWorkersから同じドメインで配信する（[C-29](common/security.md#c-29)） | 作成済み（Issue #19） |
| API通信（フロントエンド） | Axios | インスタンスとインターセプター（[C-46](common/frontend.md#c-46)） | 作成済み（Issue #19） |
| フロントエンドの状態・フォーム | 標準：TanStack Query、React Hook Form＋Zod／必要になったとき：Zustand | Zustandは最初から入れず、複数の画面で共有する状態が必要になったときに、承認を得て追加する（[C-32](common/quality-test.md#c-32)・[C-45](common/frontend.md#c-45)） | 作成済み（Issue #19） |
| テストの道具 | Vitest、@cloudflare/vitest-pool-workers、Testing Library、Playwright、MSW、fast-check、k6、OWASP ZAP、Schemathesis | 単体・結合（フロントエンド・バックエンド共通）、Workersの実行環境でのテスト、コンポーネントのテスト、E2E、外部APIのモック、異常な入力のテスト、負荷・限界のテスト（[C-79](common/quality-test.md#c-79)）、攻撃を試すテスト・APIの異常な入力のテスト（[C-82](common/quality-test.md#c-82)） | 作成済み（Issue #19・#42） |
| 品質チェックの道具 | ESLint＋typescript-eslint＋eslint-plugin-react-hooks、Prettier、TypeScript（`tsc`）、Stryker、dependency-cruiser、jscpd、`npm audit`、Semgrep、gitleaks、OSV-Scanner、Dependabot | Lint、整形、型チェック、ミューテーションテスト、層をまたぐ依存の違反、重複、脆弱性、コードを見るセキュリティのテスト・秘密情報の混入の確認（[C-82](common/quality-test.md#c-82)） | 作成済み（Issue #19・#42） |

- ライブラリを入れるのは、メンテナンス性が上がる場合に限る。使わなくてもよい場面で入れると、仕組みが複雑になるだけになるため、標準で入れるものと、必要になったときに追加するものを分ける（[C-38](common/design-principles.md#c-38)・[C-53](common/design-principles.md#c-53)）
- 大きな版が新しくなったばかりの道具（TypeScript・Vitest等）は、ほかの道具が対応していない場合がある。ひな形を作るときに組み合わせて動くことを確かめ、検証済みのバージョンとして記録する

#### Honoのプロファイル：セキュリティの設定値（初期値）

| 項目 | 値 | 理由 |
| --- | --- | --- |
| CSP | `default-src 'self'`、`script-src 'self'`、`style-src 'self'`、`img-src 'self' data:`、`connect-src 'self'`、`frame-ancestors 'none'`、`object-src 'none'`、`base-uri 'self'`、`form-action 'self'` | 画面とAPIを同じドメインから配信するため、原則として自分のドメインだけを許可する。外部のサービスを使う場合は、プロジェクトごとに追加してADRに記録する |
| CORS | 許可しない | 同じドメインの構成（[C-29](common/security.md#c-29)） |
| CSRFのOriginの確認 | 自分のドメインだけを許可する。許可するドメインは、環境ごとに環境変数で持つ | [C-28](common/security.md#c-28) |

#### 品質チェックの道具のプロファイル：合格の基準（初期値）

| 項目 | 基準 | 補足 |
| --- | --- | --- |
| Lint・型チェック・整形 | エラーが0件 | 警告は記録するが、合否には使わない |
| テストのカバレッジ | 合否には使わず、記録だけする | 割合を目標にすると、中身のないテストで数字を上げやすいため。テストの質は[C-25](common/quality-test.md#c-25)・[C-26](common/quality-test.md#c-26)とミューテーションテストで確かめる |
| ミューテーションテストのスコア | 影響の大きい処理（認証・認可・個人情報・重要な業務ルール）で80%以上 | [C-25](common/quality-test.md#c-25) |
| 関数の複雑さ（ESLintの`complexity`） | 1つの関数で15以下 | 超えたら分割を検討する |
| 重複（jscpd） | 重複の割合が5%以下 | 超えたら共通化を検討する。偶然似ているだけのものは共通化しない（[C-38](common/design-principles.md#c-38)） |
| 層をまたぐ依存（dependency-cruiser） | 違反が0件 | [C-03](common/backend.md#c-03)・[C-06](common/frontend.md#c-06) |
| 依存ライブラリの脆弱性 | 本番の依存（`npm audit --omit=dev`・OSV-Scanner）で、高・重大が0件 | [C-32](common/quality-test.md#c-32)・[C-82](common/quality-test.md#c-82) |
| コードを見るセキュリティのテスト（Semgrep） | 重大度が高い指摘が0件 | [C-82](common/quality-test.md#c-82) |
| 秘密情報の混入（gitleaks） | 検出が0件 | [C-05](common/security.md#c-05)・[C-82](common/quality-test.md#c-82) |
| 初回に読み込むJavaScriptの量 | 圧縮後200KB以下（目安） | [C-60](common/quality-test.md#c-60)の知見（仮説） |

- セキュリティの設定値と合格の基準は、いずれも最初の目安とする。実際のプロジェクトで使った結果をもとに、ハーネスの改善の提案（[C-78](common/workflow.md#c-78)）や知見の見直し（[F-18](#f-18)）で見直す
- プロジェクトの事情で変える場合は、`docs/project-rules.md` に書く。[C-80](common/workflow.md#c-80) に従い、C-80 が保護する項目は緩和の対象外とする。ほかの緩和は理由を ADR に記録し、利用者の承認を得る

#### 試作で見つかった、道具の組み合わせの条件（2026-09-30、Issue #18）

最新の安定版どうしでも、組み合わせると動かない場合があった。ひな形の「検証済みのバージョン」には、次の条件を反映する。

| 条件 | 対応 |
| --- | --- |
| `@cloudflare/vitest-pool-workers`はVitest 4系にだけ対応（Vitestの最新は5系） | Vitestは4系の最新の安定版にする |
| `typescript-eslint`はTypeScript 6.1未満にだけ対応（TypeScriptの最新は7系） | TypeScriptは6.0系の最新の安定版にする |
| `@cloudflare/vitest-pool-workers`に同梱の実行エンジンは、新しい`compatibility_date`に対応していない場合がある | `compatibility_date`は、テストの道具が対応する日付以下にする |
| npm 11では、esbuild・workerdのインストール時の処理が既定で実行されない | 生成する`package.json`に、許可の設定（`allowScripts`）を入れる |
| `npm audit`で、開発用の道具（drizzle-kit・wranglerの内部）の脆弱性が報告される。本番で動く部分には無い | 品質チェックの合否は本番の依存（`npm audit --omit=dev`）で判定し、開発用の依存の結果は記録して、更新の判断に使う |
| Workersの環境変数の型 | `wrangler types`で生成し、生成したファイルはLint・整形の対象から外す |

- 範囲の原因は、`profile.yaml`の`range_causes`に書く（`version_ranges`の名前ごとに、`peer`：原因のパッケージの`peerDependencies`／`self`：パッケージ自身の下限）
- このように、[F-19](#f-19)の「最新の安定版」をそのまま選ぶと動かない組み合わせがある。CLIは、最新の安定版を示すときに、`profile.yaml`の組み合わせの条件と照らし合わせ、条件に合う中で最新のものを示す

#### プロファイルのひな形の確認（Issue #19）

- 各プロファイルの`files/`のコード（ロガー・エラーの処理・セキュリティ・入力チェック・API通信・E2Eのコンソールの監視）と設定（ESLint・dependency-cruiser）は、試作のフォルダで型チェック・テスト・Lint・整形を通して確かめた
- 試作で見つかり、ひな形に反映した問題：Honoの`csrf`はJSONの要求を確かめない（→`originCheck`）、`@hono/zod-validator`がZodの詳しいエラーを返す（→`validate`）、`@hookform/resolvers`とZod 4系のぶつかり（→`overrides`）、ローカルのD1の保存先のずれ、`app.onError`でのログの不足、ポートの確認での`TIME_WAIT`の誤判定、Reactのルール（react-hooks）がE2Eの`use`を誤判定する（→フロントエンドだけに適用）

#### Honoのプロファイル：Cloudflareでのバッチ処理の使い分け

[C-65](common/backend.md#c-65)のバッチ処理を、次の3つの仕組みの組み合わせで実現する。

| 役割 | 使うもの | 例 |
| --- | --- | --- |
| 起動の合図 | Cron Triggers | 毎晩2時（日本時間）に集計を始める |
| 大量の件数を小分けにして処理する | Queues | 1万件の通知を、100件ずつのメッセージに分けて処理する |
| 複数の手順を、途中から再開できるように進める | Workflows | 集計 → ファイルの作成 → 保存 → 完了の通知 |

- 短い処理（数秒で終わる）は、Cron Triggersの中で直接実行してよい。件数が多い処理はQueuesへ、複数の手順を再開できるようにしたい処理はWorkflowsへ任せる
- 迷ったら、Cron Triggersは「起動の合図だけ」にし、実際の処理はQueuesかWorkflowsに任せる（Cron TriggersはCPU時間の上限が短いため）

| [C-65](common/backend.md#c-65)のルール | 実現方法 |
| --- | --- |
| べき等にする | Queuesのメッセージは、同じものが2回以上届く可能性がある前提で作り、処理済みかをDBで確かめてから処理する |
| 小分けにして、途中から再開できる | Queuesのメッセージ1件を1つの小分けにする。Workflowsは手順ごとに状態が保存され、失敗した手順から再開できる |
| 同時に2つ動かさない | Workflowsは実行ごとに一意の名前（例：`daily-summary-2026-09-30`）で起動する。Cronで直接実行する場合は、DBの実行履歴で「実行中」を確かめてから始める |
| 実行の記録を残す | DBに実行履歴のテーブル（開始・終了・件数・結果）を持ち、ログにも出す |
| 再試行と失敗の一覧 | Queuesの再試行の上限と、上限を超えたメッセージの行き先（デッドレターキュー）を設定する。Workflowsは手順ごとに再試行を設定する |
| 時刻はUTCで書く | Cron Triggersの設定はUTCで書き、日本時間を文書に併記する |
| 本番での手動の再実行 | Workflowsの起動、または保護した管理用の入口から起動し、承認を得て行う |

- 上限の参考（2026年9月時点、有料プラン、[Cloudflare Workers: Limits](https://developers.cloudflare.com/workers/platform/limits/)）：Cron TriggersのCPU時間は30秒（1時間未満の間隔）／15分（1時間以上の間隔）、実行時間は15分。Queuesの処理は1回15分。Workflowsは時間の上限なし
- Queuesの重複の配送、Workflowsの同じ名前での重複の起動の防止、デッドレターキューの設定方法は、バッチ処理のひな形を作るときに公式のドキュメントで確かめる

#### Spring Boot（Java）のプロファイル

バックエンドのフレームワークは選択式とし、Spring Bootも選べるようにする。Honoのプロファイルで仕組みが正しく動くことを確かめた後に、同じ形で作る。

| 分類 | Spring Bootの場合の候補 | 状態 |
| --- | --- | --- |
| バックエンドのフレームワーク | Spring Boot（`backend-framework/spring-boot`）。Controller・Service、ヘルスチェックのAPI（`GET /api/health`） | 作成済み（Issue #40） |
| ビルド | Gradle（`build/gradle`。Mavenは対象外） | 作成済み（Issue #39・#40） |
| ロガー | SLF4J＋Logback（`logger/slf4j-logback`） | 作成済み（Issue #40） |
| テスト | JUnit＋Testcontainers（`test-framework/junit-testcontainers`）。`@WebMvcTest`・`@SpringBootTest`・Testcontainersで起動するPostgreSQL | 作成済み（Issue #40） |
| データアクセス | MyBatis／JPA | 未作成（Issue #42） |
| EntityとDTOの変換 | MapStruct／手書き | 未作成（Issue #42） |
| 品質チェック | Checkstyle・SpotBugs・PMD | 未作成（Issue #41） |
| デプロイ先 | Cloudflare Workersでは動かないため、コンテナを動かせる場所（AWSのECS等）のインフラのプロファイルを用意する | 未作成（Issue #43）。インフラの選択肢「コンテナ」は用意し、デプロイの設定は後で足す |

- ビルドツールはGradleだけにする。Mavenは、ハーネスが依存の版を調べて固定する仕組み（Gradleの`libs.versions.toml`）と二重になり、確かめる範囲が増えるため対象外とする（依存の取得先としてのMaven Centralは使う）
- Gradleのプラグイン（Spring Boot本体、`io.spring.dependency-management`）は、プラグインのマーカーの座標で版を調べ、`libs.versions.toml`の`[plugins]`に入れる。依存（starter・Testcontainersなど）の版は、Spring BootのBOMが決めるため、調べず、`[libraries]`に`module`だけを書く（[F-19](#f-19)）
- 検証済みの版（2026年10月13日）：Spring Boot 4.1.1、`io.spring.dependency-management` 1.1.7（Testcontainersは、BOMが2.0.5に決める）。Mavenの登録情報の安定版の最新で、4.2.0-M2は試験版のため対象外。4.2が正式版になったら見直す。Javaは、17以上27未満（根拠：Spring Boot 4.1のSystem Requirements）の公開LTSの中で最新のもの（検証済みは25）
- Spring Bootの構成では、HonoのためのファイルやCloudflareの設定（`wrangler.jsonc`・`infra/`・OpenAPI・Docker（Compose）の開発環境）を出さない。画面は`@cloudflare/vite-plugin`を使わず、Viteの開発サーバーが`/api`をSpring Boot（`:8080`）へ中継する。画面側の品質チェック・テスト（ESLint・`tsc`・Vitest）はHonoと同じで、バックエンドのTypeScriptの検査は含まれない。E2E（Playwright）はIssue #43以降
- Spring Bootのビルドとテストは、`backend/`の`./gradlew check`で実行する（Testcontainersを使うためDockerが要る）。ハーネスの`--verify`でのGradleの実行はIssue #41

- 追加の候補：Kysely（複雑なSQLを型付きで書きやすい。Drizzleと併用せず、プロジェクトごとにどちらか一方を選ぶ別のプロファイルとして追加する。Drizzleで複雑なSQLを書くのがつらいという知見がたまったら追加を判断する）、MyBatis・JPA（Java）

<a id="f-25"></a>

## F-25：AIの権限の設定と秘密情報の確認の生成

CLIは、生成するプロジェクトに次を出力する。

| ひな形 | 出力先 | 内容 |
| --- | --- | --- |
| `templates/ai-settings/claude-settings.json` | `.claude/settings.json` | 危険なコマンドの`ask`・`deny`と、秘密情報のファイルの読み込みの`deny`（[C-75](common/design-principles.md#c-75)・[C-05](common/security.md#c-05)） |
| `templates/ai-settings/codex-default.rules` | `.codex/rules/default.rules` | 同じ内容を、Codexのルールの書き方（`prefix_rule`）で書いたもの |
| `templates/scripts/env-check.mjs` | `scripts/env-check.mjs`（`npm run env:check`で実行） | `.env.example`と実際のファイルの項目の名前を比べ、足りない項目の名前だけを表示する。値は表示しない |
| `templates/docs/secrets.md` | `docs/secrets.md` | 秘密情報の入力の手順（開発・検証・本番・CI・Terraform） |

- 使うAIに応じて、Claude Code用・Codex用の設定を出力する
- `.claude/settings.json`・`.codex/rules/`はプロジェクトのルールとしてコミットする（[C-68](common/workflow.md#c-68)）
- Codexのルールは、生成した後に`codex execpolicy check`で、代表的なコマンドが意図どおりに判定されることを確かめる
- 設定の書き方は、2026年9月時点の公式ドキュメント（Claude Code：Configure permissions／Codex：Rules）で確認した。変更された場合は見直す

<a id="f-26"></a>

## F-26：共通仕様の判定に必要な質問

共通仕様には、プロジェクトの性質によって適用の仕方が変わるルールがある（[C-09](common/security.md#c-09)・[C-14](common/security.md#c-14)・[C-19](common/security.md#c-19)・[C-20](common/security.md#c-20)・[C-30](common/backend.md#c-30)・[C-77](common/frontend.md#c-77)・[C-79](common/quality-test.md#c-79)・[C-82](common/quality-test.md#c-82)）。その判定に必要な情報を、次の2か所で確かめる。

| いつ | 誰が | 内容 |
| --- | --- | --- |
| プロジェクトを生成するとき | CLI | 質問A〜Gは聞かない。アプリの仕様に関わる質問で、生成するファイルを変えないため、CLIの質問は開発環境に絞る。すべて「未定」として記録する（重要な操作の種類（`critical_ops_kinds`）は、重要な操作が「ある」ときだけ使う補足の項目のため、未定の間は記録しない）。ただし、回答のファイル（`--answers`）に書かれていれば、その値を使う（既存のプロジェクトへの導入、[F-29](#f-29)） |
| 要件定義のとき | 統括 | Skill「実装の進め方」の確認項目の一覧に沿って、例を示しながら利用者に質問し、「未定」の項目を決め、決まっている項目も要件と食い違っていないかを確かめる。変わった場合は`.harness/config.yaml`と要件定義書を更新し、`harness update`で、有効にするルール・Skillに反映する（[C-76](common/workflow.md#c-76)・[F-27](#f-27)） |

### 質問

要件定義のときに、統括が利用者に聞く。認証が「なし」の場合は、B・Dを聞かずに「ない」とする。決まるまでは「未定」として、安全側（扱う・ある・する）で扱う。認証が「未定」のときは「なし」に決めないため、B・Dも未定のままで、安全側になる（#79）。

認証方式・外部IdP・アップロードの有無・ファイルの種類（質問13〜14-2）も、同じく要件定義のときに統括が確かめる（要件定義書の「要件定義で決める機能の項目」、Skill「実装の進め方」の「機能に付随する項目の確認」）。決まったら`.harness/config.yaml`の`answers`と要件定義書を更新し、F-26の判定も見直す。実装は、ひな形を生成し直さず、アプリの中で、共通仕様（[C-12〜C-20](common/security.md#c-12)・[C-63](common/security.md#c-63)）に沿って行う（#79）。

| # | 質問 | 選択肢 |
| --- | --- | --- |
| A | 個人情報を扱いますか？ | 扱わない／扱う（氏名・メールアドレス等）／特に配慮が必要な情報も扱う（健康・金融・信条等）／未定 |
| B | 管理者の機能はありますか？ | ない／ある／未定 |
| C | お金・公開範囲・削除など、取り消しにくい重要な操作はありますか？ | ない／ある（複数選択：決済・公開範囲を広げる（資料・記事・ファイル等を、ほかの部署・社外・誰でも見られるようにする）・データの削除・権限の変更）／未定 |
| D | 複数の人が同じデータを編集しますか？ | しない／する／未定 |
| E | 会社・チームなどの組織の単位で、データを分けますか？ | 分けない／分ける／未定 |
| F | ほかの利用者の変更を、すぐ画面に届ける必要がありますか？ | 不要（画面に戻ったときに取り直す）／必要／未定 |
| G | 止まってはいけないアプリですか？ | 止まってもしばらくは困らない／止まると困る（稼働率の目標がある）／未定 |

### 回答で変わること

| 質問 | 回答 | 有効にするルール・生成するもの |
| --- | --- | --- |
| A | 扱う | ASVSのレベルの判定（下表）、ログの保存期間を要件で決める（[C-30](common/backend.md#c-30)）、不審な試行の通知（[C-19](common/security.md#c-19)）、個人情報の取扱いの方針（[C-09](common/security.md#c-09)）、ペネトレーションテストを必須にする（[C-82](common/quality-test.md#c-82)） |
| B | ある | 管理者のMFAの要否の判断をADRに記録する（[C-20](common/security.md#c-20)）、権限の管理の仕組みと委任の範囲の定義（[C-14](common/security.md#c-14)）、管理者の操作の監査ログ（[C-30](common/backend.md#c-30)）、ペネトレーションテストを必須にする（[C-82](common/quality-test.md#c-82)） |
| C | ある | 重要な操作の前の再認証（[C-20](common/security.md#c-20)）。該当する機能は、実装の進め方の「影響大」として扱う（[C-66](common/workflow.md#c-66)）。ペネトレーションテストを必須にする（[C-82](common/quality-test.md#c-82)） |
| D | する | 所有者・共同編集者の権限の定義（[C-14](common/security.md#c-14)）、更新の衝突の検知（楽観的ロック、[C-64](common/backend.md#c-64)）を必須にする |
| E | 分ける | 組織をまたいでデータが見えないことを、認可のテストで確かめる（[C-14](common/security.md#c-14)）。ペネトレーションテストを必須にする（[C-82](common/quality-test.md#c-82)） |
| F | 必要 | 変更を届ける方式（WebSocket等）と、費用・構成への影響をADRで決める（[C-77](common/frontend.md#c-77)） |
| G | 止まると困る | 冗長な構成とカオステストの検討（[C-79](common/quality-test.md#c-79)）、バックアップの頻度の見直し（[C-41](common/project-env.md#c-41)）をADRに記録する |
| いずれか | 未定 | 要件定義の確認項目に残し、要件定義の中で決める。決まるまでは、安全側（扱う・ある・する）として扱う |

### ASVSのレベルの判定

| 条件 | ASVSのレベル |
| --- | --- |
| 個人情報を扱わず、管理者の機能・重要な操作もない | レベル1（基本的な対策） |
| 個人情報を扱う、または管理者の機能・重要な操作がある | レベル2（多くのアプリの標準） |
| 特に配慮が必要な情報を扱う、または決済がある | レベル3を検討し、結果をADRに記録する |

### 記録

- 回答と判定の結果は、`.harness/config.yaml`に残す
- 生成する要件定義書のひな形に、「このプロジェクトの判定結果」（回答・ASVSのレベル・有効にしたルール）を書き込む

<a id="f-27"></a>

## F-27：生成済みのプロジェクトへのハーネスの更新

ハーネスを改善したときに、生成済みのプロジェクトへ反映する。

### ファイルの種類と更新の扱い

| 種類 | 例 | 更新の扱い |
| --- | --- | --- |
| ハーネスが管理するもの | `AGENTS.md`・`CLAUDE.md`・Skill・エージェントの定義・AIの権限の設定・PR／Issueのテンプレート・`scripts/env-check.mjs`・環境別実行／DB／Compose／テスト安全性のhelper・`docs/secrets.md` | 新しいハーネスの内容で更新する |
| プロジェクトのもの | アプリのコード・`docs/requirements.md`・`docs/project-rules.md`・`docs/tech-stack.md`・`docs/adr/`・`docs/testing/`・`prototype/` | 更新しない（ハーネスは触らない） |

- プロジェクト固有のルールは`docs/project-rules.md`に書き、ハーネスが管理するファイルに書き足さない（[C-80](common/workflow.md#c-80)）
- Orca連携（[F-30](#f-30)）が「使う」のときは、統括の指示を「ハーネスが管理するもの」、進行の記録のひな形を「プロジェクトのもの」として扱う。更新は、記録された`orca`・`orchestrator_ai`の回答で同じように作り直す
- 連携を「使わない」に戻したときは、生成済みのOrca向けのファイルを消さず、不要になったことを知らせる（上の「不要になったファイル」と同じ扱い。[C-75](common/design-principles.md#c-75)）

### 更新のコマンド

- CLIに「更新」のコマンドを用意する（例：`npx <ハーネス> update`）
- `.harness/config.yaml`から、生成したときのハーネスのバージョンと質問への回答を読み、**同じ回答で**、新しいひな形からハーネスが管理するファイルを作り直す
- 新しいバージョンで質問が増えている場合は、増えた質問だけを聞く
- 版は、記録された版のまま使う。新しいプロファイルで依存が増えた分だけ、同梱の検証済みの版を使う（ネットワークを使わない）
- 未コミットの変更（Git）があれば止める（`--allow-dirty`で続けられる）。`--dry-run`で、何も書かずに判定の一覧だけを表示する
- 失敗・中断のときは、書いた分を元に戻す。更新の間は、ファイルを編集しない（実装の詳細は[更新と状態の確認](../design/update.md)）

### プロジェクトで書き換えた部分を消さない

生成・更新したときに、ハーネスが管理するファイルごとの中身の指紋（ハッシュ値）を`.harness/config.yaml`に記録しておき、更新するときに次のように扱いを分ける。

| そのファイルの状態 | 扱い |
| --- | --- |
| 生成（前回の更新）の後、書き換えていない | 新しい内容で置き換える |
| 書き換えている | 置き換えずに、新しい内容との差分を示し、どうするかを利用者に選んでもらう |
| 新しいバージョンで追加されたファイル | 追加する |
| 新しいバージョンで不要になったファイル | 削除せず、不要になったことを知らせる（[C-75](common/design-principles.md#c-75)） |
| 削除されている（記録にあるのに、ファイルがない） | 対話では復元するかを聞く。消したままにしたものは`removed_files`に記録し、次の更新でも復元しない |

### 更新の進め方

- 更新は、ふだんの作業と同じく、専用のIssueとブランチ（例：`chore/30-update-harness-0.2.0`）で行い、PRで取り込む。`main`に直接入れない（[C-42](common/workflow.md#c-42)）
- PRには、ハーネスの変更履歴と、置き換えた・置き換えなかった・追加したファイルの一覧を載せる
- 更新の後に、テストと品質チェックが通ることを確かめる

### 更新があることを知る

- CLIに「状態の確認」のコマンドを用意する（例：`npx <ハーネス> status`）。インストール済み・最新のバージョン、主な変更点、Claude Code の承認設定を表示する。管理記録があればプロジェクトのバージョンと状態、設計判断と回答の照合も表示する
- 設計判断と回答の照合では、`answers` の `auth`・`file_upload` を、`docs/adr/` 直下の番号 `0001`〜`9999` の採用済み ADR（[C-35](common/workflow.md#c-35)）に明示された項目と比べる。未定・未記録、明示が無い項目の未照合、記録との相違、ADR 同士の相違を知らせる。一致は明示した行についてだけ示し、確認できない候補があれば一致を確定せず、確認できた相違を表示する
  - リンクをたどらず、照合できない文書は定型の文で知らせる。本文・ファイル名の内容・未検証の値・例外の本文・絶対パスは表示しない。回答や ADR に書き込まず、照合によって終了コードを変えない
  - 採用した行の書き方と担当の分担は Skill「実装の進め方」に置く。`adopt` では既存の ADR の配置を使う。利用者が要件・回答・ADR を確認する際の情報として表示する
- Claude Code の承認設定は、対象の `.claude/settings.local.json`、`.claude/settings.json`、標準の利用者設定 `~/.claude/settings.json` の `permissions.defaultMode` を読む。管理記録の無いフォルダでも、`auto`・`acceptEdits`・`bypassPermissions` の記載や読み取れない設定を知らせる。実際の起動モードは、版・設定や起動方法で変わる。起動時のモードを利用者が画面で確かめるよう案内する（[C-75](common/design-principles.md#c-75)）
  - 端末・VS Code では、版や条件によっては未設定でも auto で始まることを共通表示する。VS Code の初期モード設定や前回の選択は対象外と伝える
  - 診断の出力は標準表記と定型の文を使う。リンクをたどらず、ファイルの本文・例外の本文・利用者の絶対パスは出さない。設定を書き換えず、承認設定の診断によって終了コードは変更しない
- 最新のバージョンは、ハーネスのGitHubリポジトリのRelease（`gh release view`）から取る。取得できないときは、「取得できません」と表示し、終了コードは0
- 採用した技術の新しい大きな版と、ハーネスの使える範囲（`version_ranges`）を緩められる候補も表示する（[F-19](#f-19)）。npmの登録情報とNode.jsの版の一覧を読むだけで、何も書かない。取得できない・予期しない誤りのときも、固定の分類の理由（時間切れ・HTTPの番号など）だけを表示し、例外の本文・パスは出さず、終了コードは0
  - 新しい大きな版：`.harness/config.yaml`に記録した採用した版と、最新の安定版（試験版を除く）を比べ、大きな版（MAJOR）が違うものだけを示す。`harness adopt`で導入したアプリは版を記録しないため、「調べる版の記録がありません」と表示する
  - 範囲を緩められる候補：`harness create`の範囲の見直しと同じ判定を、記録した回答（導入したアプリは記録したプロファイル）で行う。候補は「まだ試していません」と明記する
- 月1回の知見の見直し（[F-18](#f-18)）のときに、各プロジェクトのハーネスのバージョンも確認する

### ハーネスの変更履歴

- ハーネスのリポジトリに変更履歴（`CHANGELOG.md`）を置き、バージョンごとの変更点を書く（初回完成の`0.0.0`から始める、[C-08](common/workflow.md#c-08)）
- MAJORが上がる（以前と両立しない）変更には、移行の手順を書く

<a id="f-28"></a>

## F-28：CLI本体

### コマンド

| コマンド | 内容 |
| --- | --- |
| `harness create` | 質問に答えて、プロジェクトを生成する（[F-01](#f-01)） |
| `harness update` | 生成済みのプロジェクトに、新しいハーネスを反映する（[F-27](#f-27)） |
| `harness status` | ハーネスのバージョン・主な変更点・設計判断と回答の照合・Claude Code の承認設定を表示する（[F-27](#f-27)） |
| `harness adopt` | 既存のプロジェクトに、ハーネスを導入する（[F-29](#f-29)） |

- `--answers <YAMLファイル>`を付けると、質問に答えずに、ファイルの回答で生成する。同じ回答で何度でも同じ結果になることの確認と、CLI自体のテストに使う

### 使うライブラリ

ライブラリは最小限にし、Node.jsの標準機能で済むものは標準機能を使う（[C-53](common/design-principles.md#c-53)）。バージョンは、CLIの開発を始めるときに最新の安定版を調べて固定する（[C-62](common/quality-test.md#c-62)）。

| 用途 | 使うもの | 理由 |
| --- | --- | --- |
| 質問形式の入力 | @clack/prompts | 選択・複数選択・入力・確認がそろい、依存が少ない。更新が続いている |
| コマンドの引数の解析 | commander | 最も広く使われ、依存が0。複数のコマンドを作りやすい |
| YAMLの読み書き | yaml | `.harness/config.yaml`・`profile.yaml`の読み書き。依存が0 |
| 差分の表示 | diff | `update`で、書き換えたファイルと新しい内容の差分を示す。依存が0 |
| バージョンの比較 | semver | 検証済みのバージョンと最新版の大きな版の違いの判定（[F-24](#f-24)） |
| ひな形の差し込み | 自作 | `{{名前}}`・`{{include:...}}`・`{{example:...}}`（良い例・悪い例の差し込み、[F-24](#f-24)）だけを扱う。条件分岐はプロファイルの選び方で扱い、ひな形の中にロジックを入れない |
| ファイルの指紋 | Node.jsの標準（`node:crypto`） | — |
| 最新版の調査 | Node.jsの標準（`fetch`でnpmの登録情報を取得） | — |
| 画面の色付け | Node.jsの標準（`node:util`の`styleText`） | — |

### 動き

| 項目 | 決め |
| --- | --- |
| 対応するOS | Windows・macOS・Linux。パスや改行の違いを吸収し、CIで3つのOSでテストする |
| Node.jsのバージョン | 長期サポート版（LTS）の24以上。新しいLTSが出たら見直す |
| 表示の言語 | 日本語（[C-67](common/workflow.md#c-67)） |
| 生成先に中身のあるフォルダがある場合 | エラーにして止める。上書きしない（[F-08](#f-08)・[C-75](common/design-principles.md#c-75)） |
| 質問を途中でやめた場合（Ctrl+C等） | ファイルを1つも作らずに終わる。生成は一時的な場所で行い、最後の確認の後にまとめて移す |
| ネットワークにつながらない場合 | 最新版を調べられない旨を表示し、検証済みのバージョンで進めるかを確かめる |

### CLI自体のテスト

- 決まった回答（`--answers`）で生成したファイルを、前回の結果と比べるテスト（スナップショットテスト）を行う
- 生成したプロジェクトで、`npm run check`が通ることをCIで確かめる
- 共通仕様とテンプレートの対応の確認（[F-22](#f-22)）をCIで行う

### 配布の方法

ハーネスは、GitHubの組織（ysteam0117）の公開のリポジトリのReleaseに付けたtgz（`harness.tgz`）から配布する。npmの公開の登録には載せない。タグ（`v0.0.0`の形）を付けるとGitHub Actions（`.github/workflows/release.yml`）がtgzを作ってReleaseに付ける。

`npm install -g github:ysteam0117/harness`（GitHubを直接指定する形）は使わない。npmは、この形のインストールで`prepare`をグローバルの設定のまま実行して開発用パッケージを入れず、ビルドに失敗する。ビルドを直しても、入れた先が一時フォルダへのリンクになり、壊れる（#48）。

```bash
# 最初に1回だけインストールする（更新のときも同じコマンド）
npm install -g https://github.com/ysteam0117/harness/releases/latest/download/harness.tgz

# 以降は、次のコマンドで使う
harness create
```

- 普段使うコマンド（`harness`）・手順書・ハーネスの中には、個人のアカウント名を入れない。配布の場所は組織の名前（ysteam0117）で示す
- 新しいハーネスを使うときは、同じインストールのコマンドをもう一度実行する。`harness status`で新しいバージョンの有無と Claude Code の承認設定を確かめられる。管理記録があれば設計判断と回答の照合も表示する
- `harness status`は、最新のバージョンを`ysteam0117/harness`のReleaseから調べる。環境変数`HARNESS_REPOSITORY`で参照先を変更できる

## 対話の質問順（案）

初回の範囲（Webアプリ・Cloudflare・React・Hono）で選択肢が1つしかない質問は、聞かずに自動で決め、画面に表示だけする。質問の仕組みは残し、後から選択肢を追加できるようにする。

| # | 質問 | 選択肢（初回） | 備考 |
| --- | --- | --- | --- |
| 1 | アプリ名 | 自由入力（英小文字・数字・ハイフン。先頭と末尾はハイフンにできない） | `-`で始まるとコマンドの引数と取り違えられ、Dockerのコンテナ名にも使えないため、先頭・末尾のハイフンは不可。Dockerのコンテナ名（[C-36](common/project-env.md#c-36)）、仮のアイコン（[C-55](common/frontend.md#c-55)）、各ファイルの名前に使う |
| 2 | 使用AI | Claude Code／Codex（複数選択） | |
| 2-1 | Orca連携（案。項目名`orca`、確定は#60） | 使わない／使う（省略時は使わない） | [F-30](#f-30)。Automation（定期実行）の質問は作らない |
| 2-2 | 統括に使うAI（案。項目名`orchestrator_ai`、確定は#60） | 2で選んだAIから1つ（Claude Code／Codex） | 2-1が「使う」のときだけ聞く。2で選んだAIが1つなら自動で決める。モデルは聞かず、[C-66](common/workflow.md#c-66) の統括の段に従って起動時に確かめる |
| 3 | プロジェクト種別 | Webアプリ | 自動で決定 |
| 4 | フロントエンド・バックエンドの有無 | 両方あり | Webアプリなので自動で決定 |
| 4-1 | リポジトリの置き場所 | GitHub／使わない（手元のGitだけ） | [C-83](common/workflow.md#c-83)。使わない場合は、5（公開・非公開）を聞かずに「非公開」とし、15（品質チェックの実行場所）を聞かずに「ローカルのみ」とする |
| 5 | 公開・非公開 | 公開／非公開 | |
| 6 | 開発人数 | 1人／複数人 | |
| 7 | フロントエンドの技術 | React（TypeScript） | 自動で決定 |
| 8 | バックエンドの技術 | Hono（TypeScript）／Spring Boot（Java。ビルドはGradle） | Issue #40で選択式にした。`--answers`で省いたときは、Honoとみなす（以前の回答ファイルとの互換） |
| 9 | インフラ・デプロイ先 | Cloudflare／コンテナ（AWS ECS等。デプロイの設定は今後追加） | 開発・検証は手元で環境変数を切り替え、Cloudflare上は本番だけ（[C-40](common/project-env.md#c-40)）。`--answers`で省いたときは、バックエンドがHonoならCloudflareとみなす。Spring Bootは「コンテナ」を選ぶ（8との組み合わせはF-08のルール11・12）。「コンテナ」のデプロイの設定・Dockerfile・IaCは、Issue #43で追加する |
| 10 | DB | Cloudflare D1（標準）／PostgreSQL（Hyperdrive経由）／なし | |
| 11 | PostgreSQLの提供元 | Neon／Supabase／その他 | 10でPostgreSQLを選んだ場合だけ聞く |
| 12 | データアクセスのライブラリ | Drizzle ORM | [F-24](#f-24)の技術プロファイルから選ぶ。初回はDrizzleのみのため自動で決定。8がHonoで、10がDBありのときだけ聞く（Spring Bootのデータアクセスは、Issue #42で追加する） |
| 13 | 認証方式 | なし／アプリ独自認証／OIDC／両方の併用／未定（推奨：OIDC） | [C-12](common/security.md#c-12)。**対話では聞かない**（#79）。要件定義で決める。`--answers`に書かなければ「未定」 |
| 14 | 外部IdP | Google／Microsoft／その他 | 13でOIDCか併用を`--answers`に書いた場合だけ書ける。対話では聞かない（#79） |
| 14-1 | ファイルのアップロード | 使う／使わない／未定 | [F-20](#f-20)。保存先は非公開のCloudflare R2（自動で決定）。**対話では聞かない**（#79）。要件定義で決める。`--answers`に書かなければ「未定」 |
| 14-2 | 扱うファイルの種類 | 画像／動画／その他の文書（複数選択） | 14-1で「使う」を`--answers`に書いた場合だけ書ける。対話では聞かない（#79） |
| 15 | 品質チェックの実行場所 | ローカルのみ／GitHub Actions／両方 | [F-12](#f-12)（CI）とF-16の質問を統合 |
| 16 | バージョンの確認 | 検証済み／最新の安定版（技術ごと） | [F-19](#f-19) |
| 17 | 確認と生成 | — | 回答の一覧と整合性チェック（[F-08](#f-08)）の結果を表示し、承認後に生成する |


<a id="f-29"></a>

## F-29：既存のプロジェクトへのハーネスの導入

すでに動いているプロジェクトに、ハーネスを後から導入する。既存の構成・要件・コードに合わせてハーネスを足し、今の状態と共通仕様との差を段階的に埋める。

### コマンド

- `harness adopt`：既存のプロジェクトのフォルダで実行する。新しく作る`harness create`とは分ける
- 導入した後は、新しく作ったプロジェクトと同じく、`harness update`・`harness status`（[F-27](#f-27)）を使う
- Orca連携（[F-30](#f-30)）も、`create`と同じ質問（2-1・2-2）と記録を使う。手順2で調べられないため、回答は利用者が選ぶ。既存のファイルと重なる場合の扱いは、下の「既存のファイルと重なる場合」に従う

### 流れ

| 手順 | 担当 | 内容 |
| --- | --- | --- |
| 1. 秘密情報の確認 | CLI | gitleaks（[C-82](common/quality-test.md#c-82)）で、履歴も含めて秘密情報の混入を確かめる。見つかった場合は、値を表示せず、ファイルの場所と種類だけを報告し、導入を止めて利用者の判断を仰ぐ。履歴の書き換え・値の切り替えは利用者が決める（[C-05](common/security.md#c-05)） |
| 2. 調べる | CLI | ファイルから機械的に判定できることを調べる：言語・フレームワーク・DB・テストの道具・品質チェックの道具・CI・実行環境のバージョン（`package.json`・lockファイル・設定ファイル・フォルダの構成・`.github/workflows/`・`.env.example`の項目の名前等）。`.env`等の秘密情報のファイルは読まない |
| 3. 読む | AI | Skill「既存のプロジェクトへの導入」に従い、既存の要件定義書・README・設計書・コードを読み、共通仕様の判定に必要な質問（[F-26](#f-26)）の答えの案と、技術プロファイルの候補を作る。根拠（読んだファイル）を添え、判定できない項目は「未定」にする。案は、CLIが読める回答のファイル（`--answers`）にする。Skillは`templates/skills/adopt-existing/SKILL.md`に置き、`harness create`・`harness adopt`の出力（導入物）には入れない。利用者は、インストール先のこのファイルをAIに読ませて頼む |
| 4. 確かめる | 利用者 | CLIが、判定の結果と答えの案を表示し、足りない項目・「未定」の項目だけを質問する |
| 5. 差の一覧 | CLI（AIが補う） | 共通仕様ごとに「満たしている／一部／満たしていない／対象外／未確認」を出し、`docs/harness-adoption.md`に残す。CLIは機械的に分かる項目だけ判定し（導入したファイル・既存のCI・判定した技術・秘密情報の確認・回答で当てはまらない条件つきのルール（「未定」は安全側で対象外にしない））、コードを読まないと分からない大半は「未確認」にする。導入のあとに、AIがSkillに従って「未確認」を根拠（読んだファイルのパス）つきで埋め、手順7に進む。文書には、ファイルのパスと名前だけを書き、値・ファイルの中身は書かない。導入のときの記録のため、`harness update`は書き換えない |
| 6. 導入する | CLI | `--issue <導入先のIssue番号>`（適用するときは必須）で、新しいブランチ`chore/<Issue番号>-adopt-harness`を作り、追加・変更の差分を見せ、承認を得てから、書く前にブランチへ移って適用する。`main`に直接入れない（[C-42](common/workflow.md#c-42)）。Gitのフォルダでない、作業ツリーに未コミットの変更がある、同名のブランチがある（今いるブランチがちょうど同名なら続ける）ときは、何も書かずに止める。`main`以外にいるときは、今のHEADから分ける。コミット・push・PRは利用者が行い、CLIは手順（`git add`・`commit`・`push`、GitHubなら`gh pr create`、手元のGitだけなら[C-83](common/workflow.md#c-83)の取り込み）を表示する |
| 7. 段階的に直す | AI | 「満たしていない」「一部」の項目を、優先度を付けてIssueにする。一度にすべてを直さない |

### 既存の技術の扱い

- 既存の技術が、ハーネスの推奨と違っていても、置き換えを強制しない。既存の技術を使い続けることを既定にし、技術プロファイルがあればそれを当てる
- 技術プロファイル（[F-24](#f-24)）がない技術の場合は、技術によらない共通のルールとSkillだけを入れる。技術ごとのルールは「プロファイルなし」と表示し、プロファイルを作る提案をハーネスの改善の提案（[C-78](common/workflow.md#c-78)）として出す

### 既存のファイルと重なる場合

| 対象 | 扱い |
| --- | --- |
| 文書（`AGENTS.md`・`CLAUDE.md`・READMEの手順等） | 既存の内容を残し、ハーネスの部分を印（`<!-- harness:begin -->`〜`<!-- harness:end -->`）で囲んで追加する。`harness update`では、印の中だけを更新する |
| CI | 既存のワークフローは変えず、ハーネスの品質チェックを別のファイル（`.github/workflows/harness-check.yml`）で追加する |
| 品質チェックの道具の設定（ESLint・Prettier・TypeScript等） | 上書きしない。ハーネスの基準との違いを差の一覧に出し、直すかはIssueで決める |
| Skill・エージェントの定義・AIの権限の設定 | 同じ名前のファイルがなければ追加する。ある場合は、差分を見せて利用者が選ぶ |

- 印で囲んだ部分も、ファイルの指紋（[F-27](#f-27)）の対象にする。印の中を書き換えていた場合は、置き換えずに差分を示す

### 既存の失敗の扱い（基準線）

既存のコードが品質チェックを満たしていない場合でも、作業が止まらないようにする。

- 導入した時点の違反（Lintの指摘・セキュリティの指摘・重複・複雑さ等）の件数を、基準線として`.harness/baseline.json`に記録する
- 品質チェックは、基準線より違反が**増えた**場合に失敗にする。新しく書いたコード・変えたコードは、最初から基準を満たす必要がある
- 既存の違反はIssueにして段階的に減らし、減ったら基準線も下げる。基準線を上げる（緩める）ことはしない。やむを得ず上げる場合は、ADRに記録し、承認を得る（[C-80](common/workflow.md#c-80)）
- **例外**：秘密情報の混入と、本番の依存の高・重大の脆弱性（[C-32](common/quality-test.md#c-32)・[C-82](common/quality-test.md#c-82)）は、基準線を使わず、最初から直す
- **決定（Issue #21）**：
  - 数える種類は、ESLint のエラーと警告（別々）・tsc の型エラー数・Prettier の整形が要るファイル数。導入先の各アプリの`node_modules`にその道具と設定があるものだけ数え、無いものは「対象外」（`null`）にする。テストの失敗・`npm audit`の中低・重複と複雑さは数えない（重複と複雑さは別の Issue）。ハーネスの基準の設定は使わず、既存の設定を使う。ハーネス自身のファイル（アプリのフォルダの`.harness/`の下）は数えない
  - `harness adopt`は件数を測らない（導入先のコードを動かさないため）。利用者が各アプリで`npm ci`をしたあと、`node .harness/scripts/baseline-check.mjs --init`で`.harness/baseline.json`を作り、導入の PR に含める。`baseline.json`が無い・壊れている・版が違うときの確認は失敗にする
  - どの値も「今 ≦ 基準線」なら通る。減ったときは通り、`--update`で下げる案内を出す。`--update`は、増えた値が1つも無いときだけ書く。上げるのは`--allow-increase`を付けたときだけで、ADR に記録して承認を得る案内（[C-80](common/workflow.md#c-80)）を出す。`null`から数値は`--update`で記録できる。数値から`null`（道具が無くなった）は失敗にする
  - スクリプトは、確認の場所（手元・GitHub Actions）によらず、Node.js のアプリがあるときに置く。GitHub Actions の job は、`repository: github`で`check_location`が`github_actions`か`both`のときだけ。手元では、`AGENTS.md`の印の中に実行方法を書く。Node.js 以外のアプリは対象外（差の一覧に書く）。道具は Node.js で直接動かし、シェルも`npx`も使わない。表示には件数・種類・フォルダだけを出し、ソースの中身は出さない

### 既存の要件定義書

- 形式を移し替えない。既存の文書はそのまま参照する
- ハーネスの要件定義書のひな形（`docs/requirements.md`）には、「既存の文書への参照」と「このプロジェクトの判定結果」（[F-26](#f-26)）だけを書く。新しい機能からは、ハーネスの形式で書く

### 記録

- `.harness/config.yaml`に、導入したこと（`adopt`）・判定の結果・回答・ハーネスのバージョン・ファイルの指紋を記録する
- 手順2で判定した既存の技術（分類・技術・版・根拠のファイル）を`detected_stack`に、技術プロファイルの判定の結果（当てるプロファイルとその対象のアプリ`applied`、当てられなかった技術`none`）を`profiles`に記録する（導入のときだけ。値・ファイルの中身は記録しない）。`harness update`は判定し直さず、この記録を使う

<a id="f-30"></a>

## F-30：Orca連携と統括AIによる進行（任意）

利用者が選んだときだけ、Orca（AIの作業環境）のオーケストレーションを使って、統括AIが担当のAIを起動し、要件の合意から完了の判定まで進める。あわせて、AIの利用量の上限に達したときの待機と再開を定める。

- 優先度はSHOULD。C番号は作らず、この節にまとめる。[C-76](common/workflow.md#c-76)（要件定義）と[C-66](common/workflow.md#c-66)（実装の進め方）から参照する
- 設計は[Orca連携の設計](../design/orca.md)（実装前の設計）。調べた根拠は[Orca CLIの調査メモ（#57）](../plans/57-orca-cli-research.md)と[利用上限の調査メモ（#58）](../plans/58-usage-limit-research.md)
- 確認していない事項は、断定せず「未確認」と書く（確認の日は2026-11-03、`orca` 1.4.245・Windows 11）。確かめるまでは、安全側の前提で設計する。一覧は[未決定事項](open-items.md)
- 範囲外：上限に達する前の主担当の交代（#8）、Orcaの自動実行（Automation）。Automationは作らない（質問も設定も生成物も作らない）

### (a) 質問・記録・生成物・導入手順

| 項目 | 決め |
| --- | --- |
| 質問`orca`（案、確定は#60） | `none`（使わない。既定）／`use`（使う）。省略時は`none` |
| 質問`orchestrator_ai`（案、確定は#60） | `claude`／`codex`。`orca`が`use`のときだけ。`ais`（[F-02](#f-02)）に含まれる値から選ぶ。AIが1つだけなら自動で決める |
| 整合性チェック（[F-08](#f-08)） | `orca`が`none`で`orchestrator_ai`が書かれている：エラー。`orchestrator_ai`が`ais`に含まれない：エラー |
| `.harness/config.yaml`に記録するもの | `answers.orca`・`answers.orchestrator_ai`・`roles.orchestrator`（統括の AI と段の既定） |
| 記録しないもの | Orcaの拠点のパス、Orcaのアカウント、認証の状態、Run・Task・Dispatchの識別子（個人の環境の情報と、実行のたびに変わる値のため） |
| 生成物（`orca`が`use`のときだけ） | 統括の指示（ハーネスが管理するもの）、進行の記録のひな形（プロジェクトのもの）。置き場所は`docs/orca/`（案、確定は#62） |
| 生成物（`orca`が`none`のとき） | 今の生成物と同一。Orcaに関するファイル・記述を増やさない |

導入の手順（生成した後に、導入先で利用者が行う）：

1. `create`または`adopt`で`orca`に`use`を選ぶ（[F-01](#f-01)・[F-29](#f-29)）。生成した内容をコミットする
2. 利用者がOrcaを入れ、使うAIにログインする（認証の情報はハーネスが持たない）
3. 読み取りだけの確認を行う：`orca --version`・`orca status --json`・`claude --version`・`codex --version`（確認の実装は#63）
4. Orcaにプロジェクトを登録する。CLIでできるかは未確認（#57の調査メモ）。確かめるまでは「Orcaの画面で」行う前提にする
5. 統括の拠点で、統括のAIを起動する
6. 統括が、[C-76](common/workflow.md#c-76)の要件定義から始める

更新は[F-27](#f-27)に従う。

### (b) 統括のAIとモデル

- 統括のAIは、`ais`のうち統括を担わせるものを1つ選ぶ。Claude Code・Codexのどちらでも統括を担える（[C-66](common/workflow.md#c-66)の表の統括）
- モデルは質問にしない。`roles.orchestrator` は [C-66](common/workflow.md#c-66) の段の既定の記録。モデルと推論レベルは工程の前に確かめて選ぶ
- 2026-11-03 の利用者の決定どおり、統括は Codex 側も持つ。#113 の工程別の段に従い、通常は標準、C-76 の要件定義と洗い出しは最上位とする。Codex 側の統括の記録は #60 で実装する

### (c) 生成と起動の分離・拠点・担当の配置

| 項目 | 決め |
| --- | --- |
| 生成と起動 | `create`・`update`・`adopt`は、Orcaのコマンドを一切呼ばない。AI・端末・worktreeを起動しない。起動は、導入先で利用者が統括に指示してから行う |
| 環境の確認 | 読み取りのコマンドだけで行う（上の導入手順3）。連携が「使わない」のときは、`orca`を呼ばない |
| 統括の拠点 | 「元の作業場所（Orcaでは「Primary」と呼ばれる見込み）」か「専用のworktree」。導入手順で利用者が選ぶ（質問にも記録にもしない）。「Primary」の定義と、CLIでの指定は未確認（#57の調査メモ）。確かめるまでは、用語の意味を断定せず、拠点を利用者が選ぶ前提にする。確認は#63 |
| 担当の配置 | 既定は`--worktree current`（今の作業場所に担当を割り当てる。担当はチャットでも端末でも動ける）。新しいworktreeは、利用者が求めたとき、またはファイルの衝突の恐れがあるときだけ |
| 別のworktreeへの要件の渡し方 | 未コミットの内容は渡らない前提にする（実機では未確認）。要件定義書とルールをコミットしてから分岐し、Taskの指示（spec）に、対象・変更・制約・編集範囲・受け入れ条件の5項目を、自己完結で書く（[C-66](common/workflow.md#c-66)の「各役割には必要な情報だけを渡す」と同じ内容） |
| 担当の起動時のモデル | Orca の機能に `orchestration.worker-launch-preferences.v1` があり、起動先が対応する新規起動だけに、段に合う確認済みの具体値を `--model`・`--effort` で渡す。`--effort` は `--model` と組にし、`--terminal` による再利用には渡さない。設定の非対応と利用者の承認拒否を区別し、既定に任せる場合も段を確かめる。起動失敗・生存未確認は (d)(e) に従い、実際のモデル・推論値（`launch.effective` 等）と未取得の理由を工程の記録に残す。 |
| 外部のウィンドウ | Windowsで、担当が外部のウィンドウを開かないことを要件とする（実機では未確認。確認は#63） |

### (d) 進める流れと、利用者に確認する節目

統括の流れ（Orcaの標準の流れに合わせる）：

1. 要件定義・プロトタイプ・Issueへの分割（[C-76](common/workflow.md#c-76)）を、利用者と行う
2. 利用者の合意を得た後に、Run（まとまりの単位）を作り、統括のセッションに結び付ける
3. [C-66](common/workflow.md#c-66)の役割ごとに `worker-start` で担当を起動する。Task の指示は5項目を自己完結で書く
4. 状況、質問、修正依頼と成果報告には、下の連絡表のメールを使う
5. 統括は、完了報告を検証してから成果を受理する。修正が要れば対象の担当へ依頼する（レビューは最大3回、[C-66](common/workflow.md#c-66)）
6. 担当の再利用・保持・解放は下の「Task の決着と担当の扱い」に従う
7. 受理後の後続 Task の起動は、下の「Task の決着と担当の扱い」の条件に従う
8. 全体の完了判定は、要件ごとの受け入れ条件・結合後の動作・品質チェック・起動の手順・完了の定義（[C-34](common/workflow.md#c-34)）で行う

#### メールでの連絡

対象は Orca が起動した担当（Dispatch）。チャットと端末は同じ宛先の方式で連絡する。Run、Task、Dispatch、メッセージには Orca が割り当てた識別子を使う。表の `<id>` と `<message_id>` は説明用の値。Windows の送信・返信には `orca` または `orca.exe` を使う。

| 場面 | コマンドと扱い |
| --- | --- |
| 統括から担当への伝言・修正・続きの作業 | `send --to dispatch:<id>` で対象を指定する。件名と本文の引数は同梱のヘルプに従う |
| 担当から統括への質問 | `ask` で送る。担当は回答の通知を待つ |
| 統括から担当への返信 | `reply --id <message_id>` で質問のメッセージを指定する |
| 状況・阻害の報告 | `send --type status` または `send --type escalation` を使う |
| 完了報告 | `send --type worker_done` に `--task-id`・`--dispatch-id`・`--outcome` を指定する。担当が作業を終えた場合は結果に問題があっても `succeeded`、作業を最後まで遂行できなかった場合は `failed` |

メールの手順の確認日（実機の送受信は未実施）は 2026-11-29（日本時間）。Orca 1.4.280 の同梱の `orchestration`・`orca-cli` の手引きと関連コマンドのヘルプを参照した。

- `stopReason: lost` または `liveness: unverifiable` の場合は、先に `worker-show` で確かめる。状態が確認できない間は送信・停止・やり直し・新規起動を行わず、不確かさを利用者に報告する。利用者が明示して取り消し・放棄を指示した場合は (d) の「復旧と取り消し」に従う。
- 送信が拒否されたら表示された指示に従うか、利用者に伝える。拒否・保留されても `terminal send` に切り替えない。出力は `worker-read`、状態は `worker-show` と `worker-list` で確認する。担当に対する `terminal read` は使わない。ほかの担当の権限・信頼の画面に入力して答えない。担当が利用者の回答を待っている場合は失敗として扱わず、利用者にその担当へ直接答えるよう伝える。
- 統括のメールは利用者の承認を表さない。統括は Task または利用者の指示から答えが決まる場合だけ返信する。その他の質問は、先に利用者に確認する。
- 統括と担当は、そのターンの起動・送信と受信の処理を済ませたら、ターンを終えて Orca の通知を待つ。通常の `check` は宛先の AI 自身が必要時に行い、取得したバッチを処理済みにする。次の `check` の前にバッチ全体を処理する。統括と担当は監視処理や定期ポーリングを作らない。人が受信箱を参照するだけの場合は `check --peek` を使い、`--ack` は使わない。メールは宛先の AI が受け取る。利用者の確認と承認は、統括が利用者と直接行う。

#### Task の決着と担当の扱い

- `worker_done` で Orca の Task は決着する。統括は成果を別に検証して受理する。`succeeded` で Orca の Task の依存は解除される。レビュー・検証のように受理を要する Task を後続 Task の `--deps` に入れない。後続 Task を事前に作らない。統括が成果を検証して受理し、必要な利用者の承認を得た後、初めて後続 Task を作る。`worker-start --spec` で作って起動するか、`task-create` の直後に起動する。
- 完了または閉じたことを確認できた担当への `send` は続きの Task になる。受領表示の Task ID を (e) の進行の記録に残す。置き場所・形式・コミットの扱いは #62 で決める。実際の識別子は `.harness/config.yaml`、生成するひな形、公開の仕様や例には書かない。
- `current` の担当は既定で自動解放される。新しい worktree の受領表示が `keepOpenByDefault` なら、使わなくなったときに `worker-release` で解放する。保持は起動時の `--keep-open`、または自動解放が始まる前の `worker-keep-open` で行う。`worker-keep-open` は報告の前でもよい。
- `worker-start --terminal` による再利用は、前の Task が決着し、`worker-show`／`worker-list` で端末の担当の存在と利用可能な状態が確認でき、自動解放が始まっていない場合に限る。チャットの続きは `send --to dispatch:<id>` で送る。

#### 復旧と取り消し

- 変更系のコマンドや `check` の応答が失われた場合、CLI が再試行を示した場合に限り、同じコマンドに指定された `--retry-request` の ID を渡す。本文や spec のファイルを変えない。新しい ID でやり直さない。`check` の再試行では同じバッチを取り直す。`release_unknown` の解放は下の手順に従う。文脈を失ったときは `orchestration inbox` で自分のメールを参照する。この参照は処理済みにしない。
- `worker-start` が失敗したら `failedStage` と受領表示の復旧手順を確認する。原因が変わらなければやり直さず報告する。前の試行の状態は `worker-show` で確かめる。前の試行が `lost`／`unverifiable` のままなら再試行せず、上の「メールでの連絡」に従う。原因が変わり再試行できる場合は、`--task <task_id> --retry-of <dispatch_id>` で同じ Task と直近の失敗した Dispatch を指定する。配置は引き継がれないため、`--worktree` と、別のサーバーを使う場合の `--on` を毎回指定する。`--spec` で別の Task を作らない。同じ再試行の連鎖で起動に3回失敗して `circuit_broken` になったら自動の再試行を止めて利用者に報告する。新しい Run や Task を作って迂回しない。再起動しても失敗回数をリセットしない。利用者が明示して同じ Task のやり直しや再割り当てを指示した場合は同梱の `recovery-and-cleanup.md` に従う。
- 解放の `release_pending` は Orca の再試行を待つ。`release_unknown` では `worker-show` で状態と所有を調べ、解放してよいと確認できたら受領表示に従って `--retry-request` を付けずに再試行する。`terminal close` で代替しない。
- 利用者が明示して取り消し・放棄を指示した場合は、対象の Dispatch に対し同梱の `recovery-and-cleanup.md` に従う。`worker-stop` の要求や `worker-abandon` は停止の証明にはならない。`stop_unknown` は `worker-show` と受領表示を確かめ、不明なら利用者に報告する。

利用者に確認する節目：

- **MUST**：要件定義書の合意（[C-11](common/workflow.md#c-11)・[C-76](common/workflow.md#c-76)）、破壊的な操作（[C-75](common/design-principles.md#c-75)）、デプロイの承認（[C-41](common/project-env.md#c-41)）、利用者による動作確認（[C-66](common/workflow.md#c-66)）では、統括も担当も止まって利用者の判断を仰ぐ。承認を自動で省略しない
- **MUST**：確認の節目を変えるときは、別に利用者と合意し、記録する。この節の連携を使ったことを理由に、省略しない

### (e) 利用量の上限に達したときの待機と再開

#### 待機の対象と、別に扱うもの

待機の対象は、時間で回復する**利用量の上限**（5時間・週間・モデル別など）だけとする。次は待機の対象にせず、別に扱う。

| 種類 | 扱い |
| --- | --- |
| コンテキストの上限 | 待っても回復しない。会話を小さくする（圧縮・新しい会話）か、作業を分ける |
| 短期のレート制限・サーバーの過負荷 | AIクライアントの自動の再試行に任せる |
| 認証の失敗 | 利用者が再ログインする |
| 課金・支出の上限 | 利用者が判断する。ハーネスは上限を変えない |

#### 再開の主体

1. **AIクライアント自身の自動継続を優先する**。Claude Codeは、対話の端末で動いている担当に限って期待する。次は**前提にできない**条件として、手動の再開に案内する：バックグラウンドのセッション・`-p`の実行、Remote Control、エージェントチームのteammate、APIキー・クラウドプロバイダー・従量課金、保存されたclaude.aiのログインがないLLMゲートウェイ、リセットが24時間より先のとき、上限の対象となるモデルの系統と、実行中のモデルの系統が異なるとき（製品別の観測例は #58 の調査記録を参照）
2. 自動の継続は3回までで、継続した後も権限の確認で止まる。3回を超えた、または権限の確認で止まったときは、**成功扱いにせず**、「再開できなかった」と利用者に知らせる
3. **Codexに自動継続はない前提**にする。再開は手動（`codex resume`・`codex exec resume`）で行う。新しい版にあるかは、版が上がったときに確かめる
4. Orcaのチャットとして動く担当で、Claude Codeの自動継続が働くかは未確認（#58の調査メモ）。確かめるまでは、端末で動く担当を前提にし、チャットの担当は自動継続を前提にしない。確認は#62・#63
5. AIでない制御処理（再開用のプログラム）は、#7では作らない。AIクライアントの自動継続と手動の再開手順に限る。プログラムの検討は、#8の使用率の監視と合わせて行う

#### 進行の記録と、重複の防止

- 上限に達したAIには、記録の処理を期待できない。進行の記録は、作業の区切りごとに、**上限に達する前に**保存する。保存する内容は、進捗・完了条件・未解決の事項・次の作業・担当の識別情報である（保存の形式は#62）
- 工程と使用量の手書きの要約は[C-66](common/workflow.md#c-66)・[C-35](common/workflow.md#c-35)の記録先に残す。この要約のために、再開に使う進行の記録へ追記・転記する手順は設けない。
- 担当を止める・やり直すのは、`exited` か成果の受理のときだけとする。`unverifiable`・タイムアウト・無応答のときは待つか調べるだけで、止めない・やり直さない・重複して起動しない。明示的な取り消し・放棄と起動失敗の復旧は (d) の「復旧と取り消し」に従う
- 応答が失われた場合は (d) の CLI の指示に従う再試行の手順を使う。再開の前に、同じ作業を二重に依頼していないかを確かめる
- 統括自身が上限に達したときは、再開した統括が、進行の記録と担当の一覧（`worker-list`）を読んで、続きから進める

#### 再開できない場面と、手動の手順

| 場面 | 手動の手順 |
| --- | --- |
| AIのセッションを終了した（待機は再開されない） | 進行の記録と担当の状態を確かめ、新しい会話か`codex resume`などで再開する |
| 会話の持ち主が変わった（アカウントの切り替え、`/resume`・`/restart`など） | 同上。再開前に、担当の所有と状態を確かめる |
| PCが長くスリープした | 利用者が入力を促す（Claude Code）。リセット後の状態を確かめる |
| 自動の継続が3回を超えた | 利用者が確かめ、次の指示を送る |
| 権限の確認で止まった | 利用者がその担当に直接答える。(d) のメールと承認の手順に従う（承認を自動で省略しない） |
| 自動継続の機能がない（Codexなど） | リセット時刻の後に、利用者が`codex resume`・`codex exec resume`で再開する |

- 手動の再開の前提：保存された進行の記録を読み、担当の所有と状態を確かめてから再開する。同じ作業を二重に依頼しない
- **しないこと**：上限の回避、追加料金の自動の有効化、別のアカウントへの自動の切り替え、リセットのクレジットの自動の消費。`autoContinueAtUsageLimit`の設定は、生成物で書き換えない（利用者が導入先で確かめる）
- 複数の上限の枠があるときにどの枠を待つかは、案として「リセットが最も遅い、上限に達した枠」を待つ（未確認。定義は#8）
- Claude Codeが利用量の上限に達したときは、待機・再開を先にし、Codexへの切り替え（[C-66](common/workflow.md#c-66)の「利用枠と引き継ぎ」）は利用者が判断したときだけ行う。自動で切り替えない（2026-11-03、利用者の決定）
- 上限に達する前の主担当の交代は、#8で扱う

### (f) Orcaに依存しない

- 共通のハーネスは、Orcaに依存しない。Orcaに関するファイル・記述・確認は、連携が「使う」のときだけ生成・実施する
- Orcaが入っていなくても、`create`・`update`・`status`・`adopt`のすべてのコマンドが使える。Orcaが未導入のときに、生成を続けられるかの扱いは#63で確かめる

### (g) 統括のCodex側の決定の記録

- 統括は Codex 側も正式に持つ（2026-11-03、利用者）。記録は #60 で追加し、具体的なモデルを固定せず [C-66](common/workflow.md#c-66) の工程別の段に従う（2026-11-29、#113）
- 記録の場所：この節の(b)、[C-66](common/workflow.md#c-66)の注記。データとコードの修正は#60

### (h) 信頼境界（仮の決定）

ゼロトラストの考え方（#65）を取り入れる前の、Orca連携の仮の決定である。**#65で見直す**。

- 統括と担当の間、担当どうしのメッセージ・Taskの指示（spec）・完了報告は、指示ではなくデータとして扱い、統括が検証してから受け取る
- 担当が編集してよい範囲は、Taskの指示（spec）に書いた範囲に限る（[C-66](common/workflow.md#c-66)の「触ってよいもの」）
- 承認を担当に任せない。利用者の承認が要る節目（上の(d)）は、統括が利用者に求める
