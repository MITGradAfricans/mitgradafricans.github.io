import React, { useEffect, useRef, useState } from "react";
import {
  changeJudgePassword,
  JudgeSession,
  LoginBlock,
  signInJudge,
} from "../services/hackathonVoting";

const LOGIN_MESSAGES: Record<LoginBlock, string> = {
  login_not_recognised:
    "User ID or password not recognised. Check both and try again. If you forgot your password, ask an organiser.",
  locked:
    "Too many wrong passwords. Wait two minutes, then try again or ask an organiser.",
  password_length: "Choose a password with 8 to 72 characters.",
  password_not_new:
    "Choose a password that is different from the temporary one and from your user ID.",
};

function JudgeSignIn({
  title = "Judge sign-in",
  onSignedIn,
}: {
  title?: string;
  onSignedIn: (session: JudgeSession) => Promise<void>;
}) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [mustChange, setMustChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => headingRef.current?.focus(), [mustChange]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!mustChange && (!userId.trim() || !password)) {
      setMessage("Enter your user ID and password.");
      return;
    }
    if (mustChange && newPassword.trim().length < 8) {
      setMessage(LOGIN_MESSAGES.password_length);
      return;
    }
    if (mustChange && newPassword !== repeated) {
      setMessage("The two new passwords are different. Type them again.");
      return;
    }

    setMessage("");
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
        setMessage(LOGIN_MESSAGES[result.status]);
      }
    } catch {
      setMessage(
        mustChange
          ? "We couldn't confirm your new password. Check your connection and try again. If that doesn't work, reload the page and sign in with the new password."
          : "We couldn't reach the voting service. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const passwordType = visible ? "text" : "password";

  return (
    <form className="vote-card vote-login" onSubmit={submit} noValidate>
      <h2 ref={headingRef} tabIndex={-1}>
        {mustChange ? "Choose a new password" : title}
      </h2>
      {mustChange ? (
        <>
          <p id="new-password-help">
            Before you continue, replace your temporary password with one that
            only you know. Use at least 8 characters.
          </p>
          <input
            type="text"
            value={userId}
            autoComplete="username"
            readOnly
            hidden
          />
          <label htmlFor="new-password">New password</label>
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
          <label htmlFor="repeat-password">New password again</label>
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
          <label htmlFor="judge-id">User ID</label>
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
          <label htmlFor="judge-password">Password</label>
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
        {visible ? "Hide password" : "Show password"}
      </button>
      <div role="alert">
        {message && <p className="vote-problem">{message}</p>}
      </div>
      <div className="vote-actions">
        <button type="submit" className="btn vote-button" aria-disabled={busy}>
          {busy ? "Checking…" : mustChange ? "Save and continue" : "Sign in"}
        </button>
      </div>
    </form>
  );
}

export default JudgeSignIn;
