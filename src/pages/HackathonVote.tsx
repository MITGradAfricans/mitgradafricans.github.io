import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Footer from "../components/Footer";
import HeroSection from "../components/HeroSection";
import JudgeSignIn from "../components/JudgeSignIn";
import { judgingCriteria } from "../constants/hackathon";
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
  VotingBlock,
} from "../services/hackathonVoting";

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const BLOCK_MESSAGES: Record<VotingBlock, string> = {
  code_not_recognised:
    "Code not recognised. Check it against your slip and try again. Codes never contain 0, 1, I, L or O.",
  not_open: "Voting has not opened yet. Keep your code and try again later.",
  closed: "Voting has closed.",
  published: "Voting has ended and the results are published.",
};

const NOT_SAVED =
  "Not saved. We couldn't confirm it with the voting service. Your choices are still here, so check your connection and try again.";

function describeProblem(result: SaveResult, isJudge: boolean): string {
  switch (result.status) {
    case "code_not_recognised":
      return isJudge
        ? "Not saved. You are no longer signed in here, because you signed in again somewhere else or your password was reset. Sign out below, then sign in again."
        : "Not saved. Your code no longer works. Please ask an organiser.";
    case "not_open":
    case "closed":
    case "published":
      return `Not saved. ${BLOCK_MESSAGES[result.status]}`;
    default:
      return "Not saved. Please ask an organiser for help.";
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
  const [draft, setDraft] = useState<Draft>(saved ?? {});
  const [missing, setMissing] = useState<CriterionKey[]>([]);
  const [problem, setProblem] = useState("");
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
      setProblem("Not saved. Choose a score for each criterion marked below.");
      document.getElementById(`${team.id}-${unscored[0]}`)?.focus();
      return;
    }

    const scores = draft as TeamScores;
    setProblem("");
    setSaving(true);
    try {
      const result = await submitScores(code, team.id, scores);
      if (result.status === "saved") {
        onSaved(team.id, scores);
      } else if (result.status === "invalid_scores") {
        setMissing(result.fields);
        setProblem("Not saved. Check the scores marked below.");
      } else {
        setProblem(describeProblem(result, true));
      }
    } catch {
      setProblem(NOT_SAVED);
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
        {problem && <p className="vote-problem">{problem}</p>}
      </div>
      {judgingCriteria.map(({ key, name, weight, question }) => {
        const id = `${team.id}-${key}`;
        const isMissing = missing.includes(key);
        return (
          <div key={key} className="vote-criterion">
            <div>
              <label htmlFor={id}>
                {name} ({weight}%)
              </label>
              <p id={`${id}-help`}>{question}</p>
              {isMissing && (
                <p id={`${id}-error`} className="vote-problem">
                  Choose a score from 1 to 10.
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
              <option value="">Score</option>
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
          {saving ? "Saving…" : `Save scores for ${team.name}`}
        </button>
        <p role="status">
          {!saving && isSaved && "✓ Saved"}
          {!saving &&
            saved &&
            !isSaved &&
            "You have changes that aren't saved."}
        </p>
      </div>
    </form>
  );
}

function JudgeBallot({ code, ballot }: { code: string; ballot: OpenBallot }) {
  const [saved, setSaved] = useState<Record<number, TeamScores>>(() =>
    Object.fromEntries(
      ballot.scores.map(({ team_id, ...scores }) => [team_id, scores]),
    ),
  );
  const remaining = ballot.teams.filter(({ id }) => !saved[id]);

  return (
    <>
      <p>
        Give each team a score from 1 (weak) to 10 (excellent) on all four
        criteria, then save it. You can change your scores until voting closes.
      </p>
      <p className="vote-progress" role="status">
        {remaining.length === 0
          ? "You have scored every team. Thank you!"
          : `${ballot.teams.length - remaining.length} of ${ballot.teams.length} teams scored. Still to score: ${remaining.map(({ name }) => name).join(", ")}.`}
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
  const [savedId, setSavedId] = useState(ballot.favourite_team_id);
  const [choice, setChoice] = useState(ballot.favourite_team_id);
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const savedTeam = ballot.teams.find(({ id }) => id === savedId);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (choice === null) {
      setProblem("Choose a team first.");
      return;
    }

    setProblem("");
    setSaving(true);
    try {
      const result = await submitFavourite(code, choice);
      if (result.status === "saved") setSavedId(choice);
      else setProblem(describeProblem(result, false));
    } catch {
      setProblem(NOT_SAVED);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="vote-card" onSubmit={save}>
      <fieldset>
        <legend>Which team is your favourite?</legend>
        <p>
          Your vote counts towards the People's Choice award. You can change it
          until voting closes.
        </p>
        {ballot.teams.map((team) => (
          <label key={team.id} className="vote-choice">
            <input
              type="radio"
              name="favourite"
              checked={choice === team.id}
              onChange={() => {
                setChoice(team.id);
                setProblem("");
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
        {problem && <p className="vote-problem">{problem}</p>}
      </div>
      <div className="vote-actions">
        <button
          type="submit"
          className="btn vote-button"
          aria-disabled={saving}
        >
          {saving ? "Saving…" : "Save my vote"}
        </button>
        <p role="status">
          {!saving && savedTeam && `✓ Your saved vote: ${savedTeam.name}`}
          {!saving &&
            savedTeam &&
            choice !== savedId &&
            " (change not saved yet)"}
        </p>
      </div>
    </form>
  );
}

function Voting() {
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");
  const [ballot, setBallot] = useState<OpenBallot | null>(null);
  const [asJudge, setAsJudge] = useState(false);
  const [judge, setJudge] = useState<JudgeSession | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (ballot || judge) headingRef.current?.focus();
  }, [ballot, judge]);

  const openBallot = async (entered: string) => {
    setMessage("");
    setLoading(true);
    try {
      const result = await loadBallot(entered);
      if (result.status === "open") {
        setCode(entered);
        setBallot(result);
      } else {
        setMessage(
          asJudge && result.status === "not_open"
            ? "Voting has not opened yet. Check again when the organisers say it is open."
            : asJudge && result.status === "code_not_recognised"
              ? "You are no longer signed in here. Sign out below, then sign in again."
              : BLOCK_MESSAGES[result.status],
        );
      }
    } catch {
      setMessage(
        "We couldn't reach the voting service. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const leave = () => {
    setBallot(null);
    setJudge(null);
    setCode("");
    setInput("");
    setMessage("");
  };

  const enterCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    const entered = input.trim();
    if (!entered) {
      setMessage("Enter the code from your slip.");
      return;
    }

    await openBallot(entered);
  };

  if (!isVotingConfigured) {
    return (
      <p className="vote-card">
        Voting is unavailable right now. Please ask an organiser.
      </p>
    );
  }

  if (ballot) {
    return (
      <>
        <h2 ref={headingRef} tabIndex={-1}>
          {ballot.role === "judge"
            ? "Score the teams"
            : "Choose your favourite"}
        </h2>
        {ballot.role === "judge" ? (
          <JudgeBallot code={code} ballot={ballot} />
        ) : (
          <AudienceBallot code={code} ballot={ballot} />
        )}
        <button type="button" className="vote-link-button" onClick={leave}>
          {judge ? "Sign out" : "Finish and use a different code"}
        </button>
      </>
    );
  }

  if (judge?.role === "admin") {
    return (
      <div className="vote-card">
        <h2 ref={headingRef} tabIndex={-1}>
          This login is for the admin
        </h2>
        <p>
          <Link to="/hackathon/admin">Go to the admin page</Link> and sign in
          there.
        </p>
      </div>
    );
  }

  if (judge) {
    return (
      <div className="vote-card">
        <h2 ref={headingRef} tabIndex={-1}>
          You are signed in as {judge.name}
        </h2>
        <div role="status">{message && <p>{message}</p>}</div>
        <div className="vote-actions">
          <button
            type="button"
            className="btn vote-button"
            aria-disabled={loading}
            onClick={() => !loading && openBallot(judge.code)}
          >
            {loading ? "Checking…" : "Check again"}
          </button>
          <button type="button" className="vote-link-button" onClick={leave}>
            Sign out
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
          I have an audience code
        </button>
      </>
    );
  }

  return (
    <>
      <form className="vote-card" onSubmit={enterCode} noValidate>
        <label htmlFor="vote-code">Your voting code</label>
        <p id="vote-code-help">
          It's on the slip you were given, and looks like ABCDE-FGHJK.
        </p>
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
          {message && <p className="vote-problem">{message}</p>}
        </div>
        <button
          type="submit"
          className="btn vote-button"
          aria-disabled={loading}
        >
          {loading ? "Checking…" : "Continue"}
        </button>
      </form>
      <button
        type="button"
        className="vote-link-button"
        onClick={() => {
          setMessage("");
          setAsJudge(true);
        }}
      >
        I'm a judge: sign in
      </button>
    </>
  );
}

function HackathonVote() {
  return (
    <div className="hackathon-page">
      <HeroSection
        sectionClassName="hackathon-hero hackathon-hero--short"
        contentClassName="hackathon-hero-content"
      >
        <p className="hackathon-eyebrow">Agritech &amp; AI Hackathon</p>
        <h2 className="hero-headline">Vote</h2>
      </HeroSection>
      <div className="hackathon-stripe" aria-hidden="true" />
      <section className="hackathon-section hackathon-vote">
        <Voting />
        <p>
          <Link to="/hackathon">Back to the hackathon page</Link>
        </p>
      </section>
      <Footer />
    </div>
  );
}

export default HackathonVote;
