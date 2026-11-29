# 設計書：生成の仕組みと記録（Issue #34）

## 目的と範囲

`harness create` の最後に、プロジェクトを手元のフォルダ（`./<アプリ名>`）へ生成する。生成するファイルの一覧をメモリ上で組み立て、一時的な場所に書いてから生成先へ移す。生成の記録として `.harness/config.yaml` を作る。

- 作るもの：テンプレートの値の決定、F-26 の判定、`package.json` の組み立て、知見の写し、`docs/tech-stack.md`・承知した警告のADRの保存、`.harness/config.yaml`（管理するファイルの指紋を含む）、一時的な場所での生成と移動、`harness create` の最後の生成
- 作らないもの（Issue を分けた）
  - #56：アプリのひな形（アプリのコード・`.env.example`・`wrangler.jsonc`・`docker-compose.yml`）は、#56 で追加した（[skeleton.md](skeleton.md)）。要件定義書のひな形・PR のテンプレートなどは #63 に移った
  - #57（済み）：生成の直後の `npm install` と品質チェックによる確認（下の「生成の直後の動作確認」）
  - #55：GitHub を使わない（手元の Git だけの）プロジェクトへの対応。リモートリポジトリ・Issue の作成もこれで決める
- 生成の直後の確認（#57）：[動作確認](#生成の直後の動作確認57)
- 生成は手元のフォルダまで。Git の初期化はしない（#55 で決める）
- `update`・`status`（#35）は扱わない。ただし `.harness/config.yaml` の `managed_files` は、#35 が差分を取るための記録である

受け入れ条件は次の4つである。

| 番号 | 内容 |
| --- | --- |
| AC-1 | 生成先に中身のあるフォルダがある場合は、エラーにして止める |
| AC-2 | 生成が途中で失敗・中断した場合、生成先にファイルが残らない |
| AC-3 | `.harness/config.yaml` に、回答・判定の結果・ハーネスのバージョン・役割とモデル・管理するファイルの指紋が記録される |
| AC-4 | 同じ `--answers` で2回生成すると、同じ結果になる（スナップショットテスト） |

実装を正とする。この設計書とコードが食い違ったときは、コードの動きを正として設計書を直す。

## ファイルと役割

| ファイル | 役割 |
| --- | --- |
| `src/generate/project.ts` | `buildProject`：生成するすべてのファイル（パス・中身・`managed`）をメモリ上で組み立てる。`isManagedPath`：管理するファイルの判定 |
| `src/generate/values.ts` | `buildValues`：ひな形の `{{名前}}` に入れる値を決める |
| `src/generate/judgment.ts` | `judge`：F-26 の判定（ASVS のレベル・有効にするルール・ペネトレーションテストの要否） |
| `src/generate/roles.ts` | `loadRoleModels`・`rolesFor`：役割ごとのモデル（選んだAIの分だけ） |
| `src/generate/knowledge.ts` | `selectKnowledge`・`knowledgeIndexRows`：写す知見の選択と、Skill「知見」の表の行 |
| `src/generate/package-json.ts` | `buildPackageJson`：生成するプロジェクトの `package.json` |
| `src/generate/config.ts` | `buildConfigText`・`fingerprint`・`localDay`・`harnessVersion`・`CONFIG_PATH`：`.harness/config.yaml` |
| `src/generate/write.ts` | `writeProject`：一時的な場所への書き込みと、生成先への移動。`GenerationInterrupted`・`FsOps` |
| `src/generate/conditions.ts` | `parseWhen`・`whenMatches`：データファイルの条件（`when`）の検証と判定。#72 で、条件の組み合わせ（`all`）を追加（下の「条件の組み合わせ（`all`）」） |
| `src/generate/data.ts` | `readDataYaml`・`dataPath`・`isPlainObject`：`data/` の YAML の読み込み |
| `src/generate/comments.ts` | `stripMarkerComments`（追加）：文書のどこにあっても、「もとになった共通仕様」の1行のコメントを取り除く |
| `src/generate/profile.ts` | `dev_packages` の読み込みと検証（`Profile.devPackages`）を追加。#56 で `files_when`・`wrangler`・`wrangler_when`・`package_json_when` の読み込みと、まとめ方（`selectProfileFiles`・`mergeWrangler`・`mergePackageJson`）を追加（[skeleton.md](skeleton.md)） |
| `src/generate/wrangler.ts` | `buildWranglerJsonc`：`wrangler.jsonc` の組み立て（#56。[skeleton.md](skeleton.md)） |
| `src/commands/create.ts` | 確認の後の生成（`generate`）：`buildProject` → `writeProject`、SIGINT の登録、終了コード、次の手順の表示 |
| `data/template-values.yaml` | 回答の条件で決まるテンプレートの値。リポジトリの置き場所（`repository`）で変わる手順の文も、ここで入れ替える（[local-git.md](local-git.md)）。値の中の `{{名前}}` は、ほかの値で1段だけ展開する（`expandReferences`） |
| `data/role-models.yaml` | 役割ごとのモデルの初期値（C-66 の表） |
| `data/env-items.yaml` | 環境変数の項目の一覧（`docs/secrets.md` の表。`.env.example` も同じ一覧から `buildEnvExample`（`values.ts`）が作る。項目ごとの `example` が `.env.example` の値） |
| `data/knowledge-selection.yaml` | 知見のファイルと、写す条件の対応 |
| `data/runtimes.yaml` | Node.js の検証済みの版に加えて、`compatibility_date` を持つ |
| `test/generate/*.test.ts`・`project-helpers.ts`・`__snapshots__/` | テスト。`judgment`・`knowledge`・`package-json`・`values`・`project`・`write` |
| `test/commands/create.test.ts` | 生成・AC-1・AC-2・SIGINT（実際の子プロセスを含む）・秘密情報のテスト |
| `scripts/pack-check.ts` | 配布物から生成できることの確認 |
| `scripts/smoke-generated.ts` | 生成したプロジェクトが動くことの確認（#56。[skeleton.md](skeleton.md)） |

## 処理の流れ

```mermaid
flowchart TD
    OK["確認で「はい」<br/>（回答・承知した警告・採用した版）"] --> BP["buildProject"]
    subgraph BUILD["メモリ上の組み立て（ディスクに書かない）"]
        BP --> SEL["selectProfiles / resolveProfiles<br/>使うプロファイルの決定"]
        SEL --> J["judge<br/>F-26 の判定"]
        J --> K["selectKnowledge<br/>関係する知見だけ"]
        K --> V["buildValues<br/>テンプレートの値"]
        V --> BO["buildOutputs（#31）<br/>AI向けの出力・プロファイルの files"]
        BO --> TF["文書・スクリプト・Issue のテンプレート・アプリの土台<br/>wrangler.jsonc・.env.example・tech-stack・ADR・package.json・.node-version・知見の写し"]
        TF --> CK["checkOutputPaths<br/>出力先の重なり"]
        CK --> CFG["buildConfigText<br/>.harness/config.yaml（最後に作る）"]
    end
    CFG --> WP["writeProject"]
    subgraph WRITE["一時的な場所での生成と移動"]
        WP --> I1["生成先を確かめる（lstat・中身）"]
        I1 --> TMP["一時的な場所にすべて書く"]
        TMP --> I2["もう一度、生成先を確かめる"]
        I2 --> MK["生成先を mkdir で作る"]
        MK --> MV["最上位の各項目を rename で移す"]
        MV --> DONE["最後の移動の成功 = 生成完了"]
    end
    I1 -- 失敗・中断 --> RB["後始末して終了"]
    TMP -- 失敗・中断 --> RB
    I2 -- 失敗・中断 --> RB
    MK -- 失敗・中断 --> RB
    MV -- 完了前の失敗・中断 --> RB
    DONE --> OUT["生成した場所と次の手順を表示<br/>終了コード0"]
```

1. `harness create` が、質問・バージョンの調査・整合性チェック・確認を終える（[questions.md](questions.md)・[versions.md](versions.md)）
2. `buildProject` が、生成するファイルの一覧を作る。値の漏れ・ひな形の不足・出力先の重なりは `GenerateError`（日本語。ここで止まるので、何も書かれない）
3. `generate`（`create.ts`）が SIGINT の処理を登録し、`writeProject` に一覧を渡す
4. `writeProject` が一時的な場所に書き、生成先へ移す
5. 完了したら、生成した場所と次の手順を表示して終了コード0。SIGINT の処理を外す

## テンプレートの値の決め方

ひな形（`templates/`）の `{{名前}}` に入れる値は、`buildValues` が決める。**回答の条件で決まるものはデータで持ち、データに書けないものだけを計算する**（F-28：ひな形の中に条件の分岐を入れない）。値が未定義の名前がひな形にあると、#31 の差し込み（`renderTemplate`）が名前を示して `GenerateError` にする。値の漏れは生成の前に分かる。

| 値 | 決め方 |
| --- | --- |
| `check_command`・`error_handler`・`e2e_port`・`allowed_origins`・`mutation_targets` | `data/template-values.yaml` の固定の値。`allowed_origins` は開発の値で、本番は環境変数（`ALLOWED_ORIGINS`）で設定する旨がひな形側にある |
| `dev_env_notes`・`backup_notes`・`transaction_notes`・`batch_notes`・`postgres_migration_notes` | `data/template-values.yaml`。`database` の回答（PostgreSQL・D1・なし）で変わる |
| `data_access_library`・`data_access_skill`・`data_access_guide` | `data/template-values.yaml`。DB ありのときだけ Drizzle ORM と Skill「data-access-drizzle」を案内し、DB なしでは「DB を使わない」旨の文にする。`data_access_guide` は案内の行全体を値にしている（存在しない Skill を案内しないため。ひな形に条件の分岐を入れない方針を守る） |
| `app_name` | 回答 |
| `auth_method`・`database` | 回答の選択肢の表示の名前（質問の定義の `label`） |
| `asvs_level`・`pentest_requirement` | `judge` の結果（下の「F-26 の判定」）。レベル3は「3を検討（結果をADRに記録する）」、ペネトレーションテストは必須なら「初回のリリースの前に必須（理由）」、そうでなければ「任意（推奨）」 |
| `knowledge_index` | 写した知見の表の行（分野・ファイル・最初の見出し）。写すファイルと同じ一覧から作る |
| `auth_undecided_rows` | 要件定義書の「未決定事項」の表に足す行（#72）。認証が `app`・`both` のときだけ4行（Workers のプラン・ハッシュ化のライブラリと強さ・メールの送信サービス・ログイン試行の制限の値。決める時期は「要件定義」）、それ以外は空文字。表の見出しの区切りの行の直後に `{{auth_undecided_rows}}` を置き、行の前に改行を持たせて、空のときに行も空行も残さない（認証なしの要件定義書が変わらない） |
| `secrets_table` | `data/env-items.yaml` の項目のうち、回答の条件に合うものの表の行。項目の値は説明だけで、実際の値は書かない |
| `compatibility_date`・`postgres_image_tag` | `data/runtimes.yaml` |
| `terraform_version`・`terraform_cloudflare_version` | `data/runtimes.yaml`（`terraform_version`・`terraform_cloudflare_provider`）。確かめ方は [e2e-iac.md](e2e-iac.md) |
| `claude_model_<役割>`・`codex_model_<役割>`・`codex_effort_<役割>` | `data/role-models.yaml`。選んだAIの分だけ値を持つ（Codex だけのときは Claude の値を求めない） |

`data/template-values.yaml` の書き方は、名前に文字列を書く（常に同じ）か、`- when: {...}` と `value:` の並び（上から順に見て、最初に合うものを使う）である。条件は #32 のルールの `answer` 条件と同じ（`equals`・`in`・`notEquals`）。どの条件にも合わない値は、「最後に `when` のない行を書いてください」というエラーにする。データの書き間違い（知らない項目・知らない質問の id）も、場所を示して `GenerateError` にする。

### 条件の組み合わせ（`all`）（#72）

`when` には、`answer` と `equals`・`in`・`notEquals` のどれか1つの代わりに、`all` を書ける。`all` は `answer` 条件の並び（1つ以上）で、すべてに合うときだけ合う。

```yaml
when: { all: [{ answer: database, equals: d1 }, { answer: auth, notEquals: none }] }
```

- `all` は、`answer`・`equals`・`in`・`notEquals` と同時に書けない。`all` の中に `all` は書けない（入れ子は使えない。単純さを優先した）。空の `all`・知らない質問の id・演算子の誤りは、場所（`all` の何番目か）を示した `GenerateError` にする
- 既存の書き方（`answer` と演算子1つ）はそのまま動く（後方互換）。型は `When = AnswerWhen | AllWhen`
- `parseWhen`・`whenMatches` を通るすべての `when` で使える：`data/template-values.yaml`・`data/env-items.yaml`・`data/knowledge-selection.yaml`・`data/profile-selection.yaml`（`src/versions/profile-selection.ts` も `parseWhen`・`whenMatches` を使う）、`profile.yaml` の `files_when`・`wrangler_when`・`package_json_when`
- 対象外：`profile.yaml` の `packages_when`（旧形式 `{ database: postgresql }`。`src/versions/targets.ts` が独自に判定する）と `data/consistency-rules.yaml`（`all`・`any` に `answer`・`fact` を並べる独自の形）。認証の依存パッケージは、`auth/*` プロファイルの `packages` に置くため、`packages_when` に `all` は要らない

### 役割とモデル（`data/role-models.yaml`）

C-66 の表の初期値を持つ。Claude Code が主の場合の列（別名：`opus`・`sonnet`）と、Codex が主の場合の列（モデル名と推論の強さ）の2つ。統括（`orchestrator`）は会話そのもののモデルのため、Claude Code の分だけ持つ。モデルは変わるので、プロジェクトごとに `.harness/config.yaml` とエージェントの定義の両方で変えられる。

### Codex のモデル名の確かめ方

Codex のモデル名は、設定（`model = "..."`）にそのまま書ける名前でなければならない。`data/role-models.yaml` の値は、手元の Codex（`codex-cli`）のモデルの一覧（`~/.codex/models_cache.json`）で、実際に指定できる名前を確かめて書いている（確かめた日と版はファイルの冒頭のコメントにある）。モデルを入れ替えるときも同じ手順で確かめる。確かめられない場合は、推測で書かずに止めて報告する。

### `compatibility_date` の確かめ方

`wrangler.jsonc` の `compatibility_date` は、テストの道具（`@cloudflare/vitest-pool-workers`）に同梱された実行エンジン（miniflare）が対応する日付**以下**でなければならない（新しすぎると起動しない）。`data/runtimes.yaml` の値は、次の手順で確かめている。

1. `npm view @cloudflare/vitest-pool-workers@<版> dependencies` で、miniflare の版を見る
2. miniflare の版の中の日付（例：`5.YYYYMMDD.0`）が上限になる
3. その日付以下の値を `data/runtimes.yaml` に書く

テストの道具のバージョンを上げるとき（`profile.yaml` の `verified_versions` の更新）に、この日付を見直す。

## F-26 の判定（`judge`）

質問A〜G の回答（未定を含む）から、ASVS のレベル（1・2・3を検討）・有効にする共通仕様・ペネトレーションテストの要否（C-82）を決める。判定は `judge(answers)` が行い、結果は `Judgment`（`asvsLevel`・`pentestRequired`・`pentestReasons`・`undecided`・`enabledRules`）である。

| 質問 | 条件 | レベル・必須 | 有効にするルール |
| --- | --- | --- | --- |
| A 個人情報 | なし以外（扱う） | 2。特に配慮が必要なら3を検討。必須 | C-09・C-19・C-30 |
| B 管理者の機能 | ある | 2。必須 | C-14・C-20・C-30 |
| C 重要な操作 | ある | 2。決済を含めば3を検討。必須 | C-20・C-66 |
| D 共同編集 | する | 影響しない | C-14・C-64 |
| E 組織ごとのデータ分離 | 分ける | 必須（レベルは変えない） | C-14 |
| F リアルタイムの更新 | 必要 | 影響しない | C-77 |
| G 可用性 | 止まると困る（許容できる以外） | 影響しない | C-79・C-41 |

- すべてに当てはまらない場合は、レベル1・ペネトレーションテストは任意
- 条件が重なったら、いちばん高いレベルを採る。必須の理由（`pentestReasons`）は、必須にした条件の分だけ持つ
- `enabledRules` は重複がなく昇順
- **「未定」（回答がない場合も同じ）は、安全側（扱う・ある・する）として判定する**。未定の質問の id は `undecided` に入れる。未定の項目は、要件定義で決める項目として `.harness/config.yaml` に残す。未定のために必須とした理由には「未定のため、安全側として扱う」を付ける。A〜G がすべて未定なら、レベル2・必須になる
- 認証が「なし」のときの B・D は、自動で「ない」に決まるため、未定に入らない
- 「3を検討」は、ASVS レベル3を採るかを検討する意味で、検討の結果はADRに記録する。ADR への記録は利用者の作業であり、ハーネスが自動で作るものではない
- 判定の結果は `.harness/config.yaml` に記録し、要件定義書のひな形（`docs/requirements.md`）にも書き込む（#63。[documents.md](documents.md)）

### 例の差し込み（`{{example:...}}`、#37・F-24）

技術プロファイルの `SKILL.md` に、テストで確かめた良い例・悪い例を、書き写さずに差し込む。

- 書き方：`{{example:<生成したプロジェクトでの出力先のパス>#<範囲の名前>}}`（例：`{{example:backend/src/rules-examples/sql-injection.db.test.ts#parameterized}}`）。コードのファイルの `// #region example:<名前>` 〜 `// #endregion` の範囲だけを切り出す
- 切り出し：範囲の行（region・endregion）を除き、共通の字下げをそろえ、前後の空行を落として、` ```ts ` のコードブロックにする（`expandExamples`、`src/generate/template.ts`）
- 展開の時機：`buildOutputs`（`src/generate/plan.ts`）で、AI 向けの出力とプロファイルの `files`・`files_when` の選択が終わった後に、出力の一覧から探して差し込む。引用先は生成物の出力先のパスのため、**その生成で出るファイルの例だけ**が差し込める。出さない通り（例：DB なしの Drizzle の例）の指示は、生成の誤りとして止める
- D1 と PostgreSQL は、同じ出力先（`backend/src/rules-examples/<名前>.db.test.ts`）に、DB ごとの中身を `files_when` で出す。`SKILL.md` は 1 つの書き方のまま、選んだ DB の例が入る（値による切り替えは使わない）
- エラー（`GenerateError`）：書き方の誤り（パスに `..`・`#` がない）、出力にないパス、範囲がない、同じ名前の範囲が 2 つ、範囲が閉じていない・入れ子
- 差し込んだコードの中の `{{ }}` は展開しない（元のファイルは、`{{名前}}` の置き換えの後のため）。指示は 1 回だけ置き換える
- 対象は、出力の `SKILL.md`（`.claude/skills/`・`.agents/skills/`）だけ。例のファイルは、`backend/src/rules-examples/`・`frontend/src/rules-examples/` に置き、ハーネスが管理する（`isManagedPath`）
- フロントエンドの例（#85）：状態・フォーム（`frontend-state`：`server-state.test.tsx`・`form.test.tsx`）と API 通信（`http-client-axios`：`http-client.test.tsx`）は `frontend/src/rules-examples/` に、ロガー（`logger`：`logger.test.ts`）は `backend/src/rules-examples/` に置く。これらのプロファイルは常に選ばれ、DB・認証によらず出る。フロントエンドの例は jsdom の既存のテスト設定（`frontend` のプロジェクト）で動き、MSW（`frontend/src/test/server.ts`）で通信を差し替える。例が使う部品（`apiClient`・ロガー）は、生成物の既存のコードを使う
- テストの道具の例（#101）：`test-tools` は `frontend/src/rules-examples/async-query.test.tsx` から2つの例を展開する。create では管理対象としてテストも出力し、jsdom の既存の設定で実行する。adopt はプロファイルが当たったときに例を展開した Skill を出し、テストは導入先の既存のものを使う
- 守ること（`test/generate/skill-examples.test.ts`）：未展開の指示が残らない、例のファイルのすべての範囲がどこかの Skill で使われる、悪い例（範囲の名前が `-bad`）は関数名が `Bad` で終わり、例のファイルの中で呼ばれて、「悪い例の問題」のテストがある、Drizzle・Hono・`frontend-state`・`http-client-axios`・`logger` の Skill に「良い例」「悪い例」の見出しがある、悪い例の数だけ「悪い例の問題」のテストがある、共通の Skill「フロントエンド」には例を置かず案内だけがある

### PostgreSQL の例のテスト（`test:db`、#37）

GitHub Actions でも検証用 DB が必要になるため、`workflow_test_db_step`（`data/template-values.yaml`）は `database` が `postgresql` のときだけ `npm run docker:up:test -- --wait db` のステップを返す。それ以外は空文字を返す。`check.yml` は `.env.test` の作成後・`npm run check` の前にこの値を差し込み、検証用 PostgreSQL の healthcheck の成功を待つ（[documents.md](documents.md)）。

`pg` は Workers のテストの中で読めないため、PostgreSQL の例（`*.db.test.ts`）は、既定の設定（`vitest.config.ts`）から外し、Node.js の設定（`vitest.db.config.ts`）で動かす。`package_json_when`（PostgreSQL のとき）で `test:db`・`pretest:db`（`env:check` だけ）・`posttest`（`npm run test:db`）を足し、`npm test` の後に自動で動かす（共通の `check` は変えない）。例のテストは、`.env.test` の `DATABASE_URL` に直接つなぎ、その接続だけの一時的な表（`CREATE TEMP TABLE`）を使う。つなぐ前に、接続先が手元で DB の名前が `_test` で終わることを確かめる。つながらないときは「検証用 DB を起動してください（npm run docker:up:test）」と表示して失敗する。開発用のコンテナの `db` には検証用の DB がないため、コンテナの中での `npm run check` は、検証用のコンテナの中で行う（smoke もそうする）。

## `package.json` の組み立て

`buildPackageJson` が組み立てる。キーの並びは固定で、同じ入力なら同じ中身になる。

- 先頭から：`name`（アプリ名）・`version`（`0.0.0`）・`private`（`true`）・`type`（`module`）・`engines`（`node` は選んだ Node.js の完全な版以上）。続けて、プロファイルの `package_json` と、回答に合う `package_json_when` を深くまとめたもの（`mergePackageJson`。`scripts`・`overrides` など）、`dependencies`、`devDependencies`
- プロファイルの `package_json` に、ハーネスが決める項目（`name`・`version`・`private`・`type`・`engines`・`dependencies`・`devDependencies`）を書くと `GenerateError`
- 入れるのは、実際に選ばれた依存だけ。`packages` と、回答に合う `packages_when`（`wantedPackages`）の和である。たとえば `pg` は PostgreSQL のときだけ入る
- 版は、#33 で選んだ版を**正確な版**で書く（`^`・`~` なし。C-62）。選んだ版にない依存は `GenerateError`
- `dependencies` と `devDependencies` の振り分けは、`profile.yaml` の **`dev_packages`** で決める。`dev_packages` に入っている名前は `devDependencies`、それ以外は `dependencies`。複数のプロファイルが同じ名前を持つ場合は、すべてが `dev_packages` に書いたときだけ `devDependencies` にする。名前は昇順に並べる
- `dev_packages` の検証（`loadProfile`）：名前は、`packages` と、すべての `packages_when` のパッケージの和集合に含まれなければならない。ないとエラー（書き間違いの検出）
- `.node-version`：選んだ Node.js の版（末尾に改行）。`docker-compose.yml` の `image: node:<版>` も同じ版を使う（値 `node_version`）
- ハーネス自身の `package.json` の `files` に `knowledge` を加えた。配布物に知見を入れるため

## 知見の写し

F-18 により、知見は選んだ技術に**関係するものだけ**を写す。

- `selectKnowledge` が、`knowledge/` の `README.md` 以外の `.md` を一覧にする（パスの順）。`data/knowledge-selection.yaml` に条件が書かれたファイル（`<分野>/*` も書ける）は、条件に合うときだけ選ぶ。書かれていないファイルは常に選ぶ（現在は `db/*` を `database` が `none` でないときだけ）
- 写す先は、選んだAIごとの Skill「知見」の `references/`（Claude Code：`.claude/skills/knowledge/references/`、Codex：`.agents/skills/knowledge/references/`）。分野のフォルダは保つ
- `knowledge_index`（Skill「知見」の表）は、写した一覧から作る（分野・ファイル名・各ファイルの最初の見出し）。**写すファイルと表の行は同じ一覧から作る**ので、食い違わない。最初の見出しがないファイルは `GenerateError`
- 知見の写しは、ハーネスが管理するファイルである（F-27）

## `.harness/config.yaml` の形

`buildConfigText` が作る YAML。先頭に説明のコメントがある。`buildProject` が**最後に**作り、管理するファイルの指紋の対象に自分自身は含まれない。

| キー | 中身 |
| --- | --- |
| `harness_version` | ハーネスの `package.json` の `version`（`harnessVersion`） |
| `generated_on` | 生成した日（ローカルの日付、`YYYY-MM-DD`） |
| `mode` | `create` |
| `answers` | 質問の回答（未定・自動で決まった値を含む）。質問の定義の順に並べる |
| `accepted_warnings` | 承知した警告の `id`・`message`・`reason` |
| `judgment` | `asvs_level`・`pentest_required`・`undecided`・`enabled_rules` |
| `versions` | 採用した版（`name`・`version`・`reason`・`surveyed_on`・`latest_stable`・`verified`） |
| `roles` | 役割ごとの `claude.model`・`codex.model`・`codex.effort`（選んだAIの分だけ） |
| `managed_files` | ハーネスが管理するファイルのパス → 指紋（パスの昇順） |

- 指紋（`fingerprint`）は、**改行を LF にそろえた中身の sha256**（16進・小文字）。OS が違っても同じ値になる
- 版の取得に失敗した理由（`fetchFailure`）・環境変数の値は、記録しない

## 管理するファイルとプロジェクトのものの分け方（F-27）

`isManagedPath` が、出力の各ファイルを「ハーネスが管理する」か「プロジェクトのもの」かに分ける。`buildProject` の結果の各ファイルが `managed` を持つ。管理するファイルだけを `managed_files` に指紋として記録する。#35 の `update` は、管理するファイルだけを更新し、プロジェクトのものには触れない。

| 区分 | ファイル |
| --- | --- |
| ハーネスが管理する | `AGENTS.md`・`CLAUDE.md`、Skill（`.claude/skills/`・`.agents/skills/`。知見の写しを含む）、エージェントの定義（`.claude/agents/`・`.codex/agents/`）、AI の権限の設定（`.claude/settings.json`・`.codex/rules/default.rules`）、`.github/ISSUE_TEMPLATE/`・`.github/pull_request_template.md`、`backend/src/rules-examples/`・`frontend/src/rules-examples/`（Skill の例のテスト。#37・#85・#101）、`scripts/env-check.mjs`、`docs/secrets.md`、GitHub を使わない場合の `.githooks/pre-commit`・`scripts/merge-check.mjs`・`docs/issues/_template.md`・`docs/harness-feedback/README.md`（[local-git.md](local-git.md)） |
| プロジェクトのもの | プロファイルの `files`（アプリのコード・`wrangler.jsonc`・`vite.config.ts`・`vitest.config.ts`・`playwright.config.ts`・`eslint.config.mjs` など）、`package.json`、`.node-version`、`docs/tech-stack.md`、`docs/project-rules.md`、`docs/requirements.md`、`docs/design/`（設計書のひな形。C-81）、`docs/adr/`、`docs/testing/`、`.github/workflows/`、`LICENSE`、`prototype/`、`public/` の仮のアイコン、`.harness/config.yaml` |

プロジェクトのものは、利用者が育てる前提のため、指紋を取らない。#56 で PR のテンプレートなどを足すときは、管理するファイルの側に加える。

委譲時の作業場所・状態・承認の手順（[C-66](../requirements/common/workflow.md#c-66)）は、create と adopt で共通の実装の進め方 Skill に置く。`data/template-values.yaml` の `delegated_worker_rule` から、委譲時の手順と、該当する作業でテスト Skill を読む案内や、設計判断の照合で実装の進め方 Skill を読む案内を各エージェントに入れる。管理対象は `harness update` で更新する。adopt 時に同名の既存ファイルを管理外に残した場合は手動で取り込む。

プロジェクト固有のルールの優先条件（[C-80](../requirements/common/workflow.md#c-80)）は、パスに依存しない `project_rules_priority_rule` にまとめる。`AGENTS.md`・実装の進め方 Skill・レビューの共通依頼へ直接差し込み、全8役には `delegated_worker_rule` を通して展開する。文書の参照先 `project_rules_reference` は各ひな形で直接使い、adopt では値を差し替える。

Orca の生存状態（[F-30](../requirements/functional.md#f-30)）では、`live` は生存の証拠であり、承認待ちなどと両立する。`unverifiable` は担当の状態が未確認で、`exited` は終了の確認を表す。正常完了には成果報告を受理する必要がある。共通 Skill の手順はこれらの識別子を前提にせず、Orca からの状態取得を実装しない。

## 承知した警告の ADR

承知した警告があるときだけ、`docs/adr/0001-accepted-warnings.md` を出す（C-35 の書き方）。警告がなければ出さない。項目は次のとおり。

- 見出し・状態（採用）・日付・関係（C-35・F-08）
- 背景：生成前の整合性チェックで警告が見つかり、利用者が承知して続けたこと。警告のルールの `id`・内容・理由・承知した日の表
- 選択肢：回答を変える／リスクを承知して続ける
- 決定：承知して続ける
- 理由：利用者が、内容と理由を確認して承知した
- 影響：理由に書かれたリスクをプロジェクトが引き受ける。解消するときは、このADRを消さずに新しいADRを追加する

警告の内容と理由は、整合性チェックのルールのデータ（`data/consistency-rules.yaml`）から来る。手元の道具の確認の結果（取得の失敗の理由など）は、ここに含めない。ADR はプロジェクトのもの（管理しない）。

## 生成先への移し方（`writeProject`）

生成先は `<作業中のフォルダ>/<アプリ名>`。一時的な場所は、同じフォルダの中の `.<アプリ名>.harness-tmp-<乱数>` である（同じドライブにして、名前の変更で移せるようにする）。

### 手順

1. アプリ名とすべての出力先のパスを確かめる（アプリ名にパスの区切りを含めない。出力先は相対パスで、`..`・絶対パス・`\` を含めない）。誤りがあれば何も作らずに `GenerateError`
2. **書き込みの前に**生成先を確かめる（`inspectTarget`）
3. 一時的な場所を作り、すべてのファイルを書く（フォルダは `mkdir -p`、ファイルは UTF-8）。ファイルの書き込みの間ごとに、中断の要求を確かめる
4. **移動の直前に**、もう一度生成先を確かめる
5. 生成先が空のフォルダなら、`rmdir`（空でなければ失敗する操作）だけで消す。再帰の削除は使わない
6. 生成先を `mkdir`（再帰なし）で作る。すでにあれば `EEXIST` で失敗する
7. 一時的な場所の最上位の各項目を、生成先の中へ `rename` で移す（項目を名前の順に）
8. 最後の項目の移動が成功したら完了。空になった一時的な場所を `rmdir` で消す

### 生成先の確かめ方（AC-1・リンクと競合）

- `lstat`（リンクをたどらない）で確かめる。ない（`ENOENT`）なら「なし」、空のフォルダなら「空」
- **中身のあるフォルダ・同じ名前のファイル・シンボリックリンク・ジャンクション（Windows）は、`GenerateError`**（生成先は消さず、触らない）。リンクの先には生成しない
- `ENOENT` 以外の確認の失敗（`EACCES` など）は、原因をそのまま伝えて止める。「競合」などに言い換えない
- 質問の段階の整合性チェック（ルール10）でも先に止まるが、書く直前と移動の直前にもう一度確かめる。確かめてから書いて移すまでの間に、別のものが置かれることがあるため
- 移動の直前の確かめの後で生成先が作られた場合は、`mkdir` が `EEXIST` で失敗する。このときは**生成先には触らず**、一時的な場所を消して「書いている間に別のものが置かれました」とエラーにする
- 空のフォルダを `rmdir` で消した後、`mkdir` の前に別のものが置かれた場合も、同じく生成先には触らない

`rename` は、生成先が**ない状態**でだけ行う（空のフォルダに対する `rename` は、OS によって上書きされたり失敗したりするため、`mkdir` で自分が作った生成先の中へ項目を移す方式にした）。

### 移動の再試行

Windows では、ウイルス対策ソフトなどの影響で `rename` が一時的に失敗する（`EPERM`・`EBUSY`）ことがある。この2つのコードだけ、待ちを増やしながら最大8回まで試す（50ミリ秒 × 試行の回数）。それ以外のエラー（`EACCES` など）は、1回で諦める。再試行のあいだに、生成先を削除しない。上限を超えたら、後始末してエラーにする。

### 完了の境界

**最後の項目の `rename` が成功した時点を「生成完了」とする**。

- それより前の失敗・中断：後始末（下）をして終わる。生成先にファイルは残らない
- 完了の後：生成先は消さない。空になった一時的な場所を消せなければ「生成は完了しましたが、手で削除してください」と場所を示すエラー（`GenerateError`）にする
- 完了の後に届いた中断の要求は、`interrupted: true` で呼び出し側に伝える。生成先は残す

### 中断（SIGINT）

`create.ts` の `generate` が、`buildProject` の後・`writeProject` の呼び出しの間だけ SIGINT の処理を登録する（終わったら外す）。受けたら `AbortController` で「中断の要求」を立てる。`writeProject` は、各ステップ（確かめ・書き込みの各ファイル・`rmdir`・`mkdir`・各項目の移動の各試行）の前に要求を確かめ、立っていれば `GenerationInterrupted` を投げる。進行中の書き込みが終わるのを待ってから、後始末する。

| 状況 | 動き |
| --- | --- |
| 完了前に中断 | 一時的な場所などを消して、「中断しました。ファイルは作成していません。」・終了コード130 |
| 完了後に中断 | 生成先を残し、「中断の要求を受けましたが、生成は完了しています」・終了コード130 |

### 失敗と中断の後始末（`rollback`）

完了前の失敗・中断では、次の順に消す：**移した項目 → 自分が作った生成先（空のときだけ、`rmdir`）→ 一時的な場所**。元から空のフォルダがあった場合、移動の手順で一度消しているため、後始末の後は「ない」か「空のフォルダ」のどちらかになる（中身は残らない。中身のあるフォルダは、そもそも触らない）。消せなかった場所は、場所を示して `GenerateError` にする（もみ消さない。「手で削除してください」と案内する）。元のエラーは `cause` に残す。

### テストのための窓口

ファイル操作は `FsOps`（`mkdir`・`writeFile`・`lstat`・`readdir`・`rmdir`・`rename`・`rm`・`sleep`）を通す。テストでは一部だけ差し替えて、途中の失敗・競合・再試行・中断を再現する。`runCreate` の `generateFs` から渡せる。`harness create` の実行時は本物のファイル操作を使う。

## 生成の直後の動作確認（#57）

`harness create` の最後（生成の後）に、生成したプロジェクトで動くかを確かめて記録する。実装は `src/verify/` と `src/commands/create.ts` の `afterGenerate`。

| ファイル | 役割 |
| --- | --- |
| `src/verify/runner.ts` | `CommandRunner` と既定の実装（`defaultRunner`）。出力は全部つないで伏せ字にしてから最後の4000字を残す。時間切れ・中断の合図で、子プロセスを子孫まで止める（Windows は `taskkill /T /F`、それ以外はプロセスグループ）。`npmInvocation`：`npm_execpath` が npm-cli.js なら node で実行、なければ Windows は `npm.cmd` をシェル経由、それ以外は `npm` |
| `src/verify/env-files.ts` | `ensureEnvFiles`（`.env.development`・`.env.test` を、無いときだけ、`.env.example` の項目から架空の値で作る）、`readEnvSecrets`・`buildRedactor`（出力の秘密の値を `[REDACTED]` にする） |
| `src/verify/verify.ts` | `verifyProject`：結果は `passed`・`failed`・`skipped`・`interrupted` |
| `src/verify/tech-stack-record.ts` | `appendVerifiedRecord`：`docs/tech-stack.md` の末尾の「## 動作確認」の節（何度でも1つ） |
| `src/verify/messages.ts` | 表示の文言 |

### 流れと終了コード

- 確かめるか：`--verify` なら聞かずに確かめる。対話（端末・`--yes` なし）では `verify_after_generate` を聞く（既定は「いいえ」）。`--yes` だけ・端末でないときは確かめない。この質問の Ctrl+C は、生成物を残して終了コード130（生成前のキャンセルとは別）
- 順序：Docker の確認（DB に関係なく。`docker info`。使えなければ npm を呼ばずに飛ばす。品質チェックのセキュリティのテストが Docker で動くため。#42）→ 環境ファイルの用意 → `npm install` → （PostgreSQL）検証用 DB の起動（`npm run docker:up:test -- --wait db`）→ `npm run check` → （PostgreSQL）`npm run docker:down:test`。`docker:up/down` は node_modules が要るため install の後。install が失敗したら DB は起動しない。停止は起動の前に登録し、成功・失敗・例外・中断のどれでも1回実行する。停止には中断の合図を渡さず、停止用の時間切れ（2分）だけで実行する
- 時間切れ：install・check はそれぞれ10分
- 終了コード：通った・飛ばした・対話で「はい」を選んで失敗は0、`--verify` を付けて失敗は1、中断（SIGINT・SIGTERM）は130。中断しても生成物は残す
- 通ったとき、検証済みより新しい版を採用していれば、C-78 の提案（プロファイルの `verified_versions` の更新）を表示する（何も書き込まない）
- 失敗したとき：失敗した手順・script 名・原因の候補のパッケージ（出力に名前が出たものを先に、次に検証済みより新しい版・未検証の版）・検証済みの版に戻す方法（`package.json` の版の書き換え → `npm install` → `npm run check`、または `version_policy: verified` で作り直す）を表示する

### 出力の扱い

- 出力に出る秘密の値を伏せる：`.env.development`・`.env.test` の4文字以上の値と、URL の中のパスワード。`APP_ENV` の値（development・test）は環境の名前で、出力のあちこちにあるため、対象から除く
- 秘密の項目（名前に PASSWORD・SECRET・TOKEN・KEY・DATABASE_URL・CONNECTION_STRING を含む）に8文字未満の値があるときは、出力を一切保存・表示しない
- 出力から拾う情報（失敗した script 名・原因の候補のパッケージ名）は、`package.json` の scripts のキー、採用した版の一覧の名前と完全に一致するものだけを使う

テスト：`test/verify/`（runner は小さな node の子プロセスで確かめる。固定の短い時間でなく、条件で待つ）、`test/commands/create-verify.test.ts`（偽の runner・偽の Docker）。本物の npm・Docker は使わない。

## Gradle のビルドファイルの生成（#39）

maven のプロファイル（`ecosystem: maven`）が1つでもあるときだけ、`backend/` に Gradle のビルドファイルを出す（`src/generate/gradle.ts`）。Hono だけのときは何も足さず、生成物は変わらない。

| ファイル | 中身 |
| --- | --- |
| `backend/settings.gradle.kts` | `rootProject.name`。`dependencyResolutionManagement` と `pluginManagement` の両方に `mavenCentral()`（プラグインも Maven Central だけから解決する） |
| `backend/gradle/libs.versions.toml` | `[versions]`・`[libraries]`・`[plugins]`。名前（別名）の昇順で、選んだ正確な版を書く。`toml.ts` で文字列をエスケープする |
| `backend/build.gradle.kts` | 中身はプロファイルの `files` のひな形に任せる。ハーネスは `{{gradle_plugins}}`・`{{gradle_dependencies}}`・`{{gradle_check_tasks}}`・`{{java_version}}` を差し込む |

- 別名は、プロファイルの `gradle.aliases`（座標 → 別名）に書く。書かない座標は、artifact 名を小文字にして `.`・`_` を `-` にした名前にする。別名が重なったらエラー
- プロファイルの `gradle:` は、`aliases`・`plugins`・`managed`・`configurations`（依存の種類 → 座標。`implementation(libs.x)` の行になる）・`check_tasks`（`check` に依存させるタスク。`tasks.named("check") { dependsOn(...) }`）を書ける。座標は `packages`・`packages_when`・`managed` にあるものだけ。回答に合わない `packages_when` の座標は、`libs.versions.toml` にも依存の行にも入れない。`ecosystem` が npm のプロファイルに書いたらエラー
- `gradle.plugins`（#40）：プラグインの id → そのプラグインのマーカーの座標（`<id>:<id>.gradle.plugin`）。マーカーは `packages` にも書き、版を調べる（Maven Central にある）。`[libraries]` ではなく `[plugins]` に `別名 = { id = "...", version.ref = "別名" }` の形で出し、`{{gradle_plugins}}` に `alias(libs.plugins.x)` の行を差し込む。別名の既定は id の `.`・`_` を `-` にした名前（`gradle.aliases` にマーカーの座標で書けば変えられる）。マーカーは `configurations` に書けない
- `gradle.managed`（#40）：版を BOM（Spring Boot のプラグインの dependency-management など）が決める依存の座標。`packages` には書かず、版を調べない。`[libraries]` に `module` だけを書き（`version.ref` なし）、`[versions]` に入れない。`packages`（または `packages_when`）と両方に書いたらエラー。`configurations` と `aliases` には書ける
- Java の版（`{{java_version}}`）は、バージョンの調査（[versions.md](versions.md)）で選んだ `java` の大きな版。依存の版は、選んだ版（`VersionResult`）から取る。選んだ版に無い座標・Java の版が無いときはエラー
- `[plugins]` は、`gradle.plugins` があるときだけ中身を出す（なければ空の節）。プラグインのマーカーと実装を Maven Central から解決できるかは、Spring Boot のプロファイルを入れるときに、Gradle の実行で確かめる（#40）
- Gradle Wrapper（`gradlew`）は出さない。maven のプロファイルがあるときだけ、生成する `README.md` に「Gradle の使い方」の節（`templates/project/README-gradle.md`）を足す。`backend/` で `gradle wrapper` を1回実行して `gradlew`（Windows は `gradlew.bat`）を作り、その後 `backend/` で `./gradlew check` を実行する順序。maven のプロファイルが無いときは `README.md` を変えない
- 3つのファイルは、`package.json` と同じく、プロジェクトのもの（利用者が依存や設定を足す）として扱い、管理するファイル（F-27）にしない。`managed_files` には載らない
- テスト：`test/generate/gradle.test.ts`。架空のプロファイル `test/generate/fixtures/jvm-profiles/jvm/example-jvm` を、実際のひな形の一時的な写しに足して使う（`buildProject` の `profileKeys` で選ぶ）

## backend による出し分け（#40）

Spring Boot の構成（#40）を足せるよう、Hono（Workers）のためのものを、`backend` が `hono` のときだけ出す形にした。**Hono の生成結果は1バイトも変わらない**（既存のスナップショットとベースライン（`test/generate/hono-baseline.test.ts`）で確かめる）。Spring Boot の構成は、`backend=spring_boot`（`infra=container`）で選ぶ。

| 出すもの | 条件 |
| --- | --- |
| `backend/src/app.ts`・`config.ts`・`routes/health.ts`・`services/health.service.ts` とそのテスト・`openapi.test.ts` | `backend=hono` |
| `backend/src/index.ts`（DB なしの入口） | `backend=hono` かつ `database=none` |
| `docs/api/openapi.json`・`wrangler.jsonc`・`scripts/db-local.ts` | `backend=hono`（`project.ts`） |
| `docker-compose.yml`（DB で2種類） | `backend=hono`（かつ `database` で選ぶ）。Spring Boot の Docker の開発環境は、デプロイ先の Issue（#43）で扱う |
| `infra/*.tf`（`d1.tf`・`hyperdrive.tf`・`r2.tf` は `database`・`file_upload` も） | `infra=cloudflare` |
| プロファイル `hono`・`structured-logger`（`data/profile-selection.yaml`） | `backend=hono` |
| プロファイル `drizzle`・`auth/*` | 今の条件に、`backend=hono` を `all` で足す |
| `vite-react-router`：`vite.config.ts`・`public/_headers`・`@cloudflare/vite-plugin`・scripts（wrangler の型・Docker の開発環境を使うもの） | `backend=hono`（`files_when`・`packages_when`・`package_json_when`） |
| `typescript-standard`：`tsconfig.json`・scripts・`allowScripts` の `workerd` | `backend=hono` |
| `vitest-playwright`：`@cloudflare/vitest-pool-workers`・`vitest.*.config.ts`・Playwright の設定と E2E・scripts | `backend=hono`（DB の条件は `all` で重ねる） |
| プロファイル `backend-framework/spring-boot`・`build/gradle`・`test-framework/junit-testcontainers`・`logger/slf4j-logback` | `backend=spring_boot` |
| `README.md` | `backend=spring_boot` のときは `project/README-spring.md`（`TEMPLATE_FILES` の `unless`）。Docker の開発環境・wrangler・Hono の記述がなく、`./gradlew bootRun` と `npm run dev` の手順を書く。Gradle の節は今までどおり `addGradleReadme` が足す |
| `docs/tech-stack.md` の Terraform の節 | `infra=cloudflare`（`renderTechStack` の `terraform` の指定） |

#### backend ごとの frontend・quality・test の差分（Issue #40）

3つのプロファイルは、`backend=hono` と `backend=spring_boot` で、次のように分かれる（どちらも `files_when`・`package_json_when`・`packages_when`）。

| プロファイル | `backend=hono` | `backend=spring_boot` |
| --- | --- | --- |
| `vite-react-router` | `vite.config.ts`（`@cloudflare/vite-plugin`）・`public/_headers`・scripts（`dev`・`build`・`types`・`docker:*` など） | `vite.config.ts` は `files/vite.spring.config.ts`（`react()` のみ。`server.proxy`・`preview.proxy` で `/api` を `HARNESS_API_ORIGIN`（既定 `http://localhost:8080`）へ中継。ビルドは `readWorkerConfig` を呼ばない）。scripts は `dev`（`run-local.ts development vite`）・`build`（`vite build`）・`preview`・`predev`（`env:check`）だけ。`docker:*` と Compose は出さない |
| `typescript-standard` | `tsconfig.json`（wrangler の型・`@cloudflare/vitest-pool-workers/types`）・`pretypecheck`・`deps:check`／`dup:check` は `frontend/src backend/src`・`allowScripts` の `workerd` | `tsconfig.json` は `files/tsconfig.spring.json`（`types` は `vite/client`・`node`、`include` は `frontend`・`e2e`・`scripts`・`*.ts`）。`pretypecheck` なし、`deps:check`／`dup:check` は `frontend/src` だけ、`workerd` の許可なし |
| `vitest-playwright` | `@cloudflare/vitest-pool-workers`・DB ごとの `vitest.*.config.ts`・Playwright と E2E・scripts | `vitest.config.ts` は `files/vitest.spring.config.ts`（frontend のプロジェクトのみ。jsdom）。scripts は `test`・`pretest` だけ。E2E（Playwright）は出さない（デプロイ先の Issue（#43）以降）。`@playwright/test` は依存に残る |

- **Docker の開発環境（Compose）は、`spring_boot` では出さない。** デプロイ先の Issue（#43）で扱う。README にも、今は無いことと、手元では `./gradlew bootRun` と `npm run dev` を使うことを書く
- Spring Boot の画面は、`wrangler.jsonc` を持たない。`scripts/run-local.ts` の `development vite` は、`.env.development`（`APP_ENV`）を検証して Vite を起動する。ビルド（`vite build`）は `run-local.ts` を通さず、`vite.config.ts` が `assertNoDevVars`・`clearInheritedEnvironment` を呼ぶ
- 認証（`auth/*`）と `data-access/drizzle` は `backend=hono` のときだけ。Spring Boot で認証が `none`・`undecided` のときは何も出ない
- 共通の Skill・AGENTS.md の、バックエンドの案内（`rule_skills_backend`・`example_skills`・`data_access_*`）は、`backend=spring_boot` のとき Spring Boot の Skill（`backend-spring-boot`）を案内する値に分けた（`data/template-values.yaml`）。そのほかの共通の Skill に残る Hono の説明（エラー応答・`backend/src/rules-examples/` など）は、Spring Boot 用に分ける作業が残っている
- `package_json_when` に移した scripts は、並び順を今のまま保つ（`mergePackageJson` は並べ替えない）。同じ項目に違う値があるとエラーになるため、出し分けるプロファイルでは scripts を丸ごと条件つきの項目に移す
- `backend` や `infra` の回答が無い入力（`buildOutputs` の既定の `answers` など）では、これらの条件に合わない（条件の対象の回答が無ければ合わない）。`--answers` で `backend`・`infra` を省いた場合は、質問の流れが `hono`・`cloudflare` に自動で決める（[questions.md](questions.md)）

### 出力先の `{{java_package_path}}`

プロファイルの `files` の出力先には、`{{java_package_path}}` だけ書ける（Java のソースを `backend/src/main/java/{{java_package_path}}/Application.java` のように、パッケージの階層に置くため）。`profile.ts` の `readFileMap` は、これ以外の `{{名前}}` をエラーにし、パスの形の確認は、例の値（`com/example/app`）に置き換えてから行う。`plan.ts` が `fillDestination` で、アプリ名から決めた値に置き換える。出力先の重なりの確認（プロファイル同士）は置き換える前の文字列で、出力全体の重なりの確認は置き換えた後で行う。

値は `values.ts` が作る：`java_package`（`com.example.<名前>`）と `java_package_path`（`com/example/<名前>`）。`<名前>` は `javaPackageName(appName)`：アプリ名からハイフンを除き、数字で始まれば先頭に `_`、Java の予約語（`true`・`false`・`null`・`goto`・`const`・`_` を含む）になれば末尾に `_` を付ける（JLS 6.1 の慣例。例：`my-app` → `myapp`、`123-app` → `_123app`、`class` → `class_`）。

### Spring Boot のプロファイル（Issue #40）

| プロファイル | 中身 |
| --- | --- |
| `backend-framework/spring-boot`（maven） | `packages` は2つのプラグインのマーカー（`org.springframework.boot`、`io.spring.dependency-management`）。`gradle.plugins` で id と結び、別名は `spring-boot`・`spring-dependency-management`。`gradle.managed` は `spring-boot-starter-webmvc`・`spring-boot-starter-actuator`。ファイル：`backend/build.gradle.kts`・`Application.java`・`health/HealthController.java`（`GET /api/health` → `{"status":"ok","appEnv":…}`）・`application.yaml`（`server.port: 8080`、`app.env: ${APP_ENV:development}`）。`version_ranges.java` は `>=17 <27` |
| `build/gradle`（maven） | 依存なし。Skill（`./gradlew check`、Wrapper の作り方）だけ |
| `test-framework/junit-testcontainers`（maven） | `gradle.managed` は `spring-boot-starter-test`・`spring-boot-starter-webmvc-test`（`@WebMvcTest` を含む。`spring-boot-starter-test` には含まれない）・`spring-boot-testcontainers`・`testcontainers-junit-jupiter`・`testcontainers-postgresql`・`org.postgresql:postgresql`・`junit-platform-launcher`。`check` は `test` に依存。ファイル：`HealthControllerTest`（`@WebMvcTest`）・`ApplicationTests`（`@SpringBootTest`）・`PostgresContainerTest`（Testcontainers で PostgreSQL を起動して JDBC でつなぐ。Docker が要る） |
| `logger/slf4j-logback`（maven） | 依存なし（starter に含まれる）。`logback-spring.xml`（Spring Boot の標準のコンソール） |

- build.gradle.kts は `plugins { java; {{gradle_plugins}} }` の形で、`tasks.withType<JavaCompile> { options.encoding = "UTF-8" }` を含む。依存の版は書かない（BOM が決める）
- 出力先の `{{java_package_path}}` と、ソースの `{{java_package}}` は、アプリ名から決まる（上の「出力先の `{{java_package_path}}`」）。Java のソースは `backend/src/main/java/…`・`backend/src/test/java/…` に出る
- テスト：`test/generate/spring-generation.test.ts`（DB なし・PostgreSQL のスナップショット、Hono・Cloudflare・Docker のファイルが出ないこと、アプリ名 `123-app`・`class` の package 宣言と出力先、版の調査）、`test/checks/spring-rules.test.ts`（整合性チェックの4つの規則）。Gradle の実行（`./gradlew check`）と、生成先の `npm ci`〜`build`、`/api/health` の確認は、自動のテストには入れず、PR に手元で確かめた結果を記録する

## 秘密情報を生成物に入れないこと

秘密情報を、生成するファイルに入れない。仕組みは次のとおり。

- `buildProject` は、`process.env` を読まない。入力は、回答・承知した警告・採用した版・日付だけである
- 版の取得に失敗した理由（`fetchFailure`）は、生成するファイル（`docs/tech-stack.md`・`config.yaml`）に入れない。接続の失敗のメッセージには、環境やプロキシの情報が含まれうるため
- `docs/secrets.md` の表（`data/env-items.yaml`）は、環境変数の**名前と、各環境で何を入れるかの説明**だけを書く。実際の値は書かない。値は `.env`（`.gitignore` の対象）や、各環境のシークレットに置く
- テスト：`process.env` の項目と、取得の失敗の理由に目印を入れて生成し、どのファイルのパスにも中身にも目印が含まれないことを確かめる（`buildProject` と `create` の両方）

## テストと受け入れ条件の対応

| 受け入れ条件・見直し | テスト |
| --- | --- |
| AC-1 | `test/generate/write.test.ts`：中身のあるフォルダ・同じ名前のファイルでエラー（何も書かず、既存の中身が変わらない）、空のフォルダなら生成できる、出力先の外へ出るパスの拒否。`test/commands/create.test.ts`：create から見ても同じ |
| AC-2 | `write.test.ts`：3つ目の書き込みの失敗・最後の書き込みの失敗で、生成先も一時的な場所も残らない。一時的な場所を消せないときは場所を示すエラー。`create.test.ts`：生成の途中の失敗 |
| AC-3 | `test/generate/project.test.ts`：`config.yaml` を YAML として読み、各キーを確かめる。`managed_files` の指紋が実際の sha256 と一致し、プロジェクトのものを含まない。`roles` は選んだAIの分だけ。秘密情報が入らないこと |
| AC-4 | `project.test.ts`：同じ入力で2回組み立てて同じ結果。違うのは `generated_on` だけ。スナップショット（ファイルの一覧と指紋。`__snapshots__/`）。`create.test.ts`：同じ `--answers` で2回生成して同じ結果 |
| R1：移動の安全 | `write.test.ts`：確かめた後に別のファイルが置かれる・生成先がリンク・書いている間にリンクに置き換えられる・`mkdir` の `EEXIST`・`rmdir` だけで消す・再試行（`EPERM`・`EBUSY`）と上限・項目の移動の途中の失敗 |
| R2：中断 | `write.test.ts`：書き込みの途中・移動の再試行の途中・`rmdir` の最中・項目の移動の途中・最後の項目の移動の直後・空になった一時的な場所の `rmdir` の最中に要求を立てる。`create.test.ts`：`process.emit("SIGINT")` による中断。実際の CLI は、子のプロセスで起動して SIGINT を送る（Windows では SIGINT の送信が難しいため飛ばし、プロセス内のテストで代える） |
| R3：`dev_packages` | `test/generate/profile.test.ts`（検証・知らない名前のエラー）、`package-json.test.ts`（振り分け・`pg` は PostgreSQL のときだけ・`^` がない・`engines`） |
| R4：知見は関係するものだけ | `knowledge.test.ts`・`project.test.ts`：DB なしで `db/` の知見が写らず、索引の行もない。索引の行数は写したファイル数と同じ |
| R5：管理するファイルの分類 | `project.test.ts`：`managed_files` のパスの集合が、管理するものの一覧と完全に一致する（足りない・余分の両方を検出） |
| R6：DB なしのときの案内 | `project.test.ts`：Claude だけ・Codex だけ・両方 × DB なし・D1・PostgreSQL の9通りで、実際のひな形から生成し、未定義の値がなく、Skill の案内の参照先が出力に存在する |
| R7：判定 | `judgment.test.ts`：各条件を単独で満たす表、条件の重なり、`enabled_rules` の昇順、未定は安全側 |
| R8：承知した警告の ADR | `project.test.ts`：警告があるときだけ出る、C-35 の項目・警告の id が記録される |
| 値 | `values.test.ts`：DB なし・D1・PostgreSQL で値が変わる、未定義の値はエラー、Codex だけで Claude の値を求めない |
| 例の差し込み（#37） | `template.test.ts`（範囲の切り出し・region の行が残らない・字下げ・範囲なし・2つ・ファイルなし・`..` のエラー・再展開しない）、`example-includes.test.ts`（出力の一覧からの差し込み。D1・PostgreSQL で同じ SKILL.md に DB の例が入る・出力にないパスはエラー）、`skill-examples.test.ts`（4通りで未展開が残らない・すべての範囲が使われる・悪い例の問題のテスト・管理するファイル・`test:db` の出し分け）。例の中身のテストは、生成したプロジェクトの `npm run check`（PostgreSQL は `posttest` の `test:db`）で動く |
| 設計書（C-81） | `documents.test.ts`（AGENTS.md・doc-writer・実装の進め方・`docs/design/overview.md`）、`spec-coverage.test.ts`（C-81・F-24） |
| 配布物 | `scripts/pack-check.ts`：配布物をインストールし、一時的なフォルダに生成して `.harness/config.yaml` と `AGENTS.md` ができることを確かめる（`data/`・`knowledge/` が配布物に入っていることの確認になる）。`test/package.test.ts`：`files` に `knowledge` がある |

テストの値・名前はすべて架空のもの。生成先は一時的なフォルダで、テストの後に消す。

## 関係する Issue と要件

| 区分 | 内容 |
| --- | --- |
| Issue | #34（このIssue）、#31（差し込みとプロファイル）、#32（質問と整合性チェック）、#33（バージョンの調査）、#35（update。`managed_files` を使う）、#55・#56・#57（範囲から分けたもの） |
| 機能要件 | F-18（知見は関係するものだけ）、F-24（`dev_packages`）、F-26（判定）、F-27（管理するファイルの分け方）、F-28（ひな形に条件の分岐を入れない）、F-08（整合性チェック・警告の承知） |
| 共通仕様 | C-35（ADR の書き方）、C-62（版を固定）、C-66（役割とモデル）、C-82（ペネトレーションテスト） |

## 引き継ぎ

- #56（アプリのひな形・`.env.example`）は済み（[skeleton.md](skeleton.md)）。#63：要件定義書のひな形（判定の結果を記録する）・PR のテンプレート（管理するファイルに加える）
- #57：生成の直後の `npm install` と品質チェック
- #55：Git の初期化・リモートリポジトリ・GitHub を使わない場合
- #35：`.harness/config.yaml` の `managed_files`・`harness_version` を使って、更新の差分を取る
