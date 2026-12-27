const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Public by design: the database itself decides what this key may do.
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  | string
  | undefined;

const TIMEOUT_MS = 20000;

export type CriterionKey =
  | "technical_execution"
  | "africa_fit"
  | "feasibility"
  | "clarity_of_demo";

export type Team = { id: number; name: string; description: string };

export type TeamScores = Record<CriterionKey, number>;

export type OpenBallot = {
  status: "open";
  role: "judge" | "audience";
  teams: Team[];
  scores: (TeamScores & { team_id: number })[];
  favourite_team_id: number | null;
};

/** Why a voter can't vote right now. */
export type VotingBlock =
  | "code_not_recognised"
  | "not_open"
  | "closed"
  | "published";

export type SaveResult =
  | { status: "saved" | "wrong_role" | "unknown_team" | VotingBlock }
  | { status: "invalid_scores"; fields: CriterionKey[] };

export type JudgeSession = {
  status: "signed_in";
  code: string;
  name: string;
  /** Missing until supabase/hackathon_admin.sql has been run. */
  role?: "judge" | "admin";
};

export type AdminOverview = {
  status: "ok";
  state: "not_open" | "open" | "closed" | "published";
  teams: Team[];
  /** `ready` means they have replaced their temporary password. */
  judges: { name: string; ready: boolean; scored: number }[];
  audience: { voted: number; codes: number };
};

export type AdminAction =
  | { action: "open" | "close" | "publish" }
  | { action: "add_team"; name: string; description: string }
  | { action: "remove_team"; teamId: number }
  | { action: "reset_judge"; name: string };

export type AdminResult =
  | {
      status: "done";
      judge?: string;
      user_id?: string;
      temporary_password?: string;
    }
  | { status: "refused"; message: string }
  | { status: "not_signed_in" };

/** Why a judge can't sign in or change their password. */
export type LoginBlock =
  | "login_not_recognised"
  | "locked"
  | "password_length"
  | "password_not_new";

export type LoginResult =
  | JudgeSession
  | { status: "must_change_password" | LoginBlock };

export type HackathonResults = {
  ranking: { team: string; score: number; rank: number }[];
  peoples_choice: string[];
};

/** The request may not have reached the database, so nothing can be assumed saved. */
export class VotingConnectionError extends Error {
  name = "VotingConnectionError";
}

export const isVotingConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

async function call<T>(name: string, body: object = {}): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    throw new VotingConnectionError("Voting is not configured.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`${name} failed with status ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error("Voting request failed", error);
    throw new VotingConnectionError("The voting service could not be reached.");
  } finally {
    clearTimeout(timer);
  }
}

/** The returned code opens the judge's ballot. Signing in again replaces it. */
export function signInJudge(
  userId: string,
  password: string,
): Promise<LoginResult> {
  return call("hackathon_judge_login", {
    p_user_id: userId,
    p_password: password,
  });
}

export function changeJudgePassword(
  userId: string,
  password: string,
  newPassword: string,
): Promise<LoginResult> {
  return call("hackathon_judge_change_password", {
    p_user_id: userId,
    p_password: password,
    p_new_password: newPassword,
  });
}

export function loadAdminOverview(
  code: string,
): Promise<AdminOverview | { status: "not_signed_in" }> {
  return call("hackathon_admin_overview", { p_code: code });
}

export function runAdminAction(
  code: string,
  action: AdminAction,
): Promise<AdminResult> {
  return call("hackathon_admin_action", {
    p_code: code,
    p_action: action.action,
    p_name: "name" in action ? action.name : null,
    p_description: "description" in action ? action.description : null,
    p_team_id: "teamId" in action ? action.teamId : null,
  });
}

export function loadBallot(
  code: string,
): Promise<OpenBallot | { status: VotingBlock }> {
  return call("hackathon_ballot", { p_code: code });
}

export function submitScores(
  code: string,
  teamId: number,
  scores: TeamScores,
): Promise<SaveResult> {
  return call("hackathon_submit_scores", {
    p_code: code,
    p_team_id: teamId,
    p_technical_execution: scores.technical_execution,
    p_africa_fit: scores.africa_fit,
    p_feasibility: scores.feasibility,
    p_clarity_of_demo: scores.clarity_of_demo,
  });
}

export function submitFavourite(
  code: string,
  teamId: number,
): Promise<SaveResult> {
  return call("hackathon_submit_favourite", {
    p_code: code,
    p_team_id: teamId,
  });
}

/** Null until organisers publish. */
export function fetchResults(): Promise<HackathonResults | null> {
  return call("hackathon_results");
}
