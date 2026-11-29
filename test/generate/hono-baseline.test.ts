// #40：Hono の生成結果を、認証・DB・リポジトリの置き場所・ファイルのアップロードの組み合わせごとのベースラインと比較する。
// ベースラインは 2026-10-29 に共通フロントエンドCSSルール（C-06）、2026-11-28 に重い検証の事前確認と停止条件（C-25、#87）を反映した。
// 2026-11-28 に委譲時の作業場所と状態の共有（C-66、#90）を反映した。
// 2026-11-28 に手元の対象検証と全体確認の分担（C-61、#93）を反映した。
// 2026-11-28 にレビューの重大度・終了条件・記録（C-33・C-66、#95）を反映した。
// 2026-11-28 に工程と使用量の記録（C-35・C-66・C-83、#97）を反映した。
// 2026-11-28 に非同期の要素を待つ例（C-25・C-52、#101）を反映した。
// #103 の依存更新後も、この比較では記録当時の Hono と Zod を使う。
// 2026-11-28 に GitHub での Vitest の定期更新の設定と案内（C-62・C-82、#105）を反映した。
// 2026-11-29 に設計判断と回答の照合の案内（C-35・F-27、#109）を反映した。
// 2026-11-29 にプロジェクト固有のルールの優先条件（C-80、#111）を反映した。
// 2026-11-29 に工程ごとの段の選び方と工程表（C-33・C-66・C-80、#113）を反映した。
// 「パス・管理の別・中身の指紋」の一覧の sha256 を fixtures/hono-baseline.json に記録する。
// .harness/config.yaml の harness_version だけは、固定の値に置き換えてから指紋を計算する（baselineFingerprint。ハーネスの版を上げても基準が変わらないようにするため。#84）。
// 値が合わなければ、スナップショットを更新せず、出し分けの条件・scripts の並び・packages の並びを直す。
// （成り立たない組み合わせ（認証ありで DB なし等）は、変更前から生成がエラーになるため、記録に含めない）
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { buildProject } from "../../src/generate/project.js";
import {
  baselineFingerprint,
  cleanupProjectTmp,
  historicalBaselineInput,
} from "./project-helpers.js";

afterEach(cleanupProjectTmp);

const baselineFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/hono-baseline.json",
);
const baseline = JSON.parse(readFileSync(baselineFile, "utf8")) as Record<
  string,
  { files: number; hash: string }
>;

const AUTHS: Record<string, Record<string, unknown>> = {
  default: {},
  none: { auth: "none", idp: undefined },
  app: { auth: "app", idp: undefined },
  oidc: { auth: "oidc", idp: "google" },
  both: { auth: "both", idp: "google" },
};
const DBS: Record<string, Record<string, unknown>> = {
  none: { database: "none" },
  d1: { database: "d1" },
  pg: { database: "postgresql", postgres_provider: "neon" },
};
const REPOS: Record<string, Record<string, unknown>> = {
  github: { repository: "github" },
  local: { repository: "local", visibility: "private", check_location: "local" },
};
const UPLOADS: Record<string, Record<string, unknown>> = {
  nofile: {},
  file: { file_upload: "yes", file_kinds: ["image"] },
};

describe("#40: Hono の生成結果は、記録したベースラインと一致する（組み合わせごとの指紋）", () => {
  const keys = Object.keys(baseline);

  it("記録した組み合わせは、認証・DB・リポジトリ・アップロードの組み合わせのうち、成り立つものすべて", () => {
    expect(keys.length).toBeGreaterThanOrEqual(40);
  });

  it.each(keys)("%s", async (key) => {
    const [auth, db, repo, upload] = key.split("_") as [string, string, string, string];
    const input = await historicalBaselineInput({
      ...AUTHS[auth],
      ...DBS[db],
      ...REPOS[repo],
      ...UPLOADS[upload],
      version_policy: "verified",
    });
    const files = buildProject(input).files;
    const lines = files.map((f) => `${f.managed ? "M" : "P"} ${f.path} ${baselineFingerprint(f)}`);
    expect({
      files: files.length,
      hash: createHash("sha256").update(lines.join("\n")).digest("hex"),
    }).toEqual(baseline[key]);
  });
});
