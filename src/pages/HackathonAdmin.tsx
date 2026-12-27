import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Footer from "../components/Footer";
import HeroSection from "../components/HeroSection";
import JudgeSignIn from "../components/JudgeSignIn";
import {
  AdminAction,
  AdminOverview,
  isVotingConfigured,
  JudgeSession,
  loadAdminOverview,
  runAdminAction,
} from "../services/hackathonVoting";

const STATE_LABELS: Record<AdminOverview["state"], string> = {
  not_open: "Voting has not opened yet",
  open: "Voting is open",
  closed: "Voting is closed",
  published: "The results are published",
};

const SIGNED_OUT =
  "You are no longer signed in here, because you signed in somewhere else or your password was reset. Sign out below, then sign in again.";
const NOT_REACHED =
  "We couldn't confirm that with the voting service. Check your connection, press Refresh to see the current state, then try again if needed.";

type Area = "voting" | "judges" | "teams";

const ACTION_AREAS: Record<AdminAction["action"], Area> = {
  open: "voting",
  close: "voting",
  publish: "voting",
  reset_judge: "judges",
  add_team: "teams",
  remove_team: "teams",
};

function AdminPanel({
  session,
  onLeave,
}: {
  session: JudgeSession;
  onLeave: () => void;
}) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [teamName, setTeamName] = useState("");
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  /** Messages appear in the section whose button was pressed. */
  const [area, setArea] = useState<Area>("voting");
  const [login, setLogin] = useState<{
    judge: string;
    user_id: string;
    temporary_password: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const refresh = async () => {
    const result = await loadAdminOverview(session.code);
    if (result.status === "ok") setOverview(result);
    else setProblem(SIGNED_OUT);
  };

  /** Runs one task at a time and reports a lost connection. */
  const attempt = async (where: Area, task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setArea(where);
    setProblem("");
    setNotice("");
    try {
      await task();
    } catch {
      setProblem(NOT_REACHED);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    headingRef.current?.focus();
    attempt("voting", refresh);
    // Load once, when the panel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = (
    action: AdminAction,
    success: string,
    question?: string,
    onDone?: () => void,
  ) => {
    if (busy || (question && !window.confirm(question))) return;
    attempt(ACTION_AREAS[action.action], async () => {
      setLogin(null);
      const result = await runAdminAction(session.code, action);
      if (result.status === "not_signed_in") {
        setProblem(SIGNED_OUT);
        return;
      }
      if (result.status === "refused") {
        setProblem(result.message);
      } else {
        setNotice(success);
        if (result.temporary_password && result.user_id && result.judge) {
          setLogin({
            judge: result.judge,
            user_id: result.user_id,
            temporary_password: result.temporary_password,
          });
        }
        onDone?.();
      }
      await refresh();
    });
  };

  const addTeam = (event: React.FormEvent) => {
    event.preventDefault();
    if (!teamName.trim()) {
      setArea("teams");
      setNotice("");
      setProblem("Enter the team's name.");
      return;
    }
    act(
      { action: "add_team", name: teamName, description },
      `${teamName.trim()} is added.`,
      undefined,
      () => {
        setTeamName("");
        setDescription("");
      },
    );
  };

  const state = overview?.state;
  const teams = overview?.teams ?? [];
  const judges = overview?.judges ?? [];
  const unfinished = judges.filter(({ scored }) => scored < teams.length);

  const messages = (where: Area) => (
    <>
      <div role="status">
        {area === where && notice && <p className="vote-progress">{notice}</p>}
      </div>
      <div role="alert">
        {area === where && problem && <p className="vote-problem">{problem}</p>}
      </div>
    </>
  );

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1}>
        {overview ? STATE_LABELS[overview.state] : "Loading…"}
      </h2>
      <p>Signed in as {session.name}.</p>
      {!overview && messages("voting")}

      {overview && (
        <>
          <div className="vote-card">
            <h3>Voting</h3>
            <div className="vote-actions">
              {(state === "not_open" || state === "closed") && (
                <button
                  type="button"
                  className="btn vote-button"
                  aria-disabled={busy}
                  onClick={() =>
                    act(
                      { action: "open" },
                      "Voting is open.",
                      state === "not_open"
                        ? `Open voting with ${teams.length} ${teams.length === 1 ? "team" : "teams"}? After this, teams can't be added or removed.`
                        : "Reopen voting? Everything saved so far is kept.",
                    )
                  }
                >
                  {state === "closed" ? "Reopen voting" : "Open voting"}
                </button>
              )}
              {state === "open" && (
                <button
                  type="button"
                  className="btn vote-button"
                  aria-disabled={busy}
                  onClick={() =>
                    act(
                      { action: "close" },
                      "Voting is closed.",
                      unfinished.length > 0
                        ? `These judges haven't scored every team: ${unfinished.map(({ name }) => name).join(", ")}. Close voting anyway? You can reopen it.`
                        : "Close voting? You can reopen it until the results are published.",
                    )
                  }
                >
                  Close voting
                </button>
              )}
              {state === "closed" && (
                <button
                  type="button"
                  className="btn vote-button"
                  aria-disabled={busy}
                  onClick={() =>
                    act(
                      { action: "publish" },
                      "The results are on the hackathon page.",
                      "Publish the results? Everyone will see them straight away, and this can't be undone.",
                    )
                  }
                >
                  Publish the results
                </button>
              )}
              <button
                type="button"
                className="vote-link-button"
                onClick={() => attempt("voting", refresh)}
              >
                {busy ? "Working…" : "Refresh"}
              </button>
            </div>
            {messages("voting")}
            {state === "published" && (
              <p>
                <Link to="/hackathon">See the results</Link>
              </p>
            )}
          </div>

          <div className="vote-card">
            <h3>Judges</h3>
            <p>
              Scores stay private. Here you only see who has finished. The
              audience has cast {overview.audience.voted} of{" "}
              {overview.audience.codes} votes.
            </p>
            <ul className="admin-list">
              {judges.map(({ name, ready, scored }) => (
                <li key={name}>
                  <span>
                    <strong>{name}</strong>
                    <span>
                      {ready
                        ? teams.length > 0 && scored === teams.length
                          ? "✓ All teams scored"
                          : `${scored} of ${teams.length} teams scored`
                        : "Hasn't chosen a password yet"}
                    </span>
                  </span>
                  {state !== "published" && (
                    <button
                      type="button"
                      className="vote-link-button"
                      aria-label={`New temporary password for ${name}`}
                      onClick={() =>
                        act(
                          { action: "reset_judge", name },
                          `${name} has a new temporary password.`,
                          `Give ${name} a new temporary password? Their current password stops working and they are signed out. Their scores are kept.`,
                        )
                      }
                    >
                      New password
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {judges.length === 0 && <p>There are no judges yet.</p>}
            {messages("judges")}
            {login && (
              <>
                <p>
                  User ID: <strong>{login.user_id}</strong>
                </p>
                <p>
                  Temporary password:{" "}
                  <strong>{login.temporary_password}</strong>
                </p>
                <p>
                  Give this to {login.judge} privately. It is shown only once,
                  and they must choose their own password when they sign in.
                </p>
              </>
            )}
          </div>

          <div className="vote-card">
            <h3>Teams</h3>
            <ul className="admin-list">
              {teams.map(({ id, name, description: about }) => (
                <li key={id}>
                  <span>
                    <strong>{name}</strong>
                    {about && <span>{about}</span>}
                  </span>
                  {state === "not_open" && (
                    <button
                      type="button"
                      className="vote-link-button"
                      aria-label={`Remove ${name}`}
                      onClick={() =>
                        act(
                          { action: "remove_team", teamId: id },
                          `${name} is removed.`,
                          `Remove ${name}?`,
                        )
                      }
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {teams.length === 0 && <p>There are no teams yet.</p>}
            {messages("teams")}
            {state === "not_open" ? (
              <form className="vote-login" onSubmit={addTeam} noValidate>
                <label htmlFor="team-name">Team name</label>
                <input
                  id="team-name"
                  type="text"
                  value={teamName}
                  maxLength={100}
                  autoComplete="off"
                  onChange={(event) => setTeamName(event.target.value)}
                />
                <label htmlFor="team-description">
                  Short description (optional)
                </label>
                <input
                  id="team-description"
                  type="text"
                  value={description}
                  maxLength={300}
                  autoComplete="off"
                  onChange={(event) => setDescription(event.target.value)}
                />
                <button
                  type="submit"
                  className="btn vote-button"
                  aria-disabled={busy}
                >
                  Add team
                </button>
              </form>
            ) : (
              <p>Teams can't be added or removed once voting has opened.</p>
            )}
          </div>
        </>
      )}
      <button type="button" className="vote-link-button" onClick={onLeave}>
        Sign out
      </button>
    </>
  );
}

function Admin() {
  const [session, setSession] = useState<JudgeSession | null>(null);

  if (!isVotingConfigured) {
    return <p className="vote-card">Voting is unavailable right now.</p>;
  }
  if (!session) {
    return (
      <JudgeSignIn
        title="Admin sign-in"
        onSignedIn={async (signedIn) => setSession(signedIn)}
      />
    );
  }
  if (session.role !== "admin") {
    return (
      <div className="vote-card">
        <h2>This login is for a judge</h2>
        <p>
          <Link to="/hackathon/vote">Go to the voting page</Link> and sign in
          there.
        </p>
      </div>
    );
  }
  return (
    <AdminPanel
      key={session.code}
      session={session}
      onLeave={() => setSession(null)}
    />
  );
}

function HackathonAdmin() {
  return (
    <div className="hackathon-page">
      <HeroSection
        sectionClassName="hackathon-hero hackathon-hero--short"
        contentClassName="hackathon-hero-content"
      >
        <p className="hackathon-eyebrow">Agritech &amp; AI Hackathon</p>
        <h2 className="hero-headline">Run the vote</h2>
      </HeroSection>
      <div className="hackathon-stripe" aria-hidden="true" />
      <section className="hackathon-section hackathon-vote">
        <Admin />
        <p>
          <Link to="/hackathon">Back to the hackathon page</Link>
        </p>
      </section>
      <Footer />
    </div>
  );
}

export default HackathonAdmin;
