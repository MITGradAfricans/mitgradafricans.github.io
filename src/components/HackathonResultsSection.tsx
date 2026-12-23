import { HackathonResults } from "../services/hackathonVoting";

function HackathonResultsSection({ results }: { results: HackathonResults }) {
  const winners = results.peoples_choice;

  return (
    <section className="hackathon-section" aria-labelledby="hackathon-results">
      <h2 id="hackathon-results">Results</h2>
      <h3>Judges' ranking</h3>
      <table className="hackathon-ranking">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Team</th>
            <th scope="col">Score out of 100</th>
          </tr>
        </thead>
        <tbody>
          {results.ranking.map(({ team, score, rank }) => (
            <tr key={team}>
              <td>{rank}</td>
              <th scope="row">{team}</th>
              <td>{score.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {winners.length > 0 && (
        <div className="hackathon-peoples-choice">
          <h3>People's Choice</h3>
          <p>
            {winners.length > 1 && "Joint winners: "}
            <strong>{winners.join(", ")}</strong>
          </p>
          <p>Chosen by the audience in a separate vote.</p>
        </div>
      )}
    </section>
  );
}

export default HackathonResultsSection;
