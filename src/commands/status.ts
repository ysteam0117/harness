import { homedir } from "node:os";
import path from "node:path";
import { Command } from "commander";
import semver from "semver";
import { CONFIG_PATH, fingerprint, harnessVersion } from "../generate/config.js";
import { GenerateError, messageOf } from "../generate/errors.js";
import { changesSince, parseChangelog, readBundledChangelog } from "../update/changelog.js";
import { realUpdateFs, type UpdateFs } from "../update/fs.js";
import {
  defaultRunGh,
  fetchLatestVersion,
  readOwnRepository,
  type RunGh,
} from "../update/latest.js";
import { extractBlock } from "../adopt/markers.js";
import { ConfigError, parseConfig, type RecordedConfig } from "../update/read-config.js";
import { readState } from "../update/state.js";
import { reviewRanges, type RangeReview } from "../versions/range-review.js";
import { limitFetchConcurrency } from "../versions/registry.js";
import {
  checkMajorUpdates,
  formatMajorUpdates,
  formatRangeCandidates,
  statusRangeTargets,
  type MajorUpdates,
  type StatusRangeTargets,
} from "../versions/status-review.js";

import { approvalSettingLines } from "./status-approval.js";
import { decisionStatusLines } from "./status-decisions.js";

export interface StatusDeps {
  cwd: string;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  /** gh の実行の差し替え（テスト用）。既定は本物 */
  runGh?: RunGh;
  /** 最新の版を調べる GitHub リポジトリ（持ち主/名前）の差し替え。既定は ysteam0117/harness（環境変数 HARNESS_REPOSITORY で変えられる） */
  repository?: () => string | undefined;
  /** 同梱の CHANGELOG.md の差し替え */
  changelog?: () => string | undefined;
  /** 実行中の CLI のバージョンの差し替え */
  harnessVersion?: () => string;
  /** 標準の利用者設定を調べるホームの差し替え。既定は os.homedir */
  homeDirectory?: () => string;
  /** ファイル操作の差し替え */
  fs?: Partial<UpdateFs>;
  /** npm・Node.js の登録情報の取得の差し替え。既定は globalThis.fetch（.harness/config.yaml が無いフォルダでは使わない） */
  fetch?: typeof fetch;
}

export interface StatusOptions {
  /** --dir：プロジェクトのフォルダ（既定は作業中のフォルダ） */
  dir?: string;
}

/** 管理するファイルの、書き換え・削除の状態（指紋の比較。何も書かない） */
async function inspectManaged(
  fs: UpdateFs,
  root: string,
  recorded: RecordedConfig,
): Promise<{
  modified: string[];
  missing: string[];
  unreadable: string[];
  brokenMarkers: string[];
}> {
  const modified: string[] = [];
  const missing: string[] = [];
  const unreadable: string[] = [];
  const brokenMarkers: string[] = [];
  const marked = new Set(recorded.markedFiles);
  for (const [p, fp] of Object.entries(recorded.managedFiles)) {
    try {
      const state = await readState(fs, root, p);
      if (state.kind === "absent") {
        missing.push(p);
      } else if (marked.has(p)) {
        // 印で囲んだ文書は、印の中の本文の指紋で比べる（印の外の編集は数えない）
        const located = extractBlock(state.text);
        if (located.kind !== "found") brokenMarkers.push(p);
        else if (fingerprint(located.body) !== fp) modified.push(p);
      } else if (fingerprint(state.text) !== fp) {
        modified.push(p);
      }
    } catch (e) {
      if (!(e instanceof GenerateError)) throw e;
      unreadable.push(p);
    }
  }
  return { modified, missing, unreadable, brokenMarkers };
}

/** 登録情報の調査の結果。予期しない例外のときは、その節が undefined */
interface Survey {
  major: MajorUpdates | undefined;
  ranges: StatusRangeTargets | undefined;
  review: RangeReview | undefined;
}

/** 採用した技術の新しい大きな版と、範囲を緩められる候補を調べる（読むだけ。例外にしない） */
async function surveyRegistry(recorded: RecordedConfig, fetchFn: typeof fetch): Promise<Survey> {
  const limit = limitFetchConcurrency();
  const major = checkMajorUpdates(recorded.versions, fetchFn, { limit }).catch(() => undefined);
  const rangesAndReview = (async () => {
    try {
      const ranges = statusRangeTargets(recorded);
      const review =
        ranges.status === "ok" && ranges.targets.length > 0
          ? await reviewRanges(ranges.targets, fetchFn, { limit })
          : undefined;
      return { ranges: ranges as StatusRangeTargets | undefined, review };
    } catch {
      return { ranges: undefined, review: undefined };
    }
  })();
  const [m, r] = await Promise.all([major, rangesAndReview]);
  return { major: m, ranges: r.ranges, review: r.review };
}

function listLines(paths: string[]): string[] {
  return paths.map((p) => `  - ${p}`);
}

/** harness status（F-27）：版、変更点、プロジェクトの状態、回答の照合、Claude Code の承認設定を表示する */
export async function runStatus(
  options: StatusOptions,
  deps: StatusDeps,
): Promise<{ exitCode: number }> {
  const fs: UpdateFs = { ...realUpdateFs, ...deps.fs };
  const installed = (deps.harnessVersion ?? harnessVersion)();

  // 管理記録がなくても、CLI の情報と承認設定の診断を表示する。
  let recorded: RecordedConfig | undefined;
  let root: string | undefined;
  try {
    root = await fs.realpath(path.resolve(deps.cwd, options.dir ?? "."));
  } catch (e) {
    deps.stderr(`エラー: フォルダを開けません（${messageOf(e)}）\n`);
    return { exitCode: 1 };
  }
  try {
    const state = await readState(fs, root, CONFIG_PATH);
    if (state.kind === "file") recorded = parseConfig(state.text);
  } catch (e) {
    if (e instanceof ConfigError || e instanceof GenerateError) {
      deps.stderr(`エラー: ${e.message}\n`);
      return { exitCode: 1 };
    }
    throw e;
  }

  // 各照会で取得できない情報があっても、それぞれの結果を表示して終了コードは0。
  if (recorded !== undefined) deps.stderr("登録情報（npm・Node.js）を確かめています…\n");
  const [latest, survey, approvalLines, decisionLines] = await Promise.all([
    fetchLatestVersion((deps.repository ?? readOwnRepository)(), deps.runGh ?? defaultRunGh),
    recorded === undefined
      ? Promise.resolve(undefined)
      : surveyRegistry(recorded, deps.fetch ?? globalThis.fetch),
    approvalSettingLines(fs, root, deps.homeDirectory ?? homedir),
    recorded === undefined ? [] : decisionStatusLines(fs, root, recorded.answers),
  ]);

  const lines: string[] = [];
  if (recorded !== undefined) lines.push(`プロジェクトのバージョン：${recorded.harnessVersion}`);
  lines.push(`インストール済みのバージョン：${installed}`);
  lines.push(
    latest.ok
      ? `最新のバージョン：${latest.version}`
      : `最新のバージョン：取得できません（${latest.reason}）`,
  );

  const changelogText = (deps.changelog ?? readBundledChangelog)();
  const entries = changelogText === undefined ? undefined : parseChangelog(changelogText);
  lines.push("");
  if (recorded === undefined) {
    lines.push(
      "このフォルダには .harness/config.yaml がありません（生成・導入したプロジェクトでは、管理ファイルや採用した技術の状態も表示します）。",
    );
    if (entries === undefined) lines.push("主な変更点：変更履歴がありません");
    else {
      lines.push("主な変更点（直近の3つ）：");
      for (const e of entries.slice(0, 3))
        lines.push(`  ${e.version}`, ...e.body.split("\n").map((l) => `    ${l}`));
    }
  } else {
    lines.push(`主な変更点（${recorded.harnessVersion} より新しいもの）：`);
    if (entries === undefined) {
      lines[lines.length - 1] = "主な変更点：変更履歴がありません";
    } else {
      const changes = changesSince(entries, recorded.harnessVersion);
      if (changes.length === 0) lines[lines.length - 1] = "主な変更点：変更点はありません";
      for (const c of changes)
        lines.push(`  ${c.version}`, ...c.body.split("\n").map((l) => `    ${l}`));
    }

    const managed = await inspectManaged(fs, root, recorded);
    lines.push("");
    lines.push(`書き換え済みの管理ファイル：${String(managed.modified.length)} 件`);
    lines.push(...listLines(managed.modified));
    if (managed.missing.length > 0) {
      lines.push(`消えている管理ファイル：${String(managed.missing.length)} 件`);
      lines.push(...listLines(managed.missing));
    }
    if (managed.brokenMarkers.length > 0) {
      lines.push(`印が壊れている管理ファイル：${String(managed.brokenMarkers.length)} 件`);
      lines.push(...listLines(managed.brokenMarkers));
    }
    if (managed.unreadable.length > 0) {
      lines.push(
        `確かめられなかった管理ファイル（リンクなど）：${String(managed.unreadable.length)} 件`,
      );
      lines.push(...listLines(managed.unreadable));
    }

    if (survey !== undefined) {
      lines.push("");
      lines.push(...formatMajorUpdates(survey.major, recorded.mode === "adopt"));
      lines.push(...formatRangeCandidates(survey.ranges, survey.review));
    }

    lines.push("", ...decisionLines);

    const newer =
      semver.gt(installed, recorded.harnessVersion) ||
      (latest.ok && semver.gt(latest.version, recorded.harnessVersion));
    if (newer) {
      lines.push("");
      lines.push(
        "新しいバージョンがあります。harness update --dry-run で、何が変わるかを確かめられます。",
      );
    }
  }
  if (latest.ok && semver.gt(latest.version, installed)) {
    const repository = (deps.repository ?? readOwnRepository)();
    lines.push("");
    lines.push(
      repository !== undefined
        ? `インストール済みのハーネスより新しいバージョンがあります。npm install -g github:${repository} で更新できます。`
        : "インストール済みのハーネスより新しいバージョンがあります。",
    );
  }
  lines.push("", ...approvalLines);
  deps.stdout(`${lines.join("\n")}\n`);
  return { exitCode: 0 };
}

export function statusCommand(deps: Partial<StatusDeps> = {}): Command {
  return new Command("status")
    .description(
      "ハーネスのバージョン・主な変更点・設計判断と回答の照合・Claude Code の承認設定を表示する",
    )
    .option("--dir <フォルダ>", "プロジェクトのフォルダ（既定は作業中のフォルダ）")
    .action(async (options: StatusOptions) => {
      const outcome = await runStatus(options, {
        cwd: deps.cwd ?? process.cwd(),
        stdout: deps.stdout ?? ((text) => void process.stdout.write(text)),
        stderr: deps.stderr ?? ((text) => void process.stderr.write(text)),
        ...(deps.runGh ? { runGh: deps.runGh } : {}),
        ...(deps.repository ? { repository: deps.repository } : {}),
        ...(deps.changelog ? { changelog: deps.changelog } : {}),
        ...(deps.harnessVersion ? { harnessVersion: deps.harnessVersion } : {}),
        ...(deps.homeDirectory ? { homeDirectory: deps.homeDirectory } : {}),
        ...(deps.fs ? { fs: deps.fs } : {}),
        ...(deps.fetch ? { fetch: deps.fetch } : {}),
      });
      process.exitCode = outcome.exitCode;
    });
}
