import { parse as parseToml } from "smol-toml";
import { expect, it } from "vitest";
import { buildAdoptFiles } from "../../src/adopt/build.js";
import { splitAgentTemplate } from "../../src/generate/frontmatter.js";
import { buildProject } from "../../src/generate/project.js";
import { REAL_AGENTS } from "./helpers.js";
import { completeAnswers, contentOf, projectInput, type OutFile } from "./project-helpers.js";

const section = "機能に付随する項目の確認";
const scope = `Skill「実装の進め方」の「${section}」`;
const clarify = "回答の変更と ADR に書く値の確定は、利用者と合意した統括が行う。";
const writeBy = "doc-writer は統括から渡された合意済みの値だけを書く。";
const readOnly = new Set(["planner", "plan-reviewer", "code-reviewer"]);
const readonlyRule =
  "読み取り専用の担当は資料を読む範囲で確認し、書き込みと `harness status` の実行は利用者・統括に任せる。";
const template = "docs/adr/0000-template.md";

function assertRules(files: OutFile[], mode: "create" | "adopt"): void {
  const agents = contentOf(files, "AGENTS.md");
  expect(agents).toMatch(
    /^\| 実装の進め方 \| `implementation-process` \|[^\n]+認証・アップロードの決定の記録や照合/m,
  );
  expect(agents).toContain("決まっていないことは推測で埋めず「未決定」");
  expect(contentOf(files, "CLAUDE.md")).toContain("@AGENTS.md");

  for (const root of [".claude/skills", ".agents/skills"]) {
    const process = contentOf(files, `${root}/implementation-process/SKILL.md`);
    const part = process.split(`### ${section}`)[1]?.split("\n## ")[0] ?? "";
    for (const line of [
      clarify,
      writeBy,
      "`auth` は `none`・`app`・`oidc`・`both`",
      "`file_upload` は `no`・`yes`",
      "- ハーネスの回答：`auth=oidc`",
      "- ハーネスの回答：`file_upload=yes`",
      "空行やコメントを入れない",
      "利用者が `harness status`",
      "決まったら、`.harness/config.yaml`",
      "F-26の判定の見直し",
      "認証を使うときは、利用者とセッションを保存するDBが必要",
    ])
      expect(part).toContain(line);
    if (mode === "adopt") {
      expect(part).toContain("既存の配置・書式で記録する");
      expect(part).toContain("未照合");
      expect(part).toContain("プロジェクト直下の `docs` にある `adr` フォルダ直下");
      expect(part).toContain("ADR の移動やフォルダの新設は利用者が決める");
      expect(part).toContain("状態の行が `- 状態：採用` の形でない ADR は照合されない");
      expect(part).toContain("ADR の書式の変更は利用者が決める");
    } else expect(part).toContain("`docs/adr/` 直下の `0001-名前.md`");

    const review = contentOf(files, `${root}/review/SKILL.md`);
    const prompt = review.split("## 計画・コード共通の依頼")[1]?.split("\n## ")[0] ?? "";
    expect(prompt).toContain(scope);
    expect(prompt).toContain("要件・回答・ADR の記録を照合する");
    expect(prompt).toContain("ファイルを変更しないでください");
    expect(prompt).toContain("必要な承認を得るまで操作を保留する");
    expect(prompt).not.toContain("`harness status` を実行する");
  }

  for (const [role, codexName] of Object.entries(REAL_AGENTS)) {
    const claude = splitAgentTemplate(contentOf(files, `.claude/agents/${role}.md`), role);
    const codex = parseToml(contentOf(files, `.codex/agents/${codexName}.toml`));
    for (const body of [claude.body, String(codex["developer_instructions"])]) {
      expect(body, role).toContain(scope);
      expect(body, role).toContain(clarify);
      expect(body, role).toContain(writeBy);
      expect(body, role).toContain(readonlyRule);
      expect(body, role).toContain("ほかの担当は食い違いを統括に報告する。");
      expect(body, role).toContain(
        "テストの計画・作成・レビュー・検証を担当する場合は、Skill「テスト」を読む。",
      );
      expect(body, role).toContain("拒否された操作を別の手段で回避しない");
      if (role === "doc-writer") {
        expect(body).toMatch(
          /^\| ADR（[^\n]+合意済みの認証・アップロード[^\n]+機能に付随する項目の確認/m,
        );
        expect(body).toContain("**文書だけ**を変更");
      }
    }
    expect(claude.head).not.toHaveProperty("permissionMode");
    if (readOnly.has(role)) {
      expect(claude.head["tools"], role).toBe("Read, Grep, Glob, Bash");
      expect(codex["sandbox_mode"], role).toBe("read-only");
    }
  }
}

it.each([
  ["github", "solo"],
  ["github", "team"],
  ["local", "solo"],
  ["local", "team"],
] as const)(
  "F-27 C-35 #109 AC-3: create %s/%s の両 AI に指示を配り、ひな形は管理外",
  async (repository, team_size) => {
    const { files } = buildProject(
      await projectInput({
        ais: ["claude", "codex"],
        repository,
        team_size,
        ...(repository === "local"
          ? { visibility: "private", check_location: "local" }
          : { check_location: "github_actions" }),
      }),
    );
    assertRules(files, "create");
    const doc = contentOf(files, template);
    expect(doc).toContain("- 状態：提案／採用／置き換え（新しいADRの番号）");
    expect(doc).toContain("状態・日付・関係と同じ箇条書きの中");
    expect(doc).toContain("空行やコメントを入れない");
    expect(doc).toContain("- ハーネスの回答：`auth=oidc`");
    expect(doc).toContain("- ハーネスの回答：`file_upload=yes`");
    expect(files.find(({ path }) => path === template)?.managed).toBe(false);
  },
);

it.each(["github", "local"] as const)(
  "F-27 C-35 #109 AC-3: adopt %s の両 AI に届き、既存の文書配置を保つ",
  async (repository) => {
    const answers = await completeAnswers({
      ais: ["claude", "codex"],
      repository,
      ...(repository === "local" ? { visibility: "private", check_location: "local" } : {}),
    });
    const files = buildAdoptFiles({ answers });
    assertRules(files, "adopt");
    expect(files.some(({ path }) => path.startsWith("docs/adr/"))).toBe(false);
  },
);
