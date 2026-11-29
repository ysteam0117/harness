import type { Ai } from "./adapter.js";
import { isPlainObject, readDataYaml } from "./data.js";
import { GenerateError } from "./errors.js";

const TIERS = ["light", "standard", "top"] as const;
type Tier = (typeof TIERS)[number];
type TierDefault = { tier: Tier };

export type RoleModel = Partial<Record<Ai, TierDefault>>;

const DATA_FILE = "role-models.yaml";
const DATA_PATH = `data/${DATA_FILE}`;
const ORCHESTRATOR = "orchestrator";
const ROLES = [
  "orchestrator",
  "planner",
  "plan_reviewer",
  "implementer",
  "test_writer",
  "code_reviewer",
  "quality_checker",
  "prototyper",
  "doc_writer",
] as const;

let cached: Record<string, RoleModel> | undefined;

function isTier(value: unknown): value is Tier {
  return TIERS.some((tier) => tier === value);
}

function readTier(value: unknown, where: string): TierDefault {
  if (!isPlainObject(value) || Object.keys(value).length !== 1 || !isTier(value["tier"])) {
    throw new GenerateError(
      where + "：tier に light・standard・top のいずれかだけを書いてください",
    );
  }
  return { tier: value["tier"] };
}

/** 同梱データの役割と、許された AI ごとの段の形を検証する。 */
export function parseRoleModels(doc: unknown): Record<string, RoleModel> {
  if (!isPlainObject(doc) || Object.keys(doc).length !== 1 || !isPlainObject(doc["roles"])) {
    throw new GenerateError(DATA_PATH + "：「roles: {役割: ...}」の形で書いてください");
  }
  const roles = doc["roles"];
  for (const role of Object.keys(roles)) {
    if (!ROLES.some((known) => known === role)) {
      throw new GenerateError(DATA_PATH + "：知らない役割 " + role + " があります");
    }
  }

  return Object.fromEntries(
    ROLES.map((role) => {
      const at = DATA_PATH + " の " + role;
      const def = roles[role];
      const ais: readonly Ai[] = role === ORCHESTRATOR ? ["claude"] : ["claude", "codex"];
      if (!isPlainObject(def) || Object.keys(def).some((key) => !ais.some((ai) => ai === key))) {
        throw new GenerateError(at + "：" + ais.join("・") + " の段だけを書いてください");
      }
      return [role, Object.fromEntries(ais.map((ai) => [ai, readTier(def[ai], at + "." + ai)]))];
    }),
  );
}

export function loadRoleModels(): Record<string, RoleModel> {
  return (cached ??= parseRoleModels(readDataYaml(DATA_FILE)));
}

/** 選んだ AI の段だけを生成時の既定として記録する。 */
export function rolesFor(ais: readonly Ai[]): Record<string, RoleModel> {
  const out: Record<string, RoleModel> = {};
  for (const [role, def] of Object.entries(loadRoleModels())) {
    const entry: RoleModel = {};
    if (ais.includes("claude") && def.claude) entry.claude = { ...def.claude };
    if (ais.includes("codex") && def.codex) entry.codex = { ...def.codex };
    if (Object.keys(entry).length > 0) out[role] = entry;
  }
  return out;
}
