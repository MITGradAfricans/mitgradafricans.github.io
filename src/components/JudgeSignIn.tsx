import React, { useEffect, useRef, useState } from "react";
import {
  changeJudgePassword,
  JudgeSession,
  signInJudge,
} from "../services/hackathonVoting";
import { Message, useHackathonText } from "./HackathonLanguage";

function JudgeSignIn({
  title,
  onSignedIn,
}: {
  title?: string;
  onSignedIn: (session: JudgeSession) => Promise<void>;
}) {
  const { t } = useHackathonText();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [mustChange, setMustChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), [mustChange]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!mustChange && (!userId.trim() || !password)) {
      setMessage({ text: (t) => t.enterLogin });
      return;
    }
    if (mustChange && newPassword.trim().length < 8) {
      setMessage({ text: (t) => t.login.password_length });
      return;
    }
    if (mustChange && newPassword !== repeated) {
      setMessage({ text: (t) => t.passwordsDiffer });
      return;
    }

    setMessage(null);
    setBusy(true);
    try {
      const result = mustChange
        ? await changeJudgePassword(userId, password, newPassword)
        : await signInJudge(userId, password);
      if (result.status === "signed_in") {
        await onSignedIn(result);
      } else if (result.status === "must_change_password") {
        setVisible(false);
        setMustChange(true);
      } else {
        const { status } = result;
        setMessage({ text: (t) => t.login[status] });
      }
    } catch {
      setMessage({
        text: (t) => (mustChange ? t.passwordNotConfirmed : t.notReached),
      });
    } finally {
      setBusy(false);
    }
  };

  const passwordType = visible ? "text" : "password";

  return (
    <form className="vote-card vote-login" onSubmit={submit} noValidate>
      <h2 ref={headingRef} tabIndex={-1}>
        {mustChange ? t.chooseNewPassword : (title ?? t.judgeSignIn)}
      </h2>
      {mustChange ? (
        <>
          <p id="new-password-help">{t.newPasswordHelp}</p>
          <input
            type="text"
            value={userId}
            autoComplete="username"
            readOnly
            hidden
          />
          <label htmlFor="new-password">{t.newPassword}</label>
          <input
            id="new-password"
            type={passwordType}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            aria-describedby="new-password-help"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <label htmlFor="repeat-password">{t.repeatPassword}</label>
          <input
            id="repeat-password"
            type={passwordType}
            value={repeated}
            onChange={(event) => setRepeated(event.target.value)}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </>
      ) : (
        <>
          <label htmlFor="judge-id">{t.userId}</label>
          <input
            id="judge-id"
            type="text"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <label htmlFor="judge-password">{t.password}</label>
          <input
            id="judge-password"
            type={passwordType}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
        </>
      )}
      <button
        type="button"
        className="vote-link-button"
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? t.hidePassword : t.showPassword}
      </button>
      <div role="alert">
        {message && <p className="vote-problem">{message.text(t)}</p>}
      </div>
      <div className="vote-actions">
        <button type="submit" className="btn vote-button" aria-disabled={busy}>
          {busy ? t.checking : mustChange ? t.saveAndContinue : t.signIn}
        </button>
      </div>
    </form>
  );
}

export default JudgeSignIn;
