import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runStatus, statusCommand, type StatusDeps } from "../../src/commands/status.js";
import { realUpdateFs } from "../../src/update/fs.js";
import {
  cleanupRoots,
  editConfig,
  freshProject,
  newRoot,
  snapshot,
  write,
} from "../update/helpers.js";
import { offlineFetch } from "../versions/helpers.js";

afterEach(cleanupRoots);

const title = "設計判断と記録された回答の照合：";
const unable = "一部の ADR を確認できません";
const unchecked = "明示なしで未照合。";
const accepted = "- 状態：採用";
const field = (answer: string): string => `- ハーネスの回答：\`${answer}\``;

function adr(fields: string[] = [], state = accepted, body = "設計上の判断を記録する。"): string {
  return [
    "# 設計判断",
    "",
    state,
    "- 日付：2026-11-29",
    "- 関係：要件",
    ...fields,
    "",
    "## 決定",
    "",
    body,
    "",
  ].join("\n");
}

function setup(cwd: string, fs?: StatusDeps["fs"]) {
  const stdout = vi.fn<(text: string) => void>();
  const stderr = vi.fn<(text: string) => void>();
  const runGh = vi.fn<NonNullable<StatusDeps["runGh"]>>(async () => ({
    code: 0,
    stdout: '{"tagName":"v0.10.0"}',
    stderr: "",
  }));
  const registry = offlineFetch();
  const deps: StatusDeps = {
    cwd,
    stdout,
    stderr,
    repository: () => "example-owner/harness",
    runGh,
    changelog: () => "# 変更履歴\n\n## 0.10.0\n- 状態の確認\n",
    harnessVersion: () => "0.10.0",
    homeDirectory: () => cwd,
    fetch: registry.fn,
    ...(fs === undefined ? {} : { fs }),
  };
  return {
    deps,
    runGh,
    urls: registry.calls,
    stdout: () => stdout.mock.calls.map(([line]) => line).join(""),
    stderr: () => stderr.mock.calls.map(([line]) => line).join(""),
  };
}

async function recordedProject(auth?: string, upload = "undecided"): Promise<string> {
  const dir = await freshProject();
  editConfig(dir, ({ answers }) => {
    delete answers["idp"];
    if (auth === undefined) delete answers["auth"];
    else answers["auth"] = auth;
    answers["file_upload"] = upload;
  });
  return dir;
}

describe("F-27 F-28 #109: 設計判断と記録された回答の照合", () => {
  it("F-27 #109 AC-1 AC-3: --dir の記録だけを使い、未定・未記録と ADR の決定の相違を示す", async () => {
    const cwd = newRoot();
    const dir = await recordedProject(undefined);
    write(
      dir,
      "docs/adr/0001-test.MD",
      "\ufeff" + adr([field("auth=oidc"), field("file_upload=yes")]).replaceAll("\n", "\r\n"),
    );
    write(cwd, "docs/adr/0002-other.md", adr([field("auth=app")]));
    const s = setup(cwd);
    const before = snapshot(dir);
    const previous = process.exitCode;
    try {
      await statusCommand(s.deps).exitOverride().parseAsync(["--dir", dir], { from: "user" });
      expect(process.exitCode).toBe(0);
    } finally {
      process.exitCode = previous;
    }
    const output = s.stdout();
    expect(output).toContain(title);
    expect(output).toContain("0000 は対象外");
    expect(output).toContain(field("auth=oidc"));
    expect(output).toContain("auth：記録は未記録。記録と相違（oidc：ADR 0001）。");
    expect(output).toContain("file_upload：記録は未定。記録と相違（yes：ADR 0001）。");
    expect(output.match(/利用者と確認してください/g)).toHaveLength(2);
    expect(output.indexOf("auth：記録")).toBeLessThan(output.indexOf("file_upload：記録"));
    expect(output).not.toContain("ADR 0002");
    expect(snapshot(dir)).toEqual(before);
  });

  it("F-27 #109 AC-1: 決定済みの記録と異なる回答、重なる同値の証拠、採用済み ADR 同士の相違を区別する", async () => {
    const dir = await recordedProject("app", "no");
    write(dir, "docs/adr/0008-revision.md", adr([field("auth=oidc"), field("file_upload=yes")]));
    write(dir, "docs/adr/0003-agreement.md", adr([field("auth=app"), field("file_upload=yes")]));
    const s = setup(dir);
    expect((await runStatus({}, s.deps)).exitCode).toBe(0);
    expect(s.stdout()).toContain(
      "auth：記録は app。採用済み ADR 同士で相違（app：ADR 0003／oidc：ADR 0008）。",
    );
    expect(s.stdout()).toContain("file_upload：記録は no。記録と相違（yes：ADR 0003、0008）。");
    expect(s.stdout()).not.toContain("一致");
  });

  it.each([
    [
      "自由文のみ",
      "docs/adr/0001-example.md",
      adr([], accepted, "方式は OIDC に変更した。"),
      false,
    ],
    ["半角の状態行", "docs/adr/0002-example.md", adr([field("auth=oidc")], "- 状態: 採用"), true],
    [
      "追記のある状態行",
      "docs/adr/0002-example.md",
      adr([field("auth=oidc")], "- 状態：採用（日付）"),
      true,
    ],
    [
      "状態が無い",
      "docs/adr/0002-example.md",
      adr([field("auth=oidc")]).replace(`${accepted}\n`, ""),
      true,
    ],
    [
      "状態が重複",
      "docs/adr/0002-example.md",
      adr([field("auth=oidc")], `${accepted}\n- 状態：提案`),
      true,
    ],
    [
      "照合行が半角コロン",
      "docs/adr/0002-example.md",
      adr(["- ハーネスの回答: `auth=oidc`"]),
      true,
    ],
    ["別の文書配置", "docs/decisions/0003-example.md", adr([field("auth=oidc")]), false],
    ["提案", "docs/adr/0004-example.md", adr([field("auth=oidc")], "- 状態：提案"), false],
    [
      "置き換え",
      "docs/adr/0005-example.md",
      adr([field("auth=oidc")], "- 状態：置き換え（0006）"),
      false,
    ],
    [
      "本文の例",
      "docs/adr/0006-example.md",
      adr([], accepted, `\`\`\`markdown\n${field("auth=oidc")}\n\`\`\``),
      false,
    ],
    ["0000 の記録", "docs/adr/0000-example.md", adr([field("auth=oidc")]), false],
    ["下の階層", "docs/adr/archive/0007-example.md", adr([field("auth=oidc")]), false],
  ] as const)(
    "F-27 #109 AC-1: %s は決定済みの記録とも未照合",
    async (_label, file, text, incomplete) => {
      const dir = await recordedProject("app");
      write(dir, file, text);
      const s = setup(dir);
      await runStatus({}, s.deps);
      expect(s.stdout()).toContain(`auth：記録は app。${unchecked}`);
      expect(s.stdout()).not.toContain("一致");
      expect(s.stdout().includes(unable)).toBe(incomplete);
    },
  );

  it("F-27 #109 AC-1: 古い明示と新しい自由文が並んだ場合は明示した行だけの一致", async () => {
    const dir = await recordedProject("app");
    write(dir, "docs/adr/0008-free-text.md", adr([], accepted, "新しい認証方式は OIDC。"));
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain("採用済み ADR の明示項目だけ");
    expect(s.stdout()).toContain("auth：記録は app。明示した行だけの一致（ADR 0003）。");
    expect(s.stdout()).not.toContain("ADR 0008");
  });

  it.each([
    ["ひな形のコメントだけを外した ADR", "template"],
    ["YAML のフロントマターがある ADR", "frontmatter"],
    ["先頭に HTML コメントがある ADR", "comment"],
  ] as const)("F-27 #109 AC-1: %s に照合行があると一致を確定しない", async (_label, form) => {
    const dir = await recordedProject("app");
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    const template = await realUpdateFs.readFile(path.join(dir, "docs/adr/0000-template.md"));
    const newDecision = adr([field("auth=oidc")]);
    const candidate = {
      template: template
        .toString("utf8")
        .replace(/^- 状態：.*$/m, accepted)
        .replace(/^<!-- 採用した[^\n]*\n|^-->\n/gm, ""),
      frontmatter: `---\nstatus: accepted\n---\n${newDecision}`,
      comment: `<!-- markdownlint-disable -->\n\n${newDecision}`,
    }[form];
    write(dir, "docs/adr/0008-new.md", candidate);
    const s = setup(dir);
    expect((await runStatus({}, s.deps)).exitCode).toBe(0);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain(
      "auth：記録は app。一部を確認できないため未照合（確認できた ADR 0003）。",
    );
    expect(s.stdout()).not.toMatch(/明示した行だけの一致|oidc：ADR 0008/);
  });

  it("F-27 #109 AC-1: 箇条書きの外でもコードフェンスと HTML コメント内の例は照合行にならない", async () => {
    const dir = await recordedProject("app");
    const body = [
      "~~~markdown",
      "<!-- コメント開始の例",
      field("auth=oidc"),
      "~~~",
      "<!-- 本文のコメント",
      "```",
      field("auth=both"),
      "-->",
      "````markdown",
      "```",
      field("auth=oidc"),
      "````",
    ].join("\n");
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    write(dir, "docs/adr/0008-examples.md", adr([], accepted, body));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).not.toContain(unable);
    expect(s.stdout()).toContain("auth：記録は app。明示した行だけの一致（ADR 0003）。");
  });

  it("F-27 #109 AC-1: インラインコードにあるコメント開始の例の後も箇条書きの外の照合行に気づく", async () => {
    const dir = await recordedProject("app");
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    const body = ["コメントは `<!--` で始まる。", "", field("auth=both")].join("\n");
    write(dir, "docs/adr/0008-new.md", adr([field("auth=oidc")], accepted, body));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain(
      "auth：記録は app。一部を確認できないため未照合（確認できた ADR 0003）。",
    );
    expect(s.stdout()).not.toMatch(/一致|採用済み ADR 同士で相違/);
  });

  it.each([
    field("auth=OIDC"),
    "- ハーネスの回答: `auth=oidc`",
    field("AUTH=OIDC"),
    "- ハーネスの回答 ：`auth=oidc`",
    field("auth＝oidc"),
    field("file-upload=yes"),
  ])("F-27 #109 AC-1: 形式が違う行 %s と同じ項目は相違の根拠にしない", async (malformed) => {
    const dir = await recordedProject("app", "no");
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    write(
      dir,
      "docs/adr/0008-new.md",
      adr([malformed, field("auth=both"), field("file_upload=yes")]),
    );
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain(
      "auth：記録は app。一部を確認できないため未照合（確認できた ADR 0003）。",
    );
    expect(s.stdout()).toContain("file_upload：記録は no。明示なしで未照合。");
    expect(s.stdout()).not.toMatch(/一致|採用済み ADR 同士で相違|ADR 0008/);
  });

  it("F-27 #109 AC-1: 同じ番号と項目の重複を使わず、全項目の一致を保留し、別の ADR の相違は残す", async () => {
    const dir = await recordedProject("app", "no");
    write(
      dir,
      "docs/adr/0001-duplicate-item.md",
      adr([field("auth=app"), field("auth=app"), field("file_upload=no")]),
    );
    write(dir, "docs/adr/0003-one.md", adr([field("file_upload=yes")]));
    write(dir, "docs/adr/0003-two.md", adr([field("file_upload=no")]));
    write(dir, "docs/adr/0004-difference.md", adr([field("auth=oidc")]));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain("ADR 番号の重複：0003");
    expect(s.stdout()).toContain("auth：記録は app。記録と相違（oidc：ADR 0004）。");
    expect(s.stdout()).toContain("file_upload：記録は no。明示なしで未照合。");
    expect(s.stdout()).not.toContain("ADR 0001");
    expect(s.stdout()).not.toContain("一致");
  });

  it.each([
    ["箇条書き内の字下げ", adr([`  ${field("auth=oidc")}`])],
    ["本文の3文字の字下げ", adr([], accepted, `   ${field("auth=oidc")}`)],
    ["アスタリスクの箇条書き", adr([field("auth=oidc").replace(/^-/, "*")])],
    ["引用", adr([`> ${field("auth=oidc")}`])],
    ["プラス記号の箇条書き", adr([field("auth=oidc").replace(/^-/, "+")])],
    ["番号付きの箇条書き", adr([field("auth=oidc").replace(/^-/, "1.")])],
    ["本文の表記", adr([], accepted, "新しいハーネスの回答は auth=oidc。")],
    ["閉じていないコメント", `<!-- markdownlint-disable\n${adr([field("auth=oidc")])}`],
    ["閉じていないコードフェンス", `\`\`\`markdown\n${adr([field("auth=oidc")])}`],
    ["閉じていないひな形のコメント", adr([], accepted, `<!-- 例\n${field("auth=oidc")}`)],
    ["その行で閉じる短いコメント", `<!-->\n${adr([field("auth=oidc")])}`],
    ["その行で閉じるハイフン付きのコメント", `<!--->\n${adr([field("auth=oidc")])}`],
    [
      "閉じを持たない見出し中のコメント記号",
      adr([`> ${field("auth=oidc")}`]).replace("# 設計判断", "# 0008：<!-- の扱い"),
    ],
    [
      "段落を越えたインラインの開始記号",
      adr([], accepted, `説明に <!-- を使う。\n\n${field("auth=oidc")}\n\n-->`),
    ],
    ["コメントの閉じより後の表記", adr([], accepted, `<!-- 本文\n--> ${field("auth=oidc")}`)],
  ] as const)(
    "F-27 #109 AC-1: %s に見つかった照合の候補は一致を保留する",
    async (_label, candidate) => {
      const dir = await recordedProject("app");
      write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
      write(dir, "docs/adr/0008-new.md", candidate);
      const s = setup(dir);
      expect((await runStatus({}, s.deps)).exitCode).toBe(0);
      expect(s.stdout()).toContain(unable);
      expect(s.stdout()).toContain(
        "auth：記録は app。一部を確認できないため未照合（確認できた ADR 0003）。",
      );
      expect(s.stdout()).not.toMatch(/一致|ADR 0008/);
    },
  );

  it("F-27 #109 AC-1: 行の途中で開いた複数行のコメントに照合候補があれば未照合にする", async () => {
    const dir = await recordedProject("app");
    const body = [
      `説明 <!-- ${field("auth=oidc")} --> を続ける。`,
      "説明を <!-- 本文の例",
      `> ${field("auth=both")}`,
      "として示す --> ので確認する。",
    ].join("\n");
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    write(dir, "docs/adr/0008-examples.md", adr([], accepted, body));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain("一部を確認できないため未照合（確認できた ADR 0003）");
    expect(s.stdout()).not.toContain("明示した行だけの一致");
  });

  it("F-27 #109 AC-1: 同じ行で閉じるインラインコメントの例は除外する", async () => {
    const dir = await recordedProject("app");
    const body = `説明 <!-- ${field("auth=oidc")} --> を続ける。`;
    write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
    write(dir, "docs/adr/0008-examples.md", adr([], accepted, body));
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).not.toContain(unable);
    expect(s.stdout()).toContain("明示した行だけの一致（ADR 0003）。");
  });

  it.each([
    [
      "関係欄の行末のコメント",
      adr([field("auth=oidc"), "-->"]).replace("- 関係：要件", "- 関係：要件 <!-- 補足"),
    ],
    ["引用のコメント", adr([], accepted, ["> <!-- 例", field("auth=oidc"), "-->"].join("\n"))],
    [
      "リスト項目内で開いた字下げのある囲み",
      adr([], accepted, ["1. 設計の例", "   ```markdown", field("auth=oidc"), "```"].join("\n")),
    ],
    [
      "字下げのある閉じた囲み",
      adr([], accepted, ["  ~~~markdown", field("auth=oidc"), "  ~~~"].join("\n")),
    ],
  ] as const)(
    "F-27 #109 AC-1: %s が照合候補を隠す場合は未照合にする",
    async (_label, candidate) => {
      const dir = await recordedProject("app");
      write(dir, "docs/adr/0003-previous.md", adr([field("auth=app")]));
      write(dir, "docs/adr/0008-new.md", candidate);
      const s = setup(dir);
      expect((await runStatus({}, s.deps)).exitCode).toBe(0);
      expect(s.stdout()).toContain(unable);
      expect(s.stdout()).toContain("一部を確認できないため未照合（確認できた ADR 0003）");
      expect(s.stdout()).not.toMatch(/明示した行だけの一致|ADR 0008/);
    },
  );

  it("F-27 #109 AC-1 AC-3: ひな形のコメントは照合行にならず、関係の次の行に足した項目は読める", async () => {
    const dir = await freshProject();
    const template = await realUpdateFs.readFile(path.join(dir, "docs/adr/0000-template.md"));
    const adopted = template.toString("utf8").replace(/^- 状態：.*$/m, accepted);
    write(dir, "docs/adr/0002-comment-only.md", adopted);
    const added = adopted.replace(/^- 関係：.*$/m, `$&\n${field("auth=none")}`);
    write(dir, "docs/adr/0004-answer.md", added);
    const s = setup(dir);
    await runStatus({}, s.deps);
    expect(s.stdout()).toContain("記録と相違（none：ADR 0004）。");
    expect(s.stdout()).not.toContain("ADR 0002");
    expect(s.stdout()).not.toContain(unable);
  });

  it("F-27 #109 AC-2: 管理記録の無い場合・壊れた場合・ヘルプで ADR を読まない", async () => {
    const root = newRoot();
    const readdir = vi.fn(realUpdateFs.readdir);
    const lstat = vi.fn(realUpdateFs.lstat);
    write(root, "docs/adr/0001-example.md", adr([field("auth=app")]));
    const s = setup(root, { readdir, lstat });
    expect((await runStatus({}, s.deps)).exitCode).toBe(0);
    write(root, ".harness/config.yaml", "bad: [unfinished\n");
    expect((await runStatus({}, s.deps)).exitCode).toBe(1);
    const help = statusCommand(s.deps)
      .configureOutput({ writeOut: () => undefined })
      .exitOverride();
    await expect(help.parseAsync(["--help"], { from: "user" })).rejects.toMatchObject({
      code: "commander.helpDisplayed",
    });
    expect(s.stdout()).not.toContain(title);
    expect(readdir).not.toHaveBeenCalled();
    expect(lstat.mock.calls.every(([file]) => !file.startsWith(path.join(root, "docs")))).toBe(
      true,
    );
  });

  it.each(["docs", "docs/adr", "docs/adr/0001-link.md"])(
    "F-27 #109 AC-2: %s のリンク先を読まない",
    async (rel) => {
      const dir = newRoot();
      write(
        dir,
        ".harness/config.yaml",
        'harness_version: 0.9.0\ngenerated_on: "2026-11-29"\nanswers: {auth: app}\nversions: []\nmanaged_files: {}\n',
      );
      const target = newRoot();
      write(target, "adr/0001-example.md", adr([field("auth=oidc")]));
      write(target, "0001-example.md", adr([field("auth=oidc")]));
      const link = path.join(dir, rel);
      mkdirSync(path.dirname(link), { recursive: true });
      symlinkSync(target, link, "junction");
      const readFile = vi.fn(realUpdateFs.readFile);
      const readdir = vi.fn(realUpdateFs.readdir);
      const s = setup(dir, { readFile, readdir });
      expect((await runStatus({}, s.deps)).exitCode).toBe(0);
      expect(s.stdout()).toContain(unable);
      expect(s.stdout()).toContain(unchecked);
      expect(s.stdout()).not.toContain("ADR 0001");
      expect(readFile.mock.calls.every(([file]) => !file.startsWith(path.join(dir, "docs")))).toBe(
        true,
      );
      expect(
        readdir.mock.calls.every(
          ([folder]) => folder !== link && !folder.startsWith(link + path.sep),
        ),
      ).toBe(true);
    },
  );

  it("F-27 #109 AC-2: 壊れた候補、未知の値・キーと読み取り失敗は定型文で知らせ、有効な相違は残る", async () => {
    const dir = await recordedProject("app");
    write(
      dir,
      "docs/adr/0001-PRIVATE-FILE.md",
      adr([field("auth=PRIVATE-VALUE"), field("PRIVATE-KEY=yes")], accepted, "PRIVATE-TEXT"),
    );
    writeFileSync(path.join(dir, "docs/adr/0002-invalid-utf8.md"), Buffer.from([0xff, 0xfe]));
    mkdirSync(path.join(dir, "docs/adr/0003-not-a-file.md"));
    write(dir, "docs/adr/0004-read-error.md", adr([field("auth=app")]));
    write(dir, "docs/adr/0005-known.md", adr([field("auth=oidc")]));
    const readFile = vi.fn(async (file: string) => {
      if (file.endsWith("0004-read-error.md")) throw new Error(`PRIVATE-ERROR ${file}`);
      return realUpdateFs.readFile(file);
    });
    const s = setup(dir, { readFile });
    expect((await runStatus({}, s.deps)).exitCode).toBe(0);
    expect(s.stdout()).toContain(unable);
    expect(s.stdout()).toContain("記録と相違（oidc：ADR 0005）。");
    expect(s.stdout() + s.stderr()).not.toMatch(/PRIVATE-|0005-known|0004-read-error/);
    expect(s.stdout() + s.stderr()).not.toContain(dir);
  });

  it("F-27 #109 AC-2: 記録がある状態で ADR が無い場合と列挙の例外を区別する", async () => {
    const dir = await recordedProject("app");
    const s1 = setup(dir, {
      lstat: async (file) => {
        if (file === path.join(dir, "docs", "adr"))
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        return realUpdateFs.lstat(file);
      },
    });
    const s2 = setup(dir, {
      readdir: async () => {
        throw new Error("PRIVATE-ERROR");
      },
    });
    for (const [s, incomplete] of [
      [s1, false],
      [s2, true],
    ] as const) {
      expect((await runStatus({}, s.deps)).exitCode).toBe(0);
      expect(s.stdout()).toContain(unchecked);
      expect(s.stdout().includes(unable)).toBe(incomplete);
      expect(s.stdout() + s.stderr()).not.toContain("PRIVATE-ERROR");
    }
  });

  it("F-27 #109 AC-2 AC-3: ADR を追加しても登録情報と承認設定、もとの CLI の案内、通信と書き込みは変わらない", async () => {
    const dir = await recordedProject("app");
    editConfig(dir, (config) => {
      config["harness_version"] = "0.9.0";
    });
    write(dir, ".claude/settings.local.json", '{"permissions":{"defaultMode":"acceptEdits"}}');
    const s1 = setup(dir);
    await runStatus({}, s1.deps);
    write(dir, "docs/adr/0001-accepted.md", adr([field("auth=app")]));
    const before = snapshot(dir);
    const writeFile = vi.fn(realUpdateFs.writeFile);
    const s2 = setup(dir, { writeFile });
    await runStatus({}, s2.deps);
    expect(s2.stdout()).toContain("明示した行だけの一致（ADR 0001）。");
    expect(s2.stdout()).toContain("acceptEdits");
    const sectionStart = (out: string) => out.indexOf(`\n\n${title}`);
    const sectionEnd = (out: string) => out.indexOf("\n\n新しいバージョンがあります。");
    expect(sectionStart(s2.stdout())).toBeGreaterThan(s2.stdout().indexOf("緩められる候補"));
    expect(sectionEnd(s2.stdout())).toBeGreaterThan(sectionStart(s2.stdout()));
    expect(s2.stdout().slice(0, sectionStart(s2.stdout()))).toBe(
      s1.stdout().slice(0, sectionStart(s1.stdout())),
    );
    expect(s2.stdout().slice(sectionEnd(s2.stdout()))).toBe(
      s1.stdout().slice(sectionEnd(s1.stdout())),
    );
    expect(s2.stderr()).toBe(s1.stderr());
    expect(s2.runGh.mock.calls).toEqual(s1.runGh.mock.calls);
    expect(s1.urls.length).toBeGreaterThan(0);
    const requests = (s: typeof s1) => s.urls.map((call) => JSON.stringify(call)).sort();
    expect(requests(s2)).toEqual(requests(s1));
    expect(writeFile).not.toHaveBeenCalled();
    expect(snapshot(dir)).toEqual(before);
  });

  it.each([
    ["github", "solo"],
    ["github", "team"],
    ["local", "solo"],
    ["local", "team"],
  ] as const)(
    "F-27 #109 AC-3: 実際の create %s/%s の記録を照合する",
    async (repository, team_size) => {
      const location = repository === "local" ? "local" : "both";
      const dir = await freshProject(
        { repository, team_size, check_location: location },
        repository === "local" && team_size === "team" ? ["team-without-remote"] : [],
      );
      write(dir, "docs/adr/0002-example.md", adr([field("auth=app")]));
      const s = setup(dir);
      expect((await runStatus({}, s.deps)).exitCode).toBe(0);
      expect(s.stdout()).toContain("auth：記録は oidc。記録と相違（app：ADR 0002）。");
    },
  );
});
