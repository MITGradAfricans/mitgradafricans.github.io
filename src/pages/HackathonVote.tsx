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
import { judgingCriteria } from "../constants/hackathon";
import { HackathonText } from "../constants/hackathonText";
import {
  CriterionKey,
  isVotingConfigured,
  JudgeSession,
  loadBallot,
  OpenBallot,
  SaveResult,
  submitFavourite,
  submitScores,
  Team,
  TeamScores,
} from "../services/hackathonVoting";

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function describeProblem(
  { status }: SaveResult,
  isJudge: boolean,
  t: HackathonText,
): string {
  switch (status) {
    case "code_not_recognised":
      return isJudge ? t.notSavedSignedOut : t.notSavedCode;
    case "not_open":
    case "closed":
    case "published":
      return t.notSaved(t.blocks[status]);
    default:
      return t.notSavedOther;
  }
}

type Draft = Partial<TeamScores>;

function TeamScoreForm({
  code,
  team,
  saved,
  onSaved,
}: {
  code: string;
  team: Team;
  saved?: TeamScores;
  onSaved: (teamId: number, scores: TeamScores) => void;
}) {
  const { t } = useHackathonText();
  const [draft, setDraft] = useState<Draft>(saved ?? {});
  const [missing, setMissing] = useState<CriterionKey[]>([]);
  const [problem, setProblem] = useState<Message>(null);
  const [saving, setSaving] = useState(false);

  const isSaved =
    saved !== undefined &&
    judgingCriteria.every(({ key }) => saved[key] === draft[key]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const unscored = judgingCriteria
      .map(({ key }) => key)
      .filter((key) => draft[key] === undefined);
    setMissing(unscored);
    if (unscored.length > 0) {
      setProblem({ text: (t) => t.scoresMissing });
      document.getElementById(`${team.id}-${unscored[0]}`)?.focus();
      return;
    }

    const scores = draft as TeamScores;
    setProblem(null);
    setSaving(true);
    try {
      const result = await submitScores(code, team.id, scores);
      if (result.status === "saved") {
        onSaved(team.id, scores);
      } else if (result.status === "invalid_scores") {
        setMissing(result.fields);
        setProblem({ text: (t) => t.scoresInvalid });
      } else {
        setProblem({ text: (t) => describeProblem(result, true, t) });
      }
    } catch {
      setProblem({ text: (t) => t.notSavedConnection });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="vote-card"
      onSubmit={save}
      aria-labelledby={`team-${team.id}`}
      noValidate
    >
      <h3 id={`team-${team.id}`}>{team.name}</h3>
      {team.description && <p>{team.description}</p>}
      <div role="alert">
        {problem && <p className="vote-problem">{problem.text(t)}</p>}
      </div>
      {judgingCriteria.map(({ key, weight }) => {
        const { name, question } = t.criteria[key];
        const id = `${team.id}-${key}`;
        const isMissing = missing.includes(key);
        return (
          <div key={key} className="vote-criterion">
            <div>
              <label htmlFor={id}>
                {name} {t.weight(weight)}
              </label>
              <p id={`${id}-help`}>{question}</p>
              {isMissing && (
                <p id={`${id}-error`} className="vote-problem">
                  {t.scoreMissing}
                </p>
              )}
            </div>
            <select
              id={id}
              value={draft[key] ?? ""}
              aria-invalid={isMissing}
              aria-describedby={
                isMissing ? `${id}-help ${id}-error` : `${id}-help`
              }
              onChange={(event) => {
                const { value } = event.target;
                setDraft((current) => ({
                  ...current,
                  [key]: value ? Number(value) : undefined,
                }));
                setMissing((current) => current.filter((item) => item !== key));
              }}
            >
              <option value="">{t.score}</option>
              {SCORES.map((score) => (
                <option key={score} value={score}>
                  {score}
                </option>
              ))}
            </select>
          </div>
        );
      })}
      <div className="vote-actions">
        <button
          type="submit"
          className="btn vote-button"
          aria-disabled={saving}
        >
          {saving ? t.saving : t.saveScores(team.name)}
        </button>
        <p role="status">
          {!saving && isSaved && t.saved}
          {!saving && saved && !isSaved && t.unsavedChanges}
        </p>
      </div>
    </form>
  );
}

function JudgeBallot({ code, ballot }: { code: string; ballot: OpenBallot }) {
  const { t } = useHackathonText();
  const [saved, setSaved] = useState<Record<number, TeamScores>>(() =>
    Object.fromEntries(
      ballot.scores.map(({ team_id, ...scores }) => [team_id, scores]),
    ),
  );
  const remaining = ballot.teams.filter(({ id }) => !saved[id]);

  return (
    <>
      <p>{t.scoreHelp}</p>
      <p className="vote-progress" role="status">
        {remaining.length === 0
          ? t.scoredAll
          : t.scoredSome(
              ballot.teams.length - remaining.length,
              ballot.teams.length,
              remaining.map(({ name }) => name).join(", "),
            )}
      </p>
      {ballot.teams.map((team) => (
        <TeamScoreForm
          key={team.id}
          code={code}
          team={team}
          saved={saved[team.id]}
          onSaved={(teamId, scores) =>
            setSaved((current) => ({ ...current, [teamId]: scores }))
          }
        />
      ))}
    </>
  );
}

function AudienceBallot({
  code,
  ballot,
}: {
  code: string;
  ballot: OpenBallot;
}) {
  const { t } = useHackathonText();
  const [savedId, setSavedId] = useState(ballot.favourite_team_id);
  const [choice, setChoice] = useState(ballot.favourite_team_id);
  const [problem, setProblem] = useState<Message>(null);
  const [saving, setSaving] = useState(false);
  const savedTeam = ballot.teams.find(({ id }) => id === savedId);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (choice === null) {
      setProblem({ text: (t) => t.chooseTeam });
      return;
    }

    setProblem(null);
    setSaving(true);
    try {
      const result = await submitFavourite(code, choice);
      if (result.status === "saved") setSavedId(choice);
      else setProblem({ text: (t) => describeProblem(result, false, t) });
    } catch {
      setProblem({ text: (t) => t.notSavedConnection });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="vote-card" onSubmit={save}>
      <fieldset>
        <legend>{t.whichFavourite}</legend>
        <p>{t.favouriteHelp}</p>
        {ballot.teams.map((team) => (
          <label key={team.id} className="vote-choice">
            <input
              type="radio"
              name="favourite"
              checked={choice === team.id}
              onChange={() => {
                setChoice(team.id);
                setProblem(null);
              }}
            />
            <span>
              <strong>{team.name}</strong>
              {team.description && <span>{team.description}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <div role="alert">
        {problem && <p className="vote-problem">{problem.text(t)}</p>}
      </div>
      <div className="vote-actions">
        <button
          type="submit"
          className="btn vote-button"
          aria-disabled={saving}
        >
          {saving ? t.saving : t.saveVote}
        </button>
        <p role="status">
          {!saving && savedTeam && t.savedVote(savedTeam.name)}
          {!saving && savedTeam && choice !== savedId && ` ${t.changeNotSaved}`}
        </p>
      </div>
    </form>
  );
}

function Voting() {
  const { t } = useHackathonText();
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");
  const [ballot, setBallot] = useState<OpenBallot | null>(null);
  const [asJudge, setAsJudge] = useState(false);
  const [judge, setJudge] = useState<JudgeSession | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [loading, setLoading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (ballot || judge) headingRef.current?.focus();
  }, [ballot, judge]);

  const openBallot = async (entered: string) => {
    setMessage(null);
    setLoading(true);
    try {
      const result = await loadBallot(entered);
      if (result.status === "open") {
        setCode(entered);
        setBallot(result);
      } else {
        const { status } = result;
        setMessage({
          text: (t) =>
            asJudge && status === "not_open"
              ? t.judgeNotOpen
              : asJudge && status === "code_not_recognised"
                ? t.judgeSignedOut
                : t.blocks[status],
        });
      }
    } catch {
      setMessage({ text: (t) => t.notReached });
    } finally {
      setLoading(false);
    }
  };

  const leave = () => {
    setBallot(null);
    setJudge(null);
    setCode("");
    setInput("");
    setMessage(null);
  };

  const enterCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    const entered = input.trim();
    if (!entered) {
      setMessage({ text: (t) => t.enterCode });
      return;
    }

    await openBallot(entered);
  };

  if (!isVotingConfigured) {
    return <p className="vote-card">{t.unavailable}</p>;
  }

  if (ballot) {
    return (
      <>
        <h2 ref={headingRef} tabIndex={-1}>
          {ballot.role === "judge" ? t.scoreTeams : t.chooseFavourite}
        </h2>
        {ballot.role === "judge" ? (
          <JudgeBallot code={code} ballot={ballot} />
        ) : (
          <AudienceBallot code={code} ballot={ballot} />
        )}
        <button type="button" className="vote-link-button" onClick={leave}>
          {judge ? t.signOut : t.differentCode}
        </button>
      </>
    );
  }

  if (judge?.role === "admin") {
    return (
      <div className="vote-card">
        <h2 ref={headingRef} tabIndex={-1}>
          {t.adminLoginHere}
        </h2>
        <p>
          <Link to="/hackathon/admin">{t.goToAdmin}</Link> {t.andSignInThere}
        </p>
      </div>
    );
  }

  if (judge) {
    return (
      <div className="vote-card">
        <h2 ref={headingRef} tabIndex={-1}>
          {t.signedInAsJudge(judge.name)}
        </h2>
        <div role="status">{message && <p>{message.text(t)}</p>}</div>
        <div className="vote-actions">
          <button
            type="button"
            className="btn vote-button"
            aria-disabled={loading}
            onClick={() => !loading && openBallot(judge.code)}
          >
            {loading ? t.checking : t.checkAgain}
          </button>
          <button type="button" className="vote-link-button" onClick={leave}>
            {t.signOut}
          </button>
        </div>
      </div>
    );
  }

  if (asJudge) {
    return (
      <>
        <JudgeSignIn
          onSignedIn={async (session) => {
            setJudge(session);
            if (session.role !== "admin") await openBallot(session.code);
          }}
        />
        <button
          type="button"
          className="vote-link-button"
          onClick={() => setAsJudge(false)}
        >
          {t.haveCode}
        </button>
      </>
    );
  }

  return (
    <>
      <form className="vote-card" onSubmit={enterCode} noValidate>
        <label htmlFor="vote-code">{t.codeLabel}</label>
        <p id="vote-code-help">{t.codeHelp}</p>
        <input
          id="vote-code"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-describedby="vote-code-help"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={40}
        />
        <div role="alert">
          {message && <p className="vote-problem">{message.text(t)}</p>}
        </div>
        <button
          type="submit"
          className="btn vote-button"
          aria-disabled={loading}
        >
          {loading ? t.checking : t.continue}
        </button>
      </form>
      <button
        type="button"
        className="vote-link-button"
        onClick={() => {
          setMessage(null);
          setAsJudge(true);
        }}
      >
        {t.iAmJudge}
      </button>
    </>
  );
}

function HackathonVote() {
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
          {t.voteTitle}
        </h2>
      </HeroSection>
      <div className="hackathon-stripe" aria-hidden="true" />
      <section className="hackathon-section hackathon-vote" lang={language}>
        <LanguageSwitch />
        <Voting />
        <p>
          <Link to="/hackathon">{t.backToHackathon}</Link>
        </p>
      </section>
      <Footer />
    </div>
  );
}

export default HackathonVote;
