import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (file: string): string =>
  readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const oldDescription = "ハーネスのバージョン・主な変更点・Claude Code の承認設定を表示する";
const verification = /設計判断と回答の照合/;

it("F-27 F-28 #109 AC-4: コマンド表と案内を更新し、以前の機能も案内する", () => {
  const readme = read("README.md");
  const requirements = read("docs/requirements/functional.md");
  const overview = read("docs/design/overview.md");
  const design = read("docs/design/update.md");
  for (const [content, row] of [
    [readme, /^\| `harness status`[^\n]+/m],
    [requirements, /^\| `harness status`[^\n]+/m],
    [overview, /^\| `status`[^\n]+/m],
    [design, /^\| AC-5[^\n]+/m],
    [design, /^`harness update` で、生成済み[^\n]+/m],
  ] as const) {
    const line = content.match(row)?.[0] ?? "";
    expect(line).toMatch(verification);
    expect(line).toContain("Claude Code の承認設定");
    expect(line).not.toContain(oldDescription);
  }
  expect(read("src/commands/status.ts")).not.toContain(`.description("${oldDescription}")`);
  expect(readme).toMatch(
    /^管理記録がある場合は[^\n]+設計判断と回答の照合[^\n]+Claude Code の承認設定/m,
  );
  expect(requirements).toMatch(/状態の確認[^\n]+設計判断と回答の照合/);
  expect(requirements).toMatch(/同じインストールのコマンド[^\n]+設計判断と回答の照合/);
  expect(overview).toMatch(/`src\/commands\/` の各コマンド[^\n]+設計判断と回答の照合/);
  expect(design).toMatch(/^\| `src\/commands\/status-decisions.ts`[^\n]+照合/m);
});

it("F-27 C-35 #109 AC-4: ADR の書式・照合範囲・固定文・見直し手順を説明する", () => {
  const readme = read("README.md");
  const section = readme.split("## `harness status` の使い方")[1]?.split("\n## ")[0] ?? "";
  for (const phrase of [
    "- 状態：採用",
    "- ハーネスの回答：`auth=oidc`",
    "- ハーネスの回答：`file_upload=yes`",
    "`0000` は対象外",
    "自由文",
    "未照合",
    "F-26",
    "管理ファイルの再構成",
    "harness update",
    "ファイルには書き込みません",
  ])
    expect(section).toContain(phrase);
  const design =
    read("docs/design/update.md").split("## `harness status`")[1]?.split("\n## ")[0] ?? "";
  for (const phrase of [
    "明示した行だけの一致",
    "明示なしで未照合",
    "記録と相違",
    "採用済み ADR 同士で相違",
    "一部を確認できないため未照合",
    "一部の ADR を確認できません",
    "0000",
    "番号の重複",
    "すべての項目",
    "箇条書きの外",
    "字下げなしの閉じたコードフェンス",
    "行頭から始まる閉じた HTML コメント",
    "「ハーネスの回答」を含む行",
    "閉じていない囲み",
    "その ADR 全体を照合の根拠から外す",
    "複数行にまたがるインラインコメント",
    "字下げして始まる囲み",
    "HTML ブロック内のコードフェンスは既知の限界",
  ])
    expect(design).toContain(phrase);
});

it("C-08 F-27 #109 AC-4: 0.10.0 と既存のプロジェクトへの反映方法をそろえる", () => {
  const release = read("CHANGELOG.md").match(/^## 0\.10\.0\n([\s\S]*?)^## /m)?.[1] ?? "";
  for (const phrase of [
    "harness status",
    "未照合",
    "harness update",
    ".harness-new",
    "管理外",
    "手で反映",
    "既存の ADR",
    "ひな形",
  ])
    expect(release).toContain(phrase);
  const currentRelease = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+)$/m)?.[1];
  expect(currentRelease).toBeDefined();
  expect(JSON.parse(read("package.json"))).toMatchObject({ version: currentRelease });
  expect(JSON.parse(read("package-lock.json"))).toMatchObject({
    version: currentRelease,
    packages: { "": { version: currentRelease } },
  });
});
