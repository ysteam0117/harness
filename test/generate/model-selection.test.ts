import { readFileSync } from "node:fs";
import { parse as parseToml } from "smol-toml";
import { afterAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { buildAdoptFiles } from "../../src/adopt/build.js";
import { splitAgentTemplate } from "../../src/generate/frontmatter.js";
import { buildProject } from "../../src/generate/project.js";
import * as roleModels from "../../src/generate/roles.js";
import { REAL_AGENTS } from "./helpers.js";
import { cleanupProjectTmp, completeAnswers, contentOf, projectInput } from "./project-helpers.js";

const read = (file: string): string =>
  readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const tiers = {
  orchestrator: "standard",
  planner: "top",
  plan_reviewer: "top",
  test_writer: "standard",
  implementer: "standard",
  quality_checker: "light",
  code_reviewer: "top",
  doc_writer: "light",
  prototyper: "standard",
} as const;

const roleDefaults = (ais: readonly string[]) =>
  Object.fromEntries(
    Object.entries(tiers).flatMap(([role, tier]) => {
      const variants = ais
        .filter((ai) => ai === "claude" || role !== "orchestrator")
        .map((ai) => [ai, { tier }]);
      return variants.length > 0 ? [[role, Object.fromEntries(variants)]] : [];
    }),
  );

const phasePolicy = [
  "Claude Code を第一候補",
  "Codex を第一候補",
  "選んだ段に合う確認済みのモデルを毎回、起動引数で指定する",
  "継承値が選んだ段と同じ場合",
  "上回る・下回る・確認できない場合",
  "利用者が示した `/usage`・`/status`",
  "週次のリセットが近い側",
  "80% 以上",
  "短期・モデル別",
  "リセット時刻を過ぎただけで回復したと扱わない",
  "同じ AI の標準に一段下げ",
  "最上位が必須の工程は段を下げない",
  "共通の引き継ぎ記録と手動交代",
  "元の統括は指示・割り当て・編集を止める",
];

const reviewPolicy = [
  "同じ会話の中での見直し",
  "最上位が必須の場合、段階2は同じ会社の別の最上位",
  "段階3",
  "段階と理由を記録",
  "MCP・フック・永続メモリ",
  "CLAUDE_CODE_EFFORT_LEVEL",
  "結果・対象の版または差分・確認できた実効値",
  "必要な権限や段を確認できない場合は保留",
  "codex exec -s read-only",
  "計画や実装の経緯を渡さない",
  "## Claude Code でレビューする場合",
  "別の会社の成果を読む場合も C-33 の段階2・3の場合も",
  "書き込み・シェル・外部操作が無効",
  "`Bash` を含む `plan-reviewer`・`code-reviewer`",
  "実効の読み取り専用と禁止ツールを確認できた場合だけ",
];

const rolesNotice = "roles は生成時の既定の記録";
const roleRule = "工程とモデルの選び方";
const oldModels =
  /\b(?:opus|sonnet|haiku|fable)\b|\bgpt[- ]6(?:\.\d+)*(?:[- ](?:sol|astra|luna))?\b/i;
const readonlyRoles = new Set(["planner", "plan-reviewer", "code-reviewer"]);

const modes = [
  { mode: "create", repository: "github", team_size: "solo", check_location: "github_actions" },
  { mode: "create", repository: "github", team_size: "team", check_location: "both" },
  { mode: "create", repository: "local", team_size: "solo", check_location: "local" },
  { mode: "create", repository: "local", team_size: "team", check_location: "local" },
  { mode: "adopt", repository: "github", team_size: "solo", check_location: "github_actions" },
  { mode: "adopt", repository: "local", team_size: "solo", check_location: "local" },
] as const;
const aiChoices = [["claude", "codex"], ["claude"], ["codex"]] as const;

afterAll(cleanupProjectTmp);

it("F-20 C-66 #113 AC-1: 同梱の役割データが9役の既定と一致し不正な形を拒む", () => {
  expect(roleModels.loadRoleModels()).toEqual(roleDefaults(["claude", "codex"]));
  const raw = parse(read("data/role-models.yaml")) as {
    roles: Record<string, Record<string, unknown>>;
  };
  for (const change of [
    { planner: { ...raw.roles.planner, claude: { tier: "highest" } } },
    { planner: { ...raw.roles.planner, claude: { tier: "top", model: "example" } } },
    { planner: { claude: { tier: "top" } } },
    { planner: { ...raw.roles.planner, unknown_ai: { tier: "top" } } },
    { orchestrator: { ...raw.roles.orchestrator, codex: { tier: "standard" } } },
    { unknown_role: raw.roles.planner },
  ]) {
    expect(() => roleModels.parseRoleModels({ roles: { ...raw.roles, ...change } })).toThrow();
  }
  const missing = { ...raw.roles };
  delete missing.planner;
  expect(() => roleModels.parseRoleModels({ roles: missing })).toThrow(/planner/);
  expect(() => roleModels.parseRoleModels({ ...raw, unexpected: true })).toThrow();
});

describe.each(aiChoices.map((ais) => ({ ais })))("F-20 C-66 #113 $ais", ({ ais }) => {
  it.each(modes)(
    "AC-1 AC-2 AC-3: $mode $repository $team_size の選んだAIにだけ規則が届く",
    async (entry) => {
      const { mode, ...choices } = entry;
      const answers = {
        ...choices,
        ais: [...ais],
        ...(choices.repository === "local" ? { visibility: "private" } : {}),
      };
      const files =
        mode === "create"
          ? buildProject(await projectInput(answers)).files
          : buildAdoptFiles({ answers: await completeAnswers(answers) });
      if (mode === "create") {
        const config = parse(contentOf(files, ".harness/config.yaml")) as { roles: unknown };
        expect(config.roles).toEqual(roleDefaults(ais));
      }
      const historicalExample =
        "Issue #43（2026-10-01）。各条件3回、同じモデル（Sonnet）、採点はCodex。意味のある差は「平均で2件以上、かつ範囲が重ならない」と事前に決めた。";
      for (const file of files) {
        if (!file.path.endsWith(".md")) continue;
        const content = file.path.endsWith("/knowledge/references/general/pentest-scenario.md")
          ? file.content.replace(historicalExample, "")
          : file.content;
        expect(content, file.path).not.toMatch(oldModels);
      }
      expect(contentOf(files, "AGENTS.md")).toContain(roleRule);
      expect(contentOf(files, "AGENTS.md")).toContain(rolesNotice);
      expect(contentOf(files, "AGENTS.md")).toContain(
        mode === "create" ? "docs/project-rules.md" : "印の外",
      );
      if (ais.some((ai) => ai === "claude")) {
        const doc = contentOf(files, "CLAUDE.md");
        expect(doc).toContain("@AGENTS.md");
        expect(doc).toContain(rolesNotice);
        expect(doc).toContain("C-33 の段階2・3では新しい会話を使い");
        expect(doc).toContain("Skill「レビュー」の「Claude Code でレビューする場合」");
        expect(doc).toContain("`Bash` を含む `plan-reviewer`・`code-reviewer`");
        expect(doc).toContain("実効の読み取り専用と禁止ツールを確認できた場合だけ");
        expect(doc).toContain("確認できなければ起動を保留する");
        expect(doc).not.toMatch(oldModels);
      }
      for (const ai of aiChoices[0]) {
        const chosen = ais.some((selected) => selected === ai);
        const agents = ai === "claude" ? ".claude/agents/" : ".codex/agents/";
        expect(files.filter((file) => file.path.startsWith(agents))).toHaveLength(chosen ? 8 : 0);
        if (!chosen) continue;
        const skill = ai === "claude" ? ".claude/skills" : ".agents/skills";
        for (const phrase of phasePolicy) {
          expect(contentOf(files, `${skill}/implementation-process/SKILL.md`)).toContain(phrase);
        }
        for (const phrase of reviewPolicy) {
          expect(contentOf(files, `${skill}/review/SKILL.md`)).toContain(phrase);
        }
        for (const [slug, name] of Object.entries(REAL_AGENTS)) {
          const file = contentOf(
            files,
            ai === "claude" ? `${agents}${slug}.md` : `${agents}${name}.toml`,
          );
          const agent = ai === "claude" ? splitAgentTemplate(file, slug).head : parseToml(file);
          expect(agent["name"]).toBe(ai === "claude" ? slug : name);
          expect(agent["description"]).toEqual(expect.any(String));
          expect(agent).not.toHaveProperty("model");
          expect(agent).not.toHaveProperty("model_reasoning_effort");
          expect(file).toContain(roleRule);
          expect(file).not.toMatch(oldModels);
          if (ai === "codex") {
            expect(agent["sandbox_mode"]).toBe(
              readonlyRoles.has(slug) ? "read-only" : "workspace-write",
            );
          } else if (readonlyRoles.has(slug)) {
            expect(agent["tools"]).toBe("Read, Grep, Glob, Bash");
          }
        }
      }
      if (mode === "create") {
        const readme = files.find((file) => file.path === "README.md");
        expect(readme).toMatchObject({ managed: false });
        expect(readme?.content).toContain(rolesNotice);
      } else {
        for (const file of [
          "README.md",
          ".github/pull_request_template.md",
          "docs/issues/_template.md",
        ]) {
          expect(files.some(({ path }) => path === file)).toBe(false);
        }
      }
    },
  );
});

it.each([
  {
    situation: "両者の週次枠は使える。Claude は35%・明日、Codex は60%・3日後",
    phrase: "両方に余力があれば週次のリセットが近い側を選ぶ",
  },
  {
    situation: "両者とも余力があり週次リセットも同時",
    phrase: "同時、または比較できなくても必要な余力が確認済みなら工程の向きに戻す",
  },
  {
    situation: "候補Aが80%、Bが79%。新しい重い仕事",
    phrase: "対象枠が 80% 以上の側に新しい重い作業を割り当てず",
  },
  {
    situation: "週次の余力はあるが必要なモデルの短期枠が上限",
    phrase: "短期・モデル別の枠も実行可否の制約として別に見る",
  },
  {
    situation: "片方が古い表示、もう一方が未取得",
    phrase:
      "余力の判断に必要な値が古い・未取得、または両方とも余裕がなければ利用者と待機・続行を決める",
  },
  {
    situation: "両候補とも枠が足りない",
    phrase: "または両方とも余裕がなければ利用者と待機・続行を決める",
  },
  {
    situation: "通常工程で最上位が上限、標準なら要件を満たす",
    phrase:
      "同じ AI の標準に一段下げても受け入れ条件・機能・独立性を満たす場合だけ利用者に提案する",
  },
  {
    situation: "影響大のレビューで最上位の枠が足りない",
    phrase: "最上位が必須の工程は段を下げない",
  },
])("C-66 #113 AC-2: 架空の利用枠「$situation」で使う判断を指示する", ({ phrase }) => {
  expect(read("templates/skills/implementation-process/SKILL.md")).toContain(phrase);
});

it("C-66 C-80 #113 AC-3: 継続指定で品質チェックの向きと段を選べても必須条件を下げない", () => {
  const priority =
    read("data/template-values.yaml")
      .split("project_rules_priority_rule:")[1]
      ?.split("delegated_worker_rule:")[0] ?? "";
  // 架空の例：両方を選んだプロジェクトで、品質チェックを標準の Codex に寄せ、確認日付きの候補を使う。
  expect(tiers.quality_checker).toBe("light");
  expect(priority).toContain(
    "利用者が選んだ AI の範囲で工程の担当 AI の向き、最上位が必須でない工程の既定の段、確認日付きの段とモデルの対応",
  );
  expect(priority).toContain("対応は起動時に利用可否・段・推論レベルを確かめて使う");
  // 同じ指定を、影響大のテスト設計やレビューに適用しても最低限の段や独立性は変わらない。
  expect(priority).toContain(
    "C-66 の最上位必須の下限、C-33 の独立性、読み取り専用、承認・禁止・権限と緩和手続きを変えない",
  );
});

it("C-33 C-66 F-30 #113 AC-4: 現行の文書に旧来の固定モデルや切り替え表が残らない", () => {
  for (const file of [
    "README.md",
    "CLAUDE.md",
    "docs/requirements/common/workflow.md",
    "docs/requirements/functional.md",
    "docs/design/generation.md",
    "docs/design/generator.md",
    "docs/design/orca.md",
    "docs/design/overview.md",
    "docs/design/adopt.md",
    "docs/design/update.md",
    "data/role-models.yaml",
    "templates/CLAUDE.md",
    "templates/AGENTS.md",
    "templates/skills/implementation-process/SKILL.md",
    "templates/skills/review/SKILL.md",
    "templates/project/README.md",
    "templates/project/README-spring.md",
  ]) {
    expect(read(file), file).not.toMatch(oldModels);
    expect(read(file), file).not.toContain("上位のモデルへの切り替え");
  }
  const workflow = read("docs/requirements/common/workflow.md");
  for (const [role, tier] of Object.entries(tiers)) {
    expect(workflow).toMatch(new RegExp(`\\|[^\\n]*\`${role}\`[^\\n]*\`${tier}\``));
  }
  const orca = read("docs/design/orca.md");
  for (const phrase of [
    "orchestration.worker-launch-preferences.v1",
    "--terminal",
    "launch.effective",
  ]) {
    expect(orca).toContain(phrase);
  }
  const release = read("CHANGELOG.md").split("## 0.12.0\n")[1]?.split("\n## ")[0];
  expect(release).toContain("C-76");
  expect(release).toContain("起動時の指定、クライアントの既定、親のモデルの順");
  expect(release).toContain("対話で差分を確認");
  expect(release).toContain("`--yes` では編集済みのファイルを残し");
  expect(release).toContain("`.harness-new`");
  const pkg = JSON.parse(read("package.json")) as { version: string };
  expect(pkg.version).toBe("0.12.0");
  const lock = JSON.parse(read("package-lock.json")) as {
    version: string;
    packages: { "": { version: string } };
  };
  expect([lock.version, lock.packages[""].version]).toEqual(["0.12.0", "0.12.0"]);
});
