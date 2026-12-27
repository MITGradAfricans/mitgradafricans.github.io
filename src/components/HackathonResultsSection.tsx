import { HackathonResults } from "../services/hackathonVoting";
import { LanguageSwitch, useHackathonText } from "./HackathonLanguage";

function HackathonResultsSection({ results }: { results: HackathonResults }) {
  const { language, t } = useHackathonText();
  const winners = results.peoples_choice;

  return (
    <section
      className="hackathon-section"
      aria-labelledby="hackathon-results"
      lang={language}
    >
      <LanguageSwitch />
      <h2 id="hackathon-results">{t.results}</h2>
      <h3>{t.ranking}</h3>
      <table className="hackathon-ranking">
        <thead>
          <tr>
            <th scope="col">{t.rank}</th>
            <th scope="col">{t.team}</th>
            <th scope="col">{t.outOf100}</th>
          </tr>
        </thead>
        <tbody>
          {results.ranking.map(({ team, score, rank }) => (
            <tr key={team}>
              <td>{rank}</td>
              <th scope="row">{team}</th>
              <td>
                {score.toLocaleString(language, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {winners.length > 0 && (
        <div className="hackathon-peoples-choice">
          <h3>{t.peoplesChoice}</h3>
          <p>
            {winners.length > 1 && `${t.jointWinners} `}
            <strong>{winners.join(", ")}</strong>
          </p>
          <p>{t.chosenByAudience}</p>
        </div>
      )}
    </section>
  );
}

export default HackathonResultsSection;
