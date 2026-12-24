import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import wonderBurundiLogo from "../assets/images/hackathon/wonder-burundi-initiatives.webp";
import Footer from "../components/Footer";
import HackathonResultsSection from "../components/HackathonResultsSection";
import HeroSection from "../components/HeroSection";
import {
  getRegistrationState,
  hackathon,
  hackathonSessions,
  hackathonTrainers,
  judgingCriteria,
  onlineSession,
} from "../constants/hackathon";
import { savedResults } from "../constants/hackathonResults";
import { fetchResults, isVotingConfigured } from "../services/hackathonVoting";

function Registration() {
  const state = getRegistrationState();

  if (state === "eventEnded") {
    return (
      <p className="hackathon-registration-note">
        This event has ended. Thank you to everyone who took part.
      </p>
    );
  }

  if (state === "comingSoon") {
    return (
      <p className="hackathon-registration-note">
        Registration details are coming soon. Only {hackathon.spots} spots are
        available.
      </p>
    );
  }

  if (state === "registrationClosed") {
    return (
      <p className="hackathon-registration-note">
        Online registration has closed. The hackathon runs until 5:00 PM on
        December 27.
      </p>
    );
  }

  return (
    <>
      <a
        href={hackathon.registrationUrl}
        className="btn hackathon-register"
        target="_blank"
        rel="noreferrer"
      >
        Register for the hackathon
      </a>
      <p className="hackathon-registration-note">
        Only {hackathon.spots} spots available.
      </p>
      <p className="hackathon-registration-detail">
        {hackathon.registrationNote}
      </p>
    </>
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
        <Registration />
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
            <dd>
              {hackathon.hours}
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
            <dd>Only {hackathon.spots} spots</dd>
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
            Training sessions in the morning, {hackathon.trainingHours},{" "}
            {hackathon.timeZoneLabel}
          </p>
          <ol>
            {hackathonSessions.map(({ time, topic, trainers, icon }) => (
              <li key={topic}>
                <i className={`fas ${icon}`} aria-hidden="true"></i>
                <span>{time}</span>
                <h3>{topic}</h3>
                <span>with {trainers}</span>
              </li>
            ))}
          </ol>
          {Date.now() < new Date(onlineSession.endsAt).getTime() && (
            <div className="hackathon-online">
              <div>
                <h3>Online session: {onlineSession.title}</h3>
                <p lang="fr">{onlineSession.titleFr}</p>
                <p>
                  {onlineSession.when}, {hackathon.timeZoneLabel}. Open to
                  everyone.
                </p>
              </div>
              <a
                href={onlineSession.url}
                className="btn hackathon-register"
                target="_blank"
                rel="noreferrer"
              >
                Join on Teams
              </a>
            </div>
          )}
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
