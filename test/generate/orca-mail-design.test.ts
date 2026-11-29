import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

function section(text: string, start: string, end: string) {
  return text.split(start)[1]?.split(end)[0] ?? "";
}

const functional = read("docs/requirements/functional.md");
const design = read("docs/design/orca.md");
const f30 = functional.slice(functional.indexOf("## F-30："));
const communication = section(f30, "### (d)", "### (e)");
const designFlow = section(design, "### 統括の動き", "### 利用量の上限に達したとき");

describe("F-30 #107 Orca の連絡手順", () => {
  it("F-30 #107 AC-1: 統括と担当は Dispatch とメッセージ ID を使ってメールで連絡する", () => {
    for (const text of [communication, designFlow]) {
      for (const phrase of [
        "`send --to dispatch:<id>`",
        "`ask`",
        "`reply --id <message_id>`",
        "`send --type status`",
        "`send --type escalation`",
        "`send --type worker_done`",
        "`--task-id`",
        "`--dispatch-id`",
        "`--outcome`",
        "`worker-read`",
        "`worker-show`",
        "`worker-list`",
      ]) {
        expect(text, phrase).toContain(phrase);
      }
      expect(text).toContain("Orca が割り当てた識別子");
      expect(text).toContain("チャットと端末");
    }
    expect(communication).toContain("`orca` または `orca.exe`");
    expect(section(f30, "### (c)", "### (d)")).toContain("今の作業場所に担当を割り当てる");
  });

  it("F-30 #107 AC-2: 成果の受理前に後続 Task を作らず、統括が受理後に起動する", () => {
    for (const text of [communication, designFlow]) {
      expect(text).toContain("`succeeded` で Orca の Task の依存は解除される");
      expect(text).toContain("受理を要する Task を後続 Task の `--deps` に入れない");
      expect(text).toContain("後続 Task を事前に作らない");
      expect(text).toContain("統括が成果を検証して受理し、必要な利用者の承認を得た後");
      expect(text).toContain("`worker-start --spec`");
      expect(text).toContain("`task-create` の直後に起動する");
    }
    expect(communication).toContain("レビューは最大3回");
    expect(communication).toContain("作業を終えた場合は結果に問題があっても `succeeded`");
    expect(communication).toContain("作業を最後まで遂行できなかった場合は `failed`");
  });

  it("F-30 #107 AC-2: 状態未確認時、拒否・保留時と利用者の承認には別の守りがある", () => {
    for (const text of [communication, designFlow]) {
      for (const phrase of [
        "`stopReason: lost`",
        "`liveness: unverifiable`",
        "状態が確認できない間は送信・停止・やり直し・新規起動を行わず",
        "不確かさを利用者に報告する",
        "利用者が明示して取り消し・放棄を指示した場合は",
        "拒否されたら表示された指示に従うか、利用者に伝える",
        "拒否・保留されても `terminal send` に切り替えない",
        "担当に対する `terminal read` は使わない",
        "ほかの担当の権限・信頼の画面に入力して答えない",
        "失敗として扱わず、利用者にその担当へ直接答えるよう伝える",
        "統括のメールは利用者の承認を表さない",
        "Task または利用者の指示から答えが決まる場合だけ返信する",
        "その他の質問は、先に利用者に確認する",
      ]) {
        expect(text, phrase).toContain(phrase);
      }
    }
    expect(communication).toContain("指示した場合は (d) の「復旧と取り消し」に従う");
    expect(designFlow).toContain("指示した場合は F-30(d) の「復旧と取り消し」に従う");
    expect(communication).toContain("承認を自動で省略しない");
    expect(f30).toContain("統括が検証してから受け取る");
    expect(f30).toContain("担当が編集してよい範囲は、Taskの指示（spec）に書いた範囲に限る");
  });

  it("F-30 #107 AC-2: 宛先の AI がバッチを扱い、再試行と解放は確認してから行う", () => {
    for (const phrase of [
      "ターンを終えて Orca の通知を待つ",
      "宛先の AI 自身",
      "バッチを処理済みにする",
      "次の `check` の前にバッチ全体を処理する",
      "監視処理や定期ポーリングを作らない",
      "人が受信箱を参照するだけの場合は `check --peek`",
      "`--ack` は使わない",
      "利用者の確認と承認は、統括が利用者と直接行う",
      "`orchestration inbox`",
      "処理済みにしない",
      "変更系のコマンドや `check` の応答が失われた場合",
      "CLI が再試行を示した場合に限り",
      "`check` の再試行では同じバッチを取り直す",
      "指定された `--retry-request` の ID",
      "本文や spec のファイルを変えない",
      "新しい ID でやり直さない",
      "`failedStage`",
      "原因が変わらなければやり直さず報告する",
      "前の試行が `lost`／`unverifiable` のままなら再試行せず",
      "`--task <task_id> --retry-of <dispatch_id>`",
      "配置は引き継がれないため、`--worktree` と、別のサーバーを使う場合の `--on` を毎回指定する",
      "`--spec` で別の Task を作らない",
      "同じ再試行の連鎖で起動に3回失敗",
      "`circuit_broken`",
      "新しい Run や Task を作って迂回しない",
      "再起動しても失敗回数をリセットしない",
      "`release_pending` は Orca の再試行を待つ",
      "`release_unknown`",
      "`--retry-request` を付けずに",
      "`terminal close` で代替しない",
      "利用者が明示して取り消し・放棄を指示した場合",
      "`stop_unknown`",
      "停止の証明にはならない",
    ]) {
      expect(communication, phrase).toContain(phrase);
    }
    for (const phrase of [
      "`current` の担当は既定で自動解放",
      "`keepOpenByDefault`",
      "`--keep-open`",
      "`worker-keep-open`",
      "自動解放が始まる前",
      "報告の前でもよい",
      "`worker-release`",
      "`worker-start --terminal`",
      "前の Task が決着",
      "チャットの続きは `send --to dispatch:<id>`",
      "受領表示の Task ID を (e) の進行の記録に残す",
      "置き場所・形式・コミットの扱いは #62",
    ]) {
      expect(communication, phrase).toContain(phrase);
    }
    expect(f30).toContain("Run・Task・Dispatchの識別子");
  });

  it("F-30 #107 AC-2 AC-3: 古い案内と要約を更新し、調査日の範囲を示す", () => {
    for (const old of [
      "今の作業場所に担当の端末を作る",
      "再利用（同じ端末で次の依頼）",
      "応答が失われたときは、同じ操作を`--retry-request`で再実行する",
      "担当を止める・やり直すのは、終了の確認（`exited`）か、完了報告の受理のときだけとする。",
    ]) {
      expect(f30).not.toContain(old);
    }
    for (const old of [
      "質問、返信、修正依頼、次のTaskは、[F-30](../requirements/functional.md#f-30)の(d)に従う。",
      "本書の「統括の動き」。詳細は#62",
      "担当の状態は`live`／`unverifiable`／`exited`に従う。`--retry-request`",
      "停止・やり直しは、`exited`か受理された完了報告のときだけ",
      "止める・やり直すのは、`exited`か受理された完了報告のときだけ",
    ]) {
      expect(design).not.toContain(old);
    }
    const citation = design.split("## 目的")[0] ?? "";
    for (const text of [citation, communication]) {
      expect(text).toContain("2026-11-29");
      expect(text).toContain("1.4.280");
    }
    for (const phrase of [
      "#57・#58",
      "`check --wait`",
      "`--ack`",
      "`worker-retain`",
      "#57・#58 の `--retry-request` による再実行",
      "#57 の停止・再試行の条件と端末の再利用",
      "受理を要する Task を `--deps` でつなぐ手順",
      "調査当時の記述",
    ]) {
      expect(citation).toContain(phrase);
    }
    expect(communication).toContain("メールの手順の確認日（実機の送受信は未実施）");
    expect(f30).toContain("2026-11-03、`orca` 1.4.245");
    const recovery = "明示的な取り消し・放棄と起動失敗の復旧";
    expect(section(f30, "### (e)", "### (f)")).toContain(recovery);
    expect(section(design, "### 利用量の上限に達したとき", "## `.harness/config.yaml`")).toContain(
      recovery,
    );
    expect(section(design, "### #57の前提", "### #58の前提")).toContain(recovery);
    const assumptions58 = section(design, "### #58の前提", "## 未確認の事項");
    expect(assumptions58).toContain("CLI の指示に従う再試行");
    expect(assumptions58).toContain("`unverifiable` では停止や再試行を行わない");
    expect(f30).toContain("Orcaのコマンドを一切呼ばない");
    expect(f30).toContain("Automationは作らない");
  });

  it("F-30 #107 AC-2: タイムアウトと無応答だけでは停止や重複起動をしない", () => {
    const recovery = "明示的な取り消し・放棄と起動失敗の復旧";
    for (const text of [
      section(f30, "### (e)", "### (f)"),
      section(design, "### 利用量の上限に達したとき", "## `.harness/config.yaml`"),
      section(design, "### #57の前提", "### #58の前提"),
    ]) {
      expect(text).toContain("担当を止める・やり直すのは、`exited` か成果の受理のときだけ");
      expect(text).toContain(
        "`unverifiable`・タイムアウト・無応答のときは待つか調べるだけで、止めない・やり直さない・重複して起動しない",
      );
      expect(text).toContain(recovery);
    }
  });

  it("C-08 F-27 F-30 #107 AC-3: 版情報と設計の反映先を変更履歴に記録する", () => {
    const changelog = read("CHANGELOG.md");
    const current = changelog.match(/^## (\d+\.\d+\.\d+)$/m)?.[1];
    expect(current).toBeDefined();
    expect(JSON.parse(read("package.json"))).toMatchObject({ version: current });
    expect(JSON.parse(read("package-lock.json"))).toMatchObject({
      version: current,
      packages: { "": { version: current } },
    });
    const release = changelog.match(/^## 0\.9\.0\n([\s\S]*?)^## /m)?.[1] ?? "";
    for (const phrase of [
      "Orca のメール",
      "受理した後に後続 Task を作って起動する",
      "F-30 と設計書",
      "`harness status`",
      "`harness update`",
      "生成先の指示への反映は #62",
    ]) {
      expect(release).toContain(phrase);
    }
  });
});
