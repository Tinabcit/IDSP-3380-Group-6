import Link from "next/link";

import { TudoLogo } from "@/components/app-shell/tudo-logo";
import ImageryCard from "@/components/ui/imagery-card";
import { TEAM } from "@/components/data/team";

import "./about-page.css";

/*
 * The About page template: what Tu-Do is, who it is for (the Tri-Cities),
 * the client we built it with, and the team. Styled with BEM classes in about-page.css.
 * Copy rules: only claims from content/facts.md.
 */

/** What Tu-Do does, one line each. All from content/facts.md. */
const FEATURES = [
  "Upload a contract as a PDF or Word file.",
  "Tu-Do fills in the partner, event, amount and payment schedule for you to check.",
  "Every unpaid payment becomes a task on the calendar.",
  "Each contract keeps a history of who changed what.",
  "It works on phone, laptop and desktop.",
] as const;

/** Our client: two photos, shown with the same card as the team. */
const CLIENT = [
  {
    image: "/Nicole-headshot.png",
    heading: "Nicole",
    subheading: "Membership Manager",
  },
  {
    image: "/Nicole.JPG",
    heading: "Nicole at work",
    subheading: "Tri-Cities Chamber of Commerce",
  },
] as const;

/**
 * About page: a simple header, then four sections
 * (what Tu-Do is, the Tri-Cities, our client, and the team).
 */
export function AboutPage() {
  return (
    <div className="about">
      {/* Header: logo back to the landing page */}
      <header className="about__header">
        <Link href="/" className="about__home" aria-label="Tu-Do home">
          <TudoLogo alt="Tu-Do logo" className="h-10" />
          <span>Tu-Do</span>
        </Link>
        <Link href="/" className="about__back">
          Back to home
        </Link>
      </header>

      <main className="about__main">
        <h1 className="about__title">About Tu-Do</h1>

        {/* What Tu-Do is */}
        <section className="about__section" aria-labelledby="about-what">
          <h2 id="about-what" className="about__heading">
            What is Tu-Do?
          </h2>
          <p className="about__text">
            Tu-Do turns sponsorship contracts into tasks. Upload a signed
            contract, check what Tu-Do found, and every payment shows up on one
            shared calendar, so nothing slips through the cracks.
          </p>
          <ul className="about__list">
            {FEATURES.map((feature) => (
              <li key={feature} className="about__list-item">
                {feature}
              </li>
            ))}
          </ul>
        </section>

        {/* The Tri-Cities */}
        <section className="about__section" aria-labelledby="about-tri-cities">
          <h2 id="about-tri-cities" className="about__heading">
            What are the Tri-Cities?
          </h2>
          <p className="about__text">
            The Tri-Cities are Coquitlam, Port Coquitlam and Port Moody, three
            neighbouring cities in Metro Vancouver, British Columbia, along with
            the villages of Anmore and Belcarra.
          </p>
          <p className="about__text">
            The Tri-Cities Chamber of Commerce is a non-profit that supports
            local businesses in the area. Its events rely on sponsors, and every
            sponsor comes with a contract full of payments and promises to keep
            track of. Tu-Do is being built with the Chamber to make that easier.
          </p>
        </section>

        {/* Our client */}
        <section className="about__section" aria-labelledby="about-client">
          <h2 id="about-client" className="about__heading">
            Who we built it with
          </h2>
          <p className="about__text">
            Nicole manages memberships at the Tri-Cities Chamber of Commerce.
            The Chamber told us what slows their team down, and Tu-Do is shaped
            around that: quick contract entry, easy navigation for new interns,
            and a clear record of who changed what.
          </p>
          <ul className="about__cards">
            {CLIENT.map((photo) => (
              <li key={photo.image} className="about__card">
                <ImageryCard {...photo} />
              </li>
            ))}
          </ul>
        </section>

        {/* The team: same cards and data as the landing page */}
        <section className="about__section" aria-labelledby="about-team">
          <h2 id="about-team" className="about__heading">
            Meet the team
          </h2>
          <ul className="about__cards">
            {TEAM.map((person) => (
              <li key={person.heading} className="about__card">
                <ImageryCard {...person} />
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
