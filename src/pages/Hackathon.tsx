import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import wonderBurundiLogo from "../assets/images/hackathon/wonder-burundi-initiatives.webp";
import Footer from "../components/Footer";
import HackathonResultsSection from "../components/HackathonResultsSection";
import HeroSection from "../components/HeroSection";
import {
  hackathon,
  hackathonSessions,
  hackathonTrainers,
  hasEnded,
  judgingCriteria,
  onlineSessions,
} from "../constants/hackathon";
import { savedResults } from "../constants/hackathonResults";
import { fetchResults, isVotingConfigured } from "../services/hackathonVoting";

function RegistrationNote() {
  return (
    <p className="hackathon-registration-note">
      {hasEnded(hackathon.endsAt)
        ? "This event has ended. Thank you to everyone who took part."
        : `Registration is closed. All ${hackathon.spots} spots are filled.`}
    </p>
  );
}

function Hackathon() {
  const [results, setResults] = useState(savedResults);

  useEffect(() => {
    if (savedResults || !isVotingConfigured) return;
    let active = true;
    fetchResults()
      .then((published) => active && setResults(published))
      .catch(() => {
        // Results are extra: the rest of the page works without them.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="hackathon-page">
      <HeroSection
        sectionClassName="hackathon-hero"
        contentClassName="hackathon-hero-content"
      >
        <p className="hackathon-eyebrow">
          {hackathon.dates} · {hackathon.city}
        </p>
        <h2 className="hero-headline">
          Agritech &amp; <span className="hackathon-highlight">AI</span>{" "}
          Hackathon
        </h2>
        <p className="hackathon-tagline">{hackathon.tagline}</p>
        <RegistrationNote />
        <div className="hackathon-partners">
          <img src={wonderBurundiLogo} alt="" width={857} height={432} />
          <p>
            {hackathon.partners[0]} in partnership with {hackathon.partners[1]}
          </p>
        </div>
      </HeroSection>
      <div className="hackathon-stripe" aria-hidden="true" />

      {results && <HackathonResultsSection results={results} />}

      <section className="hackathon-section" aria-labelledby="hackathon-details">
        <h2 id="hackathon-details">Event Details</h2>
        <dl className="hackathon-facts">
          <div>
            <dt>
              <i className="fas fa-calendar-alt" aria-hidden="true"></i> Dates
            </dt>
            <dd>{hackathon.dates}</dd>
          </div>
          <div>
            <dt>
              <i className="fas fa-clock" aria-hidden="true"></i> Hours
            </dt>
            {hackathon.hours.map((day) => (
              <dd key={day}>{day}</dd>
            ))}
            <dd>
              <span>{hackathon.timeZoneLabel}</span>
            </dd>
          </div>
          <div>
            <dt>
              <i className="fas fa-map-marker-alt" aria-hidden="true"></i> Venue
            </dt>
            <dd>{hackathon.venue}</dd>
          </div>
          <div>
            <dt>
              <i className="fas fa-users" aria-hidden="true"></i> Places
            </dt>
            <dd>{hackathon.spots} spots, all filled</dd>
          </div>
        </dl>
      </section>

      <section className="hackathon-section" aria-labelledby="hackathon-trainers">
        <h2 id="hackathon-trainers">Our Trainers</h2>
        <ul className="hackathon-trainers">
          {hackathonTrainers.map(({ name, brand, expertise, photo }) => (
            <li key={name}>
              {photo ? (
                <img src={photo} alt={`Portrait of ${name}`} />
              ) : (
                <div className="hackathon-photo-placeholder" aria-hidden="true">
                  {name.charAt(0)}
                </div>
              )}
              <h3>
                {name}
                {brand && <span> · {brand}</span>}
              </h3>
              <p>{expertise}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="hackathon-section" aria-labelledby="hackathon-program">
        <div className="hackathon-program">
          <h2 id="hackathon-program">Training Program</h2>
          <p>
            Training sessions, {hackathon.trainingHours},{" "}
            {hackathon.timeZoneLabel}.
            {hackathonSessions.some(
              ({ online }) => online && !hasEnded(online.endsAt),
            ) && " The training links are for Saturday, December 26. The program is running 2 hours late, and these are the new times."}
          </p>
          <ol>
            {hackathonSessions.map(({ time, topic, trainers, icon, online }) => (
              <li key={topic}>
                <i className={`fas ${icon}`} aria-hidden="true"></i>
                <span>{time}</span>
                <h3>{topic}</h3>
                <span>with {trainers}</span>
                {online && !hasEnded(online.endsAt) && (
                  <a
                    href={online.url}
                    className="btn hackathon-register hackathon-join"
                    aria-label={`Join on Teams: ${topic}, Saturday, December 26`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Join on Teams
                  </a>
                )}
              </li>
            ))}
          </ol>
          {onlineSessions
            .filter(({ endsAt }) => !hasEnded(endsAt))
            .map(({ title, titleFr, when, url }) => (
              <div key={url} className="hackathon-online">
                <div>
                  <h3>Online session: {title}</h3>
                  <p lang="fr">{titleFr}</p>
                  <p>
                    {when}, {hackathon.timeZoneLabel}. Open to everyone.
                  </p>
                </div>
                <a
                  href={url}
                  className="btn hackathon-register"
                  aria-label={`Join on Teams: ${title}, ${when}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Join on Teams
                </a>
              </div>
            ))}
        </div>
      </section>

      <section className="hackathon-section" aria-labelledby="hackathon-judging">
        <h2 id="hackathon-judging">Judging Criteria</h2>
        <ul className="hackathon-criteria">
          {judgingCriteria.map(({ name, weight, question }) => (
            <li key={name}>
              <strong className="hackathon-weight">{weight}%</strong>
              <div>
                <h3>{name}</h3>
                <p>{question}</p>
              </div>
            </li>
          ))}
        </ul>
        {!results && (
          <p className="hackathon-vote-link">
            Have a voting code? <Link to="/hackathon/vote">Go to the voting page</Link>
          </p>
        )}
        <p className="hackathon-slogan">{hackathon.slogan}</p>
      </section>

      <Footer />
    </div>
  );
}

export default Hackathon;
