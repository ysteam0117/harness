import { readFileSync } from "node:fs";
import { parse as parseToml } from "smol-toml";
import { expect, it } from "vitest";
import { buildAdoptFiles } from "../../src/adopt/build.js";
import { splitAgentTemplate } from "../../src/generate/frontmatter.js";
import { buildProject } from "../../src/generate/project.js";
import { buildValues } from "../../src/generate/values.js";
import { REAL_AGENTS } from "./helpers.js";
import { completeAnswers, contentOf, projectInput, type OutFile } from "./project-helpers.js";

const read = (file: string): string =>
  readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const oldOrder = "優先順位：利用者の指示 ＞ このファイル ＞ Skill ＞ 知見（Skill「知見」）";
const newOrder =
  "会話や依頼で直接受けた利用者の指示を優先する。プロジェクト固有のルールは、このファイルの『プロジェクト固有のルール』に従って適用する。共通の指示は、このファイル、該当する Skill、知見の順に従う。";
const relayedInstruction = "担当は、統括を通して伝えられた指示を統括の指示として扱う。";
const protectedReference =
  "`AGENTS.md` の「プロジェクト固有のルール」にある『緩和の記録があっても維持する項目』は緩和しない";
const checkLocationSource = "Skill「テスト」の「品質チェック」と `.harness/config.yaml` の回答";
const oldQualityStep = /^1\. Skill「テスト」を読み、テスト環境の構築手順[^\n]+を確認する$/m;
const oldPermission =
  "ハーネスのルールより緩めるルールは、理由をADRに記録し、利用者の承認を得てから";
const fixed = "緩和の記録があっても維持する";
const roleRead = "作業前に `AGENTS.md` の「プロジェクト固有のルール」が示す文書を読む";
const createRead = "`docs/project-rules.md` を作業前に読む";
const adoptRead =
  "`AGENTS.md`・`CLAUDE.md` の印の外にある利用者の文章と、このプロジェクトの既存の文書をプロジェクト固有のルールとして作業前に読む";
const reviewOnly = new Set(["planner", "plan-reviewer", "code-reviewer"]);
const guards = [
  "共通の指示が明示的に委ねている選択",
  "(a) で優先できるのは、共通の指示が委ねている次の5項目に限る",
  "共通の守りを満たしたうえで追加・強化する決まり",
  "手元の対象検証の対象範囲・実行場所・既存の安全なコマンド",
  "プロジェクトで重いと定める検証と各区分の時間上限",
  "利用者が選んだ AI の範囲で工程の担当 AI の向き",
  "最上位が必須でない工程の既定の段",
  "確認日付きの段とモデルの対応",
  "C-66 の最上位必須の下限、C-33 の独立性、読み取り専用、承認・禁止・権限",
  "所定の記録先は create・adopt とも C-35・C-66 に従う",
  "工程記録の置き場所の置き換えは緩和",
  "省く・狭める・代える・後回しにする",
  "MUST の表記にかかわらず緩和",
  "理由を記録した ADR と利用者の承認",
  "統括が委譲時に適用する内容・対象・根拠を明示した場合だけ",
  "維持する項目に触れる既存の緩和は統括も担当も適用しない",
  "操作ごとに必要な利用者の承認と C-75 の禁止",
  "ツールの権限と、読み取り専用を含む担当の編集・実行範囲",
  "秘密情報の実値をコミットされうるファイルや共有記録に書かない",
  "commit・push 前に手元で秘密情報を全範囲確認",
  "対象を絞った確認や CI で代替せず",
  "全体確認は F-16 の選択どおりに行う",
  checkLocationSource,
  "全体確認の場所を変えるときは、利用者が選択を決め直し、統括が回答・管理する指示・実際の検証設定の整合を確かめる",
  "プロジェクト文書や緩和の ADR だけで現行の選択を差し替えない",
  "統括は、受け入れた緩和を所定のルール文書に ADR へのリンクを添えて記録する",
  "create では手元と CI で共通の一つのコマンドを使う",
  "adopt では既存の品質チェックのコマンドと Skill「テスト」の全体確認の範囲に従う",
  "CI が使えないときは必要な全体確認を手元で行う",
  "必須の CI が失敗・未実行または最終候補に対応しないときは、手元の結果で成功扱いせずマージを止める",
  "実装担当はテストや計画にないファイルを変更せず",
  "独立レビューを行い、計画・実装の経緯をレビュー担当に渡さない",
  "失敗を成功として報告しない",
  "F-16 で選んだ全体確認の場所と食い違う",
  "委ねられた選択・追加や強化・緩和のどれに当たるか判断できない",
  "該当する操作を保留する",
] as const;

const cases = [
  {
    name: "create GitHub/ひとり Actions",
    mode: "create",
    repository: "github",
    team_size: "solo",
    check_location: "github_actions",
  },
  {
    name: "create GitHub/チーム 両方",
    mode: "create",
    repository: "github",
    team_size: "team",
    check_location: "both",
  },
  {
    name: "create ローカル/ひとり",
    mode: "create",
    repository: "local",
    team_size: "solo",
    check_location: "local",
  },
  {
    name: "create ローカル/チーム",
    mode: "create",
    repository: "local",
    team_size: "team",
    check_location: "local",
  },
  {
    name: "adopt GitHub",
    mode: "adopt",
    repository: "github",
    team_size: "solo",
    check_location: "github_actions",
  },
  {
    name: "adopt ローカル",
    mode: "adopt",
    repository: "local",
    team_size: "solo",
    check_location: "local",
  },
] as const;

function expectPriority(text: string): void {
  expect(text).toContain(fixed);
  for (const guard of guards) expect(text).toContain(guard);
}

function expectAgent(body: string, role: string): void {
  expectPriority(body);
  expect(body).toContain(roleRead);
  expect(body).toContain("該当する操作を保留した場合は統括へ報告する");
  expect(body).toContain("ツールが実行を許可していても、必要な承認を得るまで操作を保留する");
  expect(body).toContain("拒否された操作を別の手段で回避しない");
  if (role === "implementer") {
    expect(body).toContain(
      "テストを変更しない。テストの誤りを見つけた、または変更が必要だと判断した場合は、実装を止めて、理由を添えて統括に報告する",
    );
    expect(body).toContain(
      "計画にないファイルを変更しない。必要になった場合は、理由を添えて統括に報告する",
    );
  }
  if (role === "code-reviewer") expect(body).toContain("- テスト不足、テストを弱める変更");
  if (reviewOnly.has(role))
    expect(body).toMatch(/シェルのコマンドは[^\n]*読み取りのコマンドにだけ使う/);
  if (role === "quality-checker") {
    const steps = body.split("## 進め方")[1]?.split("\n## ")[0] ?? "";
    expect(steps).toMatch(
      /^1\. [^\n]+プロジェクト固有のルールと確定した計画[^\n]+全体確認の実行場所[^\n]+対象[^\n]+コマンド[^\n]+時間上限[^\n]+結果の保存先/m,
    );
    expect(steps).toContain(checkLocationSource);
    expect(steps).not.toMatch(oldQualityStep);
    expect(steps).toContain("テスト環境の構築手順");
    expect(steps).toContain("使うポートが空いているかを確かめる");
    expect(body).toContain("**ファイルを編集しない**");
    expect(body).toContain(
      "失敗を成功として報告しない。再試行で成功した場合も、初回の失敗を報告する",
    );
    expect(body).toContain("同じ条件で無断で再実行しない");
  }
}

function expectSkills(files: OutFile[], root: string, source: string): void {
  const review = contentOf(files, `${root}/review/SKILL.md`);
  const prompt = review.split("## 計画・コード共通の依頼")[1]?.split("\n## ")[0] ?? "";
  expectPriority(prompt);
  expect(prompt).toContain(source);
  expect(prompt).toMatch(
    /合意済みの判断と参照先[^\n]+プロジェクト文書の場所[^\n]+適用が承認された例外の ADR/,
  );
  expect(prompt).toContain("計画・実装の経緯は渡さない");
  expect(prompt).toContain("ファイルを変更しないでください");
  expect(prompt).toContain("承認の扱い：手元の設定や起動時の指定で利用者の承認を省かない");
  expect(review).toContain("新しい会話（計画や実装の経緯を渡さない）でレビューする");
  expect(review).toContain("別の会社のAIでレビューする");
  expect(review).toContain("テストを弱める変更");
  const process = contentOf(files, `${root}/implementation-process/SKILL.md`);
  expectPriority(process);
  expect(process).toContain(source);
  expect(process).toContain("適用する文書の場所・範囲・承認済みの例外とその根拠");
  expect(process).toContain("レビューの役割には、実装の経緯を渡さない");
  const testing = contentOf(files, `${root}/testing/SKILL.md`);
  expect(testing).toContain("成功を確認できるまでcommit・pushしない");
  expect(testing).toContain("CIの結果で代替しない");
  expect(testing).toContain("同じ条件で無断で再実行しない");
}

it.each(
  cases.flatMap(({ name, ...config }) =>
    [["claude", "codex"], ["claude"], ["codex"]].map((ais) => ({ name, config, ais })),
  ),
)(
  "C-80 C-66 #111 AC-1 AC-2 AC-3 AC-4: $name $ais の統括・担当・共通の依頼へ規則を届ける",
  async ({ config: { mode, ...configuration }, ais }) => {
    const over = {
      ...configuration,
      ais,
      ...(configuration.repository === "local" ? { visibility: "private" } : {}),
    };
    const files =
      mode === "create"
        ? buildProject(await projectInput(over)).files
        : buildAdoptFiles({ answers: await completeAnswers(over) });
    const source = mode === "create" ? createRead : adoptRead;
    const agents = contentOf(files, "AGENTS.md");
    expectPriority(agents);
    expect(agents).toContain(source);
    expect(agents).toContain(newOrder);
    expect(agents).toContain(relayedInstruction);
    expect(agents).toContain(protectedReference);
    expect(agents).not.toContain("C-80 が保護する項目は緩和の対象外");
    expect(agents).toMatch(/仕様の正は[^\n]+食い違う場合は、作業を止めて利用者に確認する/);
    expect(agents).not.toContain(oldOrder);
    expect(agents).not.toContain(oldPermission);
    if (mode === "adopt")
      expect(files.every(({ content }) => !content.includes("docs/project-rules.md"))).toBe(true);
    if (ais.includes("claude")) {
      expect(contentOf(files, "CLAUDE.md")).toMatch(/^@AGENTS\.md$/m);
      expect(JSON.parse(contentOf(files, ".claude/settings.json"))).toEqual(
        JSON.parse(read("templates/ai-settings/claude-settings.json")),
      );
      for (const role of Object.keys(REAL_AGENTS)) {
        const { body, head } = splitAgentTemplate(
          contentOf(files, `.claude/agents/${role}.md`),
          role,
        );
        const tools =
          reviewOnly.has(role) || role === "quality-checker"
            ? "Read, Grep, Glob, Bash"
            : "Read, Grep, Glob, Edit, Write, Bash";
        expect(head["tools"], role).toBe(tools);
        expect(head).not.toHaveProperty("permissionMode");
        expectAgent(body, role);
      }
      expectSkills(files, ".claude/skills", source);
    }
    if (ais.includes("codex")) {
      const rules = contentOf(files, ".codex/rules/default.rules");
      expect(rules).toMatch(/pattern = \["git", "rebase"\], decision = "prompt"/);
      expect(rules).toMatch(/"origin", "main"\],\s*decision = "forbidden"/);
      expect(rules).toMatch(/"\.env\.local"\]\],\s*decision = "forbidden"/);
      for (const [role, codex] of Object.entries(REAL_AGENTS)) {
        const data = parseToml(contentOf(files, `.codex/agents/${codex}.toml`));
        expect(data["sandbox_mode"], role).toBe(
          reviewOnly.has(role) ? "read-only" : "workspace-write",
        );
        expectAgent(String(data["developer_instructions"]), role);
      }
      expectSkills(files, ".agents/skills", source);
    }
    if (mode === "create") {
      const rules = contentOf(files, "docs/project-rules.md");
      expect(rules).toContain(protectedReference);
      expect(rules).not.toContain("C-80 が保護する項目は緩和の対象外");
      expect(rules).not.toContain(
        "ハーネスのMUSTを緩める場合は、理由をADRに記録し、利用者の承認を得てから書く。",
      );
    }
  },
);

it("C-80 C-61 F-21 #111 AC-1 AC-4: 共通値、仕様、F-21 と更新の案内をそろえる", async () => {
  const policy =
    read("docs/requirements/common/workflow.md").split("## C-80：")[1]?.split("\n## C-")[0] ?? "";
  expectPriority(policy);
  expect(policy).toContain(relayedInstruction);
  expect(policy).toContain("`AGENTS.md`・`CLAUDE.md` の印の外に残した利用者の文章");
  expect(policy).not.toContain(
    "| ハーネスより厳しくする | プロジェクト固有のルールとして書いてよい |",
  );
  expect(policy).not.toContain("| ハーネスより緩める | ハーネスのMUSTを緩める場合は");
  const value =
    buildValues({ answers: await completeAnswers() })["project_rules_priority_rule"] ?? "";
  expectPriority(value);
  expect(value).not.toContain("docs/project-rules.md");
  const spec = read("docs/requirements/functional.md");
  expect(spec).toMatch(/^\| 実装の進め方 \|[^\n]+C-80/m);
  expect(spec).toMatch(/^\| レビュー \|[^\n]+C-80/m);
  expect(spec).toContain("C-80 が保護する項目は緩和の対象外");
  expect(spec).not.toContain("緩める場合はADRに記録し、承認を得る（[C-80]");
  expect(read("docs/requirements/README.md")).toMatch(/C-80[^\n]+委ねられた選択[^\n]+緩和/);
  expect(read("docs/design/generation.md")).toContain("project_rules_priority_rule");
  expect(read("docs/design/adopt.md")).toContain(
    "`AGENTS.md`・`CLAUDE.md` の印の外の文章もプロジェクト固有のルールとして扱う",
  );
  expect(read("docs/design/update.md")).toContain("維持する項目に触れる既存の緩和");
  expect(read("CHANGELOG.md")).toMatch(
    /## 0\.11\.0[\s\S]*?維持する項目に触れる既存の緩和[\s\S]*?\.harness-new/,
  );
  expect(read("CHANGELOG.md").split("## 0.11.0")[1]?.split("\n## ")[0]).toContain(
    "既存の `docs/project-rules.md` の緩和欄の説明は、必要に応じて手で新しい文に合わせる。",
  );
  const currentVersion = /^## ([\d.]+)$/m.exec(read("CHANGELOG.md"))?.[1];
  expect(currentVersion).toBeTruthy();
  expect(JSON.parse(read("package.json"))).toMatchObject({ version: currentVersion });
  expect(JSON.parse(read("package-lock.json"))).toMatchObject({
    version: currentVersion,
    packages: { "": { version: currentVersion } },
  });
});
