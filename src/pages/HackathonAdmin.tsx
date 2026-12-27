import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Footer from "../components/Footer";
import {
  LanguageSwitch,
  Message,
  useHackathonText,
} from "../components/HackathonLanguage";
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
  const { t } = useHackathonText();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [teamName, setTeamName] = useState("");
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState<Message>(null);
  const [problem, setProblem] = useState<Message>(null);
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
    else setProblem({ text: (t) => t.adminSignedOut });
  };

  /** Runs one task at a time and reports a lost connection. */
  const attempt = async (where: Area, task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setArea(where);
    setProblem(null);
    setNotice(null);
    try {
      await task();
    } catch {
      setProblem({ text: (t) => t.adminNotReached });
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
    success: Message,
    question?: string,
    onDone?: () => void,
  ) => {
    if (busy || (question && !window.confirm(question))) return;
    attempt(ACTION_AREAS[action.action], async () => {
      setLogin(null);
      const result = await runAdminAction(session.code, action);
      if (result.status === "not_signed_in") {
        setProblem({ text: (t) => t.adminSignedOut });
        return;
      }
      if (result.status === "refused") {
        const { message } = result;
        setProblem({ text: (t) => t.refused(message) });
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
    const added = teamName.trim();
    if (!added) {
      setArea("teams");
      setNotice(null);
      setProblem({ text: (t) => t.teamNameMissing });
      return;
    }
    act(
      { action: "add_team", name: teamName, description },
      { text: (t) => t.teamAdded(added) },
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
        {area === where && notice && (
          <p className="vote-progress">{notice.text(t)}</p>
        )}
      </div>
      <div role="alert">
        {area === where && problem && (
          <p className="vote-problem">{problem.text(t)}</p>
        )}
      </div>
    </>
  );

  return (
    <>
      <h2 ref={headingRef} tabIndex={-1}>
        {overview ? t.states[overview.state] : t.loading}
      </h2>
      <p>{t.signedInAs(session.name)}</p>
      {!overview && messages("voting")}

      {overview && (
        <>
          <div className="vote-card">
            <h3>{t.voting}</h3>
            <div className="vote-actions">
              {(state === "not_open" || state === "closed") && (
                <button
                  type="button"
                  className="btn vote-button"
                  aria-disabled={busy}
                  onClick={() =>
                    act(
                      { action: "open" },
                      { text: (t) => t.votingOpened },
                      state === "not_open"
                        ? t.confirmOpen(teams.length)
                        : t.confirmReopen,
                    )
                  }
                >
                  {state === "closed" ? t.reopenVoting : t.openVoting}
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
                      { text: (t) => t.votingClosed },
                      unfinished.length > 0
                        ? t.confirmCloseEarly(
                            unfinished.map(({ name }) => name).join(", "),
                          )
                        : t.confirmClose,
                    )
                  }
                >
                  {t.closeVoting}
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
                      { text: (t) => t.resultsPublished },
                      t.confirmPublish,
                    )
                  }
                >
                  {t.publishResults}
                </button>
              )}
              <button
                type="button"
                className="vote-link-button"
                onClick={() => attempt("voting", refresh)}
              >
                {busy ? t.working : t.refresh}
              </button>
            </div>
            {messages("voting")}
            {state === "published" && (
              <p>
                <Link to="/hackathon">{t.seeResults}</Link>
              </p>
            )}
          </div>

          <div className="vote-card">
            <h3>{t.judges}</h3>
            <p>
              {t.judgesHelp(overview.audience.voted, overview.audience.codes)}
            </p>
            <ul className="admin-list">
              {judges.map(({ name, ready, scored }) => (
                <li key={name}>
                  <span>
                    <strong>{name}</strong>
                    <span>
                      {ready
                        ? teams.length > 0 && scored === teams.length
                          ? t.allScored
                          : t.teamsScored(scored, teams.length)
                        : t.notReadyYet}
                    </span>
                  </span>
                  {state !== "published" && (
                    <button
                      type="button"
                      className="vote-link-button"
                      aria-label={t.newPasswordFor(name)}
                      onClick={() =>
                        act(
                          { action: "reset_judge", name },
                          { text: (t) => t.hasNewPassword(name) },
                          t.confirmNewPassword(name),
                        )
                      }
                    >
                      {t.newPassword}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {judges.length === 0 && <p>{t.noJudges}</p>}
            {messages("judges")}
            {login && (
              <>
                <p>
                  {t.userIdIs} <strong>{login.user_id}</strong>
                </p>
                <p>
                  {t.temporaryPasswordIs}{" "}
                  <strong>{login.temporary_password}</strong>
                </p>
                <p>{t.givePrivately(login.judge)}</p>
              </>
            )}
          </div>

          <div className="vote-card">
            <h3>{t.teams}</h3>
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
                      aria-label={t.removeTeam(name)}
                      onClick={() =>
                        act(
                          { action: "remove_team", teamId: id },
                          { text: (t) => t.teamRemoved(name) },
                          t.confirmRemove(name),
                        )
                      }
                    >
                      {t.remove}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {teams.length === 0 && <p>{t.noTeams}</p>}
            {messages("teams")}
            {state === "not_open" ? (
              <form className="vote-login" onSubmit={addTeam} noValidate>
                <label htmlFor="team-name">{t.teamName}</label>
                <input
                  id="team-name"
                  type="text"
                  value={teamName}
                  maxLength={100}
                  autoComplete="off"
                  onChange={(event) => setTeamName(event.target.value)}
                />
                <label htmlFor="team-description">{t.teamDescription}</label>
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
                  {t.addTeam}
                </button>
              </form>
            ) : (
              <p>{t.teamsLocked}</p>
            )}
          </div>
        </>
      )}
      <button type="button" className="vote-link-button" onClick={onLeave}>
        {t.signOut}
      </button>
    </>
  );
}

function Admin() {
  const { t } = useHackathonText();
  const [session, setSession] = useState<JudgeSession | null>(null);

  if (!isVotingConfigured) {
    return <p className="vote-card">{t.unavailable}</p>;
  }
  if (!session) {
    return (
      <JudgeSignIn
        title={t.adminSignIn}
        onSignedIn={async (signedIn) => setSession(signedIn)}
      />
    );
  }
  if (session.role !== "admin") {
    return (
      <div className="vote-card">
        <h2>{t.judgeLoginHere}</h2>
        <p>
          <Link to="/hackathon/vote">{t.goToVoting}</Link> {t.andSignInThere}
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
  const { language, t } = useHackathonText();
  return (
    <div className="hackathon-page">
      <HeroSection
        sectionClassName="hackathon-hero hackathon-hero--short"
        contentClassName="hackathon-hero-content"
      >
        <p className="hackathon-eyebrow" lang={language}>
          {t.eventName}
        </p>
        <h2 className="hero-headline" lang={language}>
          {t.adminTitle}
        </h2>
      </HeroSection>
      <div className="hackathon-stripe" aria-hidden="true" />
      <section className="hackathon-section hackathon-vote" lang={language}>
        <LanguageSwitch />
        <Admin />
        <p>
          <Link to="/hackathon">{t.backToHackathon}</Link>
        </p>
      </section>
      <Footer />
    </div>
  );
}

export default HackathonAdmin;
