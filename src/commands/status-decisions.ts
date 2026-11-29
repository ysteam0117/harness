import path from "node:path";
import { codeOf } from "../generate/errors.js";
import type { Answers } from "../questions/answers.js";
import { questionDefinitions } from "../questions/definitions.js";
import type { UpdateFs } from "../update/fs.js";
import { isUtf8Text, readState } from "../update/state.js";

const ADR_DIR = "docs/adr";
const QUESTIONS = ["auth", "file_upload"] as const;
type Question = (typeof QUESTIONS)[number];
const FIELD_LABEL = "ハーネスの回答";
const FIELD = /^- ハーネスの回答：`([a-z_]+)=([^`]*)`$/u;
const UNABLE = "  一部の ADR を確認できません（読めない候補、書式の誤り、または番号の重複）。";

/** 閉じた囲み・コメントを除いた候補の行。閉じていない囲み・ブロックコメントに候補があれば undefined。 */
function decisionFields(lines: string[]): number[] | undefined {
  const fields: number[] = [];
  const source = lines.join("\n");
  // 同じ行のインラインコードに書かれた開始記号は、コメントとして開かない。
  const opening = /<!--|(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)|\\</gu;
  let offset = 0;
  let commentEnd = 0;
  let nextClose = -1;
  let nextField = -1;
  let fence = "";
  let indentedFence = false;
  let fencedField = false;
  for (const [index, line] of lines.entries()) {
    const lineStart = offset;
    const lineEnd = lineStart + line.length;
    offset = lineEnd + 1;
    if (commentEnd > lineEnd) continue;
    let start = Math.max(0, commentEnd - lineStart);

    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
    const marker = match?.[1] ?? "";
    const rest = match?.[2] ?? "";
    if (fence !== "") {
      if (marker.startsWith(fence) && rest.trim() === "") {
        // 字下げした囲みは、リスト項目が終わる位置で途切れることがある。
        if (indentedFence && fencedField) return undefined;
        fence = "";
        fencedField = false;
      } else {
        fencedField ||= line.includes(FIELD_LABEL);
      }
      continue;
    }
    if (start === 0 && marker !== "" && (marker.startsWith("~") || !rest.includes("`"))) {
      fence = marker;
      indentedFence = line.startsWith(" ");
      fencedField = line.includes(FIELD_LABEL);
      continue;
    }

    let visible = "";
    opening.lastIndex = start;
    for (let token = opening.exec(line); token !== null; token = opening.exec(line)) {
      const openingAt = token.index;
      if (token[0] !== "<!--") continue;
      // 短いコメント <!--> と <!---> も、同じ行の閉じとして扱う。
      const searchFrom = lineStart + openingAt + 2;
      if (nextClose < searchFrom) {
        const found = source.indexOf("-->", searchFrom);
        nextClose = found < 0 ? Infinity : found;
      }
      const block = /^ {0,3}$/u.test(line.slice(0, openingAt));
      if (block && nextClose === Infinity) {
        return source.includes(FIELD_LABEL, lineStart + start) ? undefined : fields;
      }
      if (!block && nextClose >= lineEnd) {
        // 複数行のインラインコメントは、Markdown の段落やリストで途中までになることがある。
        if (nextClose !== Infinity) {
          if (nextField < searchFrom) {
            const found = source.indexOf(FIELD_LABEL, searchFrom);
            nextField = found < 0 ? Infinity : found;
          }
          if (nextField < nextClose) return undefined;
        }
        continue;
      }
      visible += line.slice(start, openingAt);
      commentEnd = nextClose + 3;
      start = commentEnd - lineStart;
      opening.lastIndex = start;
    }
    if ((visible + line.slice(start)).includes(FIELD_LABEL)) fields.push(index);
  }
  return fencedField ? undefined : fields;
}

/** どの候補も書式を満たす ADR の答えを返す。確認できない ADR の答えはまとめて除く。 */
function parseDecision(text: string): Map<Question, string> | undefined {
  const lines = text
    .replace(/^\uFEFF/u, "")
    .split(/\r?\n/u)
    .map((line) => line.trimEnd());
  const answers = new Map<Question, string>();
  const fields = decisionFields(lines);
  if (fields === undefined) return undefined;
  if (fields.length === 0) return answers;
  const heading = lines.findIndex((line) => line !== "");
  if (!/^# +\S/u.test(lines[heading] ?? "")) return undefined;
  const start = lines.findIndex((line, index) => index > heading && line !== "");
  if (start < 0) return undefined;
  let end = start;
  while (lines[end]?.startsWith("- ")) end += 1;
  const states = lines.slice(start, end).filter((line) => line.startsWith("- 状態"));
  const state = states.length === 1 ? states[0] : undefined;
  const inactive = state === "- 状態：提案" || /^- 状態：置き換え（\d{4}）$/u.test(state ?? "");
  if (state !== "- 状態：採用" && !inactive) return undefined;

  for (const index of fields) {
    if (index < start || index >= end) return undefined;
    const match = FIELD.exec(lines[index] ?? "");
    const key = QUESTIONS.find((question) => question === match?.[1]);
    const value = match?.[2];
    if (key === undefined || value === undefined || answers.has(key)) return undefined;
    const choices = questionDefinitions.find(({ id }) => id === key)?.options;
    if (value === "undecided" || !choices?.some((choice) => choice.value === value))
      return undefined;
    answers.set(key, value);
  }
  return inactive ? new Map() : answers;
}

async function adrNames(fs: UpdateFs, root: string): Promise<string[]> {
  const docs = path.join(root, "docs");
  const adr = path.join(root, ADR_DIR);
  for (const folder of [docs, adr]) {
    const stat = await fs.lstat(folder);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error("ADR の場所を確認できません");
  }
  return fs.readdir(adr);
}

type Evidence = Map<string, string[]>;

async function survey(fs: UpdateFs, root: string) {
  const evidence: Record<Question, Evidence> = { auth: new Map(), file_upload: new Map() };
  const duplicateIds: string[] = [];
  let names: string[];
  try {
    names = await adrNames(fs, root);
  } catch (error) {
    return { evidence, duplicateIds, incomplete: codeOf(error) !== "ENOENT" };
  }

  const byNumber = new Map<string, string[]>();
  for (const name of names.sort()) {
    const id = /^(\d{4})-.+\.md$/iu.exec(name)?.[1];
    if (id === undefined || id === "0000") continue;
    const files = byNumber.get(id) ?? [];
    files.push(name);
    byNumber.set(id, files);
  }
  let incomplete = false;
  for (const [id, files] of byNumber) {
    const [name, other] = files;
    if (name === undefined) continue;
    if (other !== undefined) {
      duplicateIds.push(id);
      incomplete = true;
      continue;
    }
    try {
      const state = await readState(fs, root, `${ADR_DIR}/${name}`);
      if (state.kind === "absent" || !isUtf8Text(state)) {
        incomplete = true;
        continue;
      }
      const answers = parseDecision(state.text);
      if (answers === undefined) {
        incomplete = true;
        continue;
      }
      for (const [key, value] of answers) {
        const ids = evidence[key].get(value) ?? [];
        ids.push(id);
        evidence[key].set(value, ids);
      }
    } catch {
      // パスや文書に含まれる値を例外から転記せず、ほかの ADR の照合を続ける。
      incomplete = true;
    }
  }
  return { evidence, duplicateIds, incomplete };
}

function comparison(recorded: string | undefined, evidence: Evidence, incomplete: boolean): string {
  if (evidence.size > 1) {
    const entries = [...evidence.keys()]
      .sort()
      .map((value) => `${value}：ADR ${evidence.get(value)?.join("、") ?? ""}`);
    return `採用済み ADR 同士で相違（${entries.join("／")}）。`;
  }
  for (const [value, ids] of evidence) {
    const documents = `ADR ${ids.join("、")}`;
    if (value !== recorded) return `記録と相違（${value}：${documents}）。`;
    return incomplete
      ? `一部を確認できないため未照合（確認できた ${documents}）。`
      : `明示した行だけの一致（${documents}）。`;
  }
  return "明示なしで未照合。";
}

/** 採用済み ADR に記された列挙値を照合する。ファイルを変更せず、自由文は出力しない。 */
export async function decisionStatusLines(
  fs: UpdateFs,
  root: string,
  recorded: Partial<Answers>,
): Promise<string[]> {
  const { evidence, duplicateIds, incomplete } = await survey(fs, root);
  const lines = [
    "設計判断と記録された回答の照合：",
    "  対象は docs/adr/ 直下の 0001〜9999 の番号付き Markdown（0000 は対象外）にある、採用済み ADR の明示項目だけです。",
    "  書式の例：- ハーネスの回答：`auth=oidc`（状態・日付・関係と同じ箇条書き）",
  ];
  if (incomplete) lines.push(UNABLE);
  if (duplicateIds.length > 0) lines.push(`  ADR 番号の重複：${duplicateIds.join("、")}`);
  for (const key of QUESTIONS) {
    const value = recorded[key];
    const label = value === undefined ? "未記録" : value === "undecided" ? "未定" : ` ${value}`;
    const action =
      value === undefined || value === "undecided" ? "決定済みか利用者と確認してください。" : "";
    lines.push(
      `  - ${key}：記録は${label}。${comparison(value, evidence[key], incomplete)}${action}`,
    );
  }
  return lines;
}
