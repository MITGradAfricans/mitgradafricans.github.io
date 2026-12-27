import {
  AdminOverview,
  CriterionKey,
  LoginBlock,
  VotingBlock,
} from "../services/hackathonVoting";
import { judgingCriteria } from "./hackathon";

/**
 * Everything the voting, sign-in, admin and results screens say, in both
 * languages. `fr` must have the same entries as `en`, or typecheck fails.
 * In French, \u00a0 keeps punctuation such as ":" and "?" on the same line.
 */
export type Language = "en" | "fr";

type State = AdminOverview["state"];

const enBlocks: Record<VotingBlock, string> = {
  code_not_recognised:
    "Code not recognised. Check it against your slip and try again. Codes never contain 0, 1, I, L or O.",
  not_open: "Voting has not opened yet. Keep your code and try again later.",
  closed: "Voting has closed.",
  published: "Voting has ended and the results are published.",
};

const enLogin: Record<LoginBlock, string> = {
  login_not_recognised:
    "User ID or password not recognised. Check both and try again. If you forgot your password, ask an organiser.",
  locked:
    "Too many wrong passwords. Wait two minutes, then try again or ask an organiser.",
  password_length: "Choose a password with 8 to 72 characters.",
  password_not_new:
    "Choose a password that is different from the temporary one and from your user ID.",
};

const enStates: Record<State, string> = {
  not_open: "Voting has not opened yet",
  open: "Voting is open",
  closed: "Voting is closed",
  published: "The results are published",
};

const en = {
  // Shared
  eventName: "Agritech & AI Hackathon",
  backToHackathon: "Back to the hackathon page",
  checking: "Checking…",
  saving: "Saving…",
  signOut: "Sign out",
  notReached:
    "We couldn't reach the voting service. Check your connection and try again.",
  unavailable: "Voting is unavailable right now. Please ask an organiser.",

  // Sign-in
  judgeSignIn: "Judge sign-in",
  adminSignIn: "Admin sign-in",
  chooseNewPassword: "Choose a new password",
  newPasswordHelp:
    "Before you continue, replace your temporary password with one that only you know. Use at least 8 characters.",
  newPassword: "New password",
  repeatPassword: "New password again",
  userId: "User ID",
  password: "Password",
  showPassword: "Show password",
  hidePassword: "Hide password",
  signIn: "Sign in",
  saveAndContinue: "Save and continue",
  enterLogin: "Enter your user ID and password.",
  passwordsDiffer: "The two new passwords are different. Type them again.",
  passwordNotConfirmed:
    "We couldn't confirm your new password. Check your connection and try again. If that doesn't work, reload the page and sign in with the new password.",
  login: enLogin,

  // Voting page
  voteTitle: "Vote",
  blocks: enBlocks,
  codeLabel: "Your voting code",
  codeHelp: "It's on the slip you were given, and looks like ABCDE-FGHJK.",
  enterCode: "Enter the code from your slip.",
  continue: "Continue",
  iAmJudge: "I'm a judge: sign in",
  haveCode: "I have an audience code",
  signedInAsJudge: (name: string) => `You are signed in as ${name}`,
  checkAgain: "Check again",
  judgeNotOpen:
    "Voting has not opened yet. Check again when the organisers say it is open.",
  judgeSignedOut:
    "You are no longer signed in here. Sign out below, then sign in again.",
  adminLoginHere: "This login is for the admin",
  goToAdmin: "Go to the admin page",
  andSignInThere: "and sign in there.",
  differentCode: "Finish and use a different code",
  notSaved: (reason: string) => `Not saved. ${reason}`,
  notSavedConnection:
    "Not saved. We couldn't confirm it with the voting service. Your choices are still here, so check your connection and try again.",
  notSavedSignedOut:
    "Not saved. You are no longer signed in here, because you signed in again somewhere else or your password was reset. Sign out below, then sign in again.",
  notSavedCode:
    "Not saved. Your code no longer works. Please ask an organiser.",
  notSavedOther: "Not saved. Please ask an organiser for help.",

  // Judge's ballot
  scoreTeams: "Score the teams",
  scoreHelp:
    "Give each team a score from 1 (weak) to 10 (excellent) on all four criteria, then save it. You can change your scores until voting closes.",
  scoredAll: "You have scored every team. Thank you!",
  scoredSome: (done: number, total: number, remaining: string) =>
    `${done} of ${total} teams scored. Still to score: ${remaining}.`,
  criteria: Object.fromEntries(
    judgingCriteria.map(({ key, name, question }) => [key, { name, question }]),
  ) as Record<CriterionKey, { name: string; question: string }>,
  weight: (percent: number) => `(${percent}%)`,
  score: "Score",
  scoreMissing: "Choose a score from 1 to 10.",
  scoresMissing: "Not saved. Choose a score for each criterion marked below.",
  scoresInvalid: "Not saved. Check the scores marked below.",
  saveScores: (team: string) => `Save scores for ${team}`,
  saved: "✓ Saved",
  unsavedChanges: "You have changes that aren't saved.",

  // Audience ballot
  chooseFavourite: "Choose your favourite",
  whichFavourite: "Which team is your favourite?",
  favouriteHelp:
    "Your vote counts towards the People's Choice award. You can change it until voting closes.",
  chooseTeam: "Choose a team first.",
  saveVote: "Save my vote",
  savedVote: (team: string) => `✓ Your saved vote: ${team}`,
  changeNotSaved: "(change not saved yet)",

  // Admin page
  adminTitle: "Run the vote",
  states: enStates,
  loading: "Loading…",
  signedInAs: (name: string) => `Signed in as ${name}.`,
  judgeLoginHere: "This login is for a judge",
  goToVoting: "Go to the voting page",
  adminSignedOut:
    "You are no longer signed in here, because you signed in somewhere else or your password was reset. Sign out below, then sign in again.",
  adminNotReached:
    "We couldn't confirm that with the voting service. Check your connection, press Refresh to see the current state, then try again if needed.",
  /** The database explains a refusal in English. */
  refused: (message: string) => message,
  voting: "Voting",
  openVoting: "Open voting",
  reopenVoting: "Reopen voting",
  closeVoting: "Close voting",
  publishResults: "Publish the results",
  votingOpened: "Voting is open.",
  votingClosed: "Voting is closed.",
  resultsPublished: "The results are on the hackathon page.",
  confirmOpen: (teams: number) =>
    `Open voting with ${teams} ${teams === 1 ? "team" : "teams"}? After this, teams can't be added or removed.`,
  confirmReopen: "Reopen voting? Everything saved so far is kept.",
  confirmClose:
    "Close voting? You can reopen it until the results are published.",
  confirmCloseEarly: (judges: string) =>
    `These judges haven't scored every team: ${judges}. Close voting anyway? You can reopen it.`,
  confirmPublish:
    "Publish the results? Everyone will see them straight away, and this can't be undone.",
  working: "Working…",
  refresh: "Refresh",
  seeResults: "See the results",
  judges: "Judges",
  judgesHelp: (voted: number, codes: number) =>
    `Scores stay private. Here you only see who has finished. The audience has cast ${voted} of ${codes} votes.`,
  noJudges: "There are no judges yet.",
  allScored: "✓ All teams scored",
  teamsScored: (scored: number, total: number) =>
    `${scored} of ${total} teams scored`,
  notReadyYet: "Hasn't chosen a password yet",
  newPasswordFor: (name: string) => `New temporary password for ${name}`,
  confirmNewPassword: (name: string) =>
    `Give ${name} a new temporary password? Their current password stops working and they are signed out. Their scores are kept.`,
  hasNewPassword: (name: string) => `${name} has a new temporary password.`,
  userIdIs: "User ID:",
  temporaryPasswordIs: "Temporary password:",
  givePrivately: (name: string) =>
    `Give this to ${name} privately. It is shown only once, and they must choose their own password when they sign in.`,
  teams: "Teams",
  noTeams: "There are no teams yet.",
  remove: "Remove",
  removeTeam: (name: string) => `Remove ${name}`,
  confirmRemove: (name: string) => `Remove ${name}?`,
  teamRemoved: (name: string) => `${name} is removed.`,
  teamName: "Team name",
  teamDescription: "Short description (optional)",
  addTeam: "Add team",
  teamAdded: (name: string) => `${name} is added.`,
  teamNameMissing: "Enter the team's name.",
  teamsLocked: "Teams can't be added or removed once voting has opened.",

  // Results
  results: "Results",
  ranking: "Judges' ranking",
  rank: "Rank",
  team: "Team",
  outOf100: "Score out of 100",
  peoplesChoice: "People's Choice",
  jointWinners: "Joint winners:",
  chosenByAudience: "Chosen by the audience in a separate vote.",
};

export type HackathonText = typeof en;

const frStates: Record<State, string> = {
  not_open: "Le vote n'est pas encore ouvert",
  open: "Le vote est ouvert",
  closed: "Le vote est fermé",
  published: "Les résultats sont publiés",
};

/** Refusals from supabase/hackathon.sql and supabase/hackathon_admin.sql. */
const frRefusals: Record<string, string> = {
  "Results are published, so teams can no longer be changed.":
    "Les résultats sont publiés. Les équipes ne peuvent plus être modifiées.",
  "Voting has already opened, so teams can no longer be added or removed.":
    "Le vote a déjà été ouvert. Il n'est plus possible d'ajouter ou de retirer une équipe.",
  "Results are published, so voting cannot be reopened.":
    "Les résultats sont publiés. Le vote ne peut plus être rouvert.",
  "Voting is already open.": "Le vote est déjà ouvert.",
  "Add the teams before opening voting.":
    "Ajoutez les équipes avant d'ouvrir le vote.",
  "At least two active judges are needed, because one judge's scores would be identifiable.":
    "Il faut au moins deux juges actifs, car les notes d'un seul juge seraient identifiables.",
  "Results are published, so logins can no longer be changed.":
    "Les résultats sont publiés. Les accès ne peuvent plus être modifiés.",
  "Enter the team's name.": "Saisissez le nom de l'équipe.",
  "Use at most 100 characters for the name and 300 for the description.":
    "Utilisez au maximum 100 caractères pour le nom et 300 pour la description.",
  "That team is not in the list any more.":
    "Cette équipe n'est plus dans la liste.",
  "That judge is not in the list any more.":
    "Ce juge n'est plus dans la liste.",
  "There is already a team with that name.":
    "Il existe déjà une équipe avec ce nom.",
};

function frRefused(message: string): string {
  const known = frRefusals[message];
  if (known) return known;

  const state =
    /^(Voting is not open|Close voting before publishing)\. The current state is "(\w+)"\.$/.exec(
      message,
    );
  if (state) {
    const now = frStates[state[2] as State] ?? state[2];
    return state[1] === "Voting is not open"
      ? `Impossible de fermer le vote. État actuel\u00a0: ${now}.`
      : `Fermez le vote avant de publier. État actuel\u00a0: ${now}.`;
  }

  const unfinished =
    /^Not published\. (.+)\. Reopen voting, or ask a site maintainer to remove the judge\.$/s.exec(
      message,
    );
  if (unfinished) {
    const who = unfinished[1].replace(/ has not scored /g, " n'a pas noté ");
    return `Résultats non publiés. ${who}. Rouvrez le vote, ou demandez à un responsable du site de retirer le juge.`;
  }

  return `Action refusée. Message du service de vote (en anglais)\u00a0: ${message}`;
}

const fr: HackathonText = {
  eventName: "Hackathon Agritech & IA",
  backToHackathon: "Retour à la page du hackathon (en anglais)",
  checking: "Vérification…",
  saving: "Enregistrement…",
  signOut: "Se déconnecter",
  notReached:
    "Impossible de joindre le service de vote. Vérifiez votre connexion et réessayez.",
  unavailable:
    "Le vote n'est pas disponible pour le moment. Adressez-vous à un organisateur.",

  judgeSignIn: "Connexion des juges",
  adminSignIn: "Connexion administrateur",
  chooseNewPassword: "Choisissez un nouveau mot de passe",
  newPasswordHelp:
    "Avant de continuer, remplacez votre mot de passe temporaire par un mot de passe que vous seul(e) connaissez. Utilisez au moins 8 caractères.",
  newPassword: "Nouveau mot de passe",
  repeatPassword: "Répétez le nouveau mot de passe",
  userId: "Identifiant",
  password: "Mot de passe",
  showPassword: "Afficher le mot de passe",
  hidePassword: "Masquer le mot de passe",
  signIn: "Se connecter",
  saveAndContinue: "Enregistrer et continuer",
  enterLogin: "Saisissez votre identifiant et votre mot de passe.",
  passwordsDiffer:
    "Les deux nouveaux mots de passe sont différents. Saisissez-les à nouveau.",
  passwordNotConfirmed:
    "Impossible de confirmer votre nouveau mot de passe. Vérifiez votre connexion et réessayez. Si cela ne fonctionne pas, rechargez la page et connectez-vous avec le nouveau mot de passe.",
  login: {
    login_not_recognised:
      "Identifiant ou mot de passe non reconnu. Vérifiez les deux et réessayez. Si vous avez oublié votre mot de passe, adressez-vous à un organisateur.",
    locked:
      "Trop de mots de passe incorrects. Attendez deux minutes, puis réessayez ou adressez-vous à un organisateur.",
    password_length: "Choisissez un mot de passe de 8 à 72 caractères.",
    password_not_new:
      "Choisissez un mot de passe différent du mot de passe temporaire et de votre identifiant.",
  },

  voteTitle: "Vote",
  blocks: {
    code_not_recognised:
      "Code non reconnu. Comparez-le avec votre papier et réessayez. Les codes ne contiennent jamais 0, 1, I, L ou O.",
    not_open:
      "Le vote n'est pas encore ouvert. Gardez votre code et réessayez plus tard.",
    closed: "Le vote est fermé.",
    published: "Le vote est terminé et les résultats sont publiés.",
  },
  codeLabel: "Votre code de vote",
  codeHelp:
    "Il se trouve sur le papier qu'on vous a remis et ressemble à ABCDE-FGHJK.",
  enterCode: "Saisissez le code indiqué sur votre papier.",
  continue: "Continuer",
  iAmJudge: "Je suis juge\u00a0: me connecter",
  haveCode: "J'ai un code du public",
  signedInAsJudge: (name) => `Session ouverte au nom de ${name}`,
  checkAgain: "Vérifier à nouveau",
  judgeNotOpen:
    "Le vote n'est pas encore ouvert. Vérifiez à nouveau quand les organisateurs annonceront l'ouverture.",
  judgeSignedOut:
    "Votre session n'est plus active ici. Déconnectez-vous ci-dessous, puis reconnectez-vous.",
  adminLoginHere: "Cet accès est réservé à l'administration",
  goToAdmin: "Allez à la page d'administration",
  andSignInThere: "et connectez-vous.",
  differentCode: "Terminer et utiliser un autre code",
  notSaved: (reason) => `Non enregistré. ${reason}`,
  notSavedConnection:
    "Non enregistré. Le service de vote n'a pas pu confirmer. Vos choix sont toujours affichés\u00a0: vérifiez votre connexion et réessayez.",
  notSavedSignedOut:
    "Non enregistré. Votre session n'est plus active ici, car vous vous êtes connecté(e) ailleurs ou votre mot de passe a été réinitialisé. Déconnectez-vous ci-dessous, puis reconnectez-vous.",
  notSavedCode:
    "Non enregistré. Votre code ne fonctionne plus. Adressez-vous à un organisateur.",
  notSavedOther: "Non enregistré. Demandez de l'aide à un organisateur.",

  scoreTeams: "Notez les équipes",
  scoreHelp:
    "Donnez à chaque équipe une note de 1 (faible) à 10 (excellent) pour les quatre critères, puis enregistrez. Vous pouvez modifier vos notes jusqu'à la fermeture du vote.",
  scoredAll: "Vous avez noté toutes les équipes. Merci\u00a0!",
  scoredSome: (done, total, remaining) =>
    `Équipes notées\u00a0: ${done} sur ${total}. Il reste à noter\u00a0: ${remaining}.`,
  criteria: {
    technical_execution: {
      name: "Exécution technique",
      question:
        "Le prototype fonctionne-t-il\u00a0? L'IA fait-elle quelque chose d'utile, et pas seulement de décoratif\u00a0?",
    },
    africa_fit: {
      name: "Adaptation à l'Afrique",
      question:
        "L'outil est-il conçu pour les personnes et le contexte qu'il prétend servir\u00a0? Leur serait-il vraiment utile\u00a0?",
    },
    feasibility: {
      name: "Faisabilité",
      question:
        "Le périmètre est-il réaliste\u00a0? Une petite équipe pourrait-elle continuer le projet après le hackathon\u00a0?",
    },
    clarity_of_demo: {
      name: "Clarté de la démo",
      question:
        "Un juge non technique peut-il comprendre ce que fait l'outil, et pourquoi c'est important, en moins de deux minutes\u00a0?",
    },
  },
  weight: (percent) => `(${percent}\u00a0%)`,
  score: "Note",
  scoreMissing: "Choisissez une note de 1 à 10.",
  scoresMissing:
    "Non enregistré. Choisissez une note pour chaque critère signalé ci-dessous.",
  scoresInvalid: "Non enregistré. Vérifiez les notes signalées ci-dessous.",
  saveScores: (team) => `Enregistrer les notes de ${team}`,
  saved: "✓ Enregistré",
  unsavedChanges: "Vous avez des modifications non enregistrées.",

  chooseFavourite: "Choisissez votre équipe préférée",
  whichFavourite: "Quelle est votre équipe préférée\u00a0?",
  favouriteHelp:
    "Votre vote compte pour le Prix du public. Vous pouvez le modifier jusqu'à la fermeture du vote.",
  chooseTeam: "Choisissez d'abord une équipe.",
  saveVote: "Enregistrer mon vote",
  savedVote: (team) => `✓ Votre vote enregistré\u00a0: ${team}`,
  changeNotSaved: "(modification pas encore enregistrée)",

  adminTitle: "Gérer le vote",
  states: frStates,
  loading: "Chargement…",
  signedInAs: (name) => `Session ouverte au nom de ${name}.`,
  judgeLoginHere: "Cet accès est réservé à un juge",
  goToVoting: "Allez à la page de vote",
  adminSignedOut:
    "Votre session n'est plus active ici, car vous vous êtes connecté(e) ailleurs ou votre mot de passe a été réinitialisé. Déconnectez-vous ci-dessous, puis reconnectez-vous.",
  adminNotReached:
    "Le service de vote n'a pas pu confirmer. Vérifiez votre connexion, appuyez sur Actualiser pour voir l'état actuel, puis réessayez si nécessaire.",
  refused: frRefused,
  voting: "Vote",
  openVoting: "Ouvrir le vote",
  reopenVoting: "Rouvrir le vote",
  closeVoting: "Fermer le vote",
  publishResults: "Publier les résultats",
  votingOpened: "Le vote est ouvert.",
  votingClosed: "Le vote est fermé.",
  resultsPublished: "Les résultats sont sur la page du hackathon.",
  confirmOpen: (teams) =>
    `Ouvrir le vote avec ${teams} ${teams < 2 ? "équipe" : "équipes"}\u00a0? Ensuite, il ne sera plus possible d'ajouter ou de retirer une équipe.`,
  confirmReopen:
    "Rouvrir le vote\u00a0? Tout ce qui est déjà enregistré est conservé.",
  confirmClose:
    "Fermer le vote\u00a0? Vous pourrez le rouvrir tant que les résultats ne sont pas publiés.",
  confirmCloseEarly: (judges) =>
    `Ces juges n'ont pas noté toutes les équipes\u00a0: ${judges}. Fermer le vote quand même\u00a0? Vous pourrez le rouvrir.`,
  confirmPublish:
    "Publier les résultats\u00a0? Tout le monde les verra immédiatement, et cette action est définitive.",
  working: "En cours…",
  refresh: "Actualiser",
  seeResults: "Voir les résultats",
  judges: "Juges",
  judgesHelp: (voted, codes) =>
    `Les notes restent privées. Vous voyez seulement qui a terminé. Votes du public\u00a0: ${voted} sur ${codes}.`,
  noJudges: "Il n'y a pas encore de juges.",
  allScored: "✓ Toutes les équipes sont notées",
  teamsScored: (scored, total) =>
    `Équipes notées\u00a0: ${scored} sur ${total}`,
  notReadyYet: "N'a pas encore choisi de mot de passe",
  newPasswordFor: (name) => `Nouveau mot de passe temporaire pour ${name}`,
  confirmNewPassword: (name) =>
    `Donner un nouveau mot de passe temporaire à ${name}\u00a0? Son mot de passe actuel ne fonctionnera plus et sa session sera fermée. Ses notes sont conservées.`,
  hasNewPassword: (name) => `${name} a un nouveau mot de passe temporaire.`,
  userIdIs: "Identifiant\u00a0:",
  temporaryPasswordIs: "Mot de passe temporaire\u00a0:",
  givePrivately: (name) =>
    `Transmettez ces informations à ${name} en privé. Elles ne s'affichent qu'une seule fois, et il faudra choisir un nouveau mot de passe à la connexion.`,
  teams: "Équipes",
  noTeams: "Il n'y a pas encore d'équipes.",
  remove: "Retirer",
  removeTeam: (name) => `Retirer ${name}`,
  confirmRemove: (name) => `Retirer ${name}\u00a0?`,
  teamRemoved: (name) => `Équipe retirée\u00a0: ${name}.`,
  teamName: "Nom de l'équipe",
  teamDescription: "Courte description (facultatif)",
  addTeam: "Ajouter l'équipe",
  teamAdded: (name) => `Équipe ajoutée\u00a0: ${name}.`,
  teamNameMissing: "Saisissez le nom de l'équipe.",
  teamsLocked:
    "Il n'est plus possible d'ajouter ou de retirer une équipe une fois le vote ouvert.",

  results: "Résultats",
  ranking: "Classement des juges",
  rank: "Rang",
  team: "Équipe",
  outOf100: "Note sur 100",
  peoplesChoice: "Prix du public",
  jointWinners: "Ex æquo\u00a0:",
  chosenByAudience: "Choisi par le public lors d'un vote séparé.",
};

export const hackathonText: Record<Language, HackathonText> = { en, fr };
