"use client";

import type { ReactNode } from "react";
import { MotionConfig, motion } from "framer-motion";
import { DueDates, type DueDay } from "@/components/dashboard/duedates";
import ImageryCard from "@/components/ui/imagery-card";
import { TEAM } from "@/components/data/team";
import "./landing-sections.css";

/*
 * The landing page sections below the hero story.
 * Styled with BEM classes in landing-sections.css (no Tailwind here).
 * Copy rules: only claims from content/facts.md. Anything unproven is [PLACEHOLDER].
 */

/** The three problems, each shown as a pop-up window that appears on scroll. */
const PROBLEMS = [
  {
    id: "slow",
    title: "Too Much Time Wasted in Reading and Sorting",
    body: "Reading every contract and copying dates into a spreadsheet eats the whole afternoon.",
    image: <ClockImage />,
  },
  {
    id: "tracking",
    title: "Too many documents to track",
    body: "Deposits, balances, renewals. Every partner has their own dates, and they all pile up.",
    image: <PileImage />,
  },
  {
    id: "forgetting",
    title: "Documents and Files can easily be forgotten, missed or lost",
    body: "Sticky notes and inbox searches. Sooner or later a payment slips past.",
    image: <StickyImage />,
  },
] as const;

/** The demo, cut into steps. Each step answers one of the problems above. */
const STEPS = [
  {
    id: "upload",
    solves: "Takes too long",
    title: "Upload the contract",
    video: "/Demo1.mov",
    body: "Drop in a PDF or Word file. Tu-Do fills in the partner, event, amount and payment schedule for you to check.",
  },
  {
    id: "tasks",
    solves: "Too much to track",
    title: "Contract Details become tasks",
    video: "/Demo2.mov",
    body: "Every unpaid payment turns into a task on the calendar, automatically.",
  },
  {
    id: "stay",
    solves: "Things get forgotten",
    title: "Nothing slips past",
    video: "/Demo3.mov",
    body: "Tick a deliverable on the contract and its task ticks too. Renewal dates show up as reminders, and every change is logged.",
  },
] as const;

const FAQS = [
  {
    q: "Can anyone use this?",
    a: "Yes. Tu-Do is built so someone new to the team, like a short-term intern, can find their way around without training. It works on phone, laptop and desktop.",
  },
  {
    q: "Does the document reader only work for contracts?",
    a: "For now, yes. It is made for sponsorship contracts: it looks for the partner, event, amount and payment dates. Other kinds of documents are not supported yet.",
  },
] as const;

/** Data for upcoming schedule */

const DUE_THIS_WEEK: DueDay[] = [
  { date: "2026-12-07", label: "Deposit due" },
  { date: "2026-12-08", label: "Send E-blast" },
  { date: "2026-12-09", label: "Send logo files" },
  { date: "2026-12-10", label: "Deliver newsletter" },
  { date: "2026-12-11", label: "Balance due" },
  { date: "2026-12-12", label: "Update web page" },
  { date: "2026-12-13", label: "Renewal reminder" },
];

/** Fades and lifts a block in once it scrolls into view. */
function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Problem & solution, demo video, demo steps (USP), testimonial, team, closing CTA
 * and FAQs. `cta` is the Start now button from the landing page.
 */
export function LandingSections({ cta }: { cta: ReactNode }) {
  return (
    // "user": anyone with reduced motion turned on gets no movement, only fades.
    <MotionConfig reducedMotion='user'>
      {/* Problem & solution */}
      <section
        className='lp-problem'
        aria-labelledby='lp-problem-title'
      >
        <div className='lp-section__inner'>
          <p className='lp-section__kicker'>The problem</p>
          <h2
            id='lp-problem-title'
            className='lp-section__title'
          >
            Sponsorship contracts are a lot to keep up with.
          </h2>

          <ul className='lp-problem__popups'>
            {PROBLEMS.map((p, i) => (
              <motion.li
                key={p.id}
                className={`lp-popup lp-popup--${p.id}`}
                initial={{ opacity: 0, scale: 0.85, y: 30 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 20,
                  delay: i * 0.18,
                }}
              >
                <div
                  className='lp-popup__bar'
                  aria-hidden='true'
                >
                  <span className='lp-popup__dot' />
                  <span className='lp-popup__dot' />
                  <span className='lp-popup__dot' />
                </div>
                <div
                  className='lp-popup__image'
                  aria-hidden='true'
                >
                  {p.image}
                </div>
                <h3 className='lp-popup__title'>{p.title}</h3>
                <p className='lp-popup__body'>{p.body}</p>
              </motion.li>
            ))}
          </ul>
        </div>
      </section>

      {/* Solution */}
      <section
        className='lp-solution'
        aria-labelledby='lp-solution-title'
      >
        <Reveal className='lp-section__inner lp-solution__inner'>
          <h2
            id='lp-solution-title'
            className='lp-solution__title'
          >
            The solution
          </h2>
          <p className='lp-solution__text'>
            Tu-Do reads the contract and turns it into tasks, so the dates live
            in one calendar instead of in your head.
          </p>
        </Reveal>
      </section>

      {/* Introduction: demo video */}
      <section
        className='lp-demo'
        aria-labelledby='lp-demo-title'
      >
        <div className='lp-section__inner'>
          <p className='lp-section__kicker'>Meet Tu-Do</p>
          <h2
            id='lp-demo-title'
            className='lp-section__title'
          >
            See it in two minutes.
          </h2>
          <Reveal className='lp-demo__video'>
            {/* Swap this placeholder for a <video> once the demo is recorded. */}
            <div
              className='lp-demo__placeholder'
              role='img'
              aria-label='Demo video coming soon'
            >
              <span
                className='lp-demo__play'
                aria-hidden='true'
              />
              <span className='lp-demo__label'>[PLACEHOLDER] Demo video</span>
            </div>
          </Reveal>
        </div>
      </section>
      <section
        className='lp-week'
        aria-labelledby='lp-week-title'
      >
        <div className='lp-sectioninner'>
          <p className='lp-sectionkicker'>Got something due this week?</p>
          <h2
            id='lp-week-title'
            className='lp-sectiontitle'
          >
            Everything that's due this week is on one page.
          </h2>
          <Reveal className='lp-weekstrip'>
            <DueDates days={DUE_THIS_WEEK} />
          </Reveal>
        </div>
      </section>
      {/* USP: the demo cut into steps */}
      <section
        className='lp-steps'
        aria-labelledby='lp-steps-title'
      >
        <div className='lp-section__inner'>
          <p className='lp-section__kicker'>How it helps</p>
          <h2
            id='lp-steps-title'
            className='lp-section__title'
          >
            Contracts in. Tasks out.
          </h2>

          <ol className='lp-steps__list'>
            {STEPS.map((s, i) => (
              <li
                key={s.id}
                className='lp-steps__item'
              >
                <Reveal
                  className='lp-step'
                  delay={i * 0.1}
                >
                  <div className='lp-step__clip'>
                    {/* Short silent screen recording of this step, looping. */}
                    <video
                      className='lp-step__video'
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload='metadata'
                      aria-label={`Demo: ${s.title}`}
                    >
                      {/* The .mov files are H.264, so the mp4 type lets Chrome play them too. */}
                      <source
                        src={s.video}
                        type='video/mp4'
                      />
                    </video>
                    <span
                      className='lp-step__number'
                      aria-hidden='true'
                    >
                      {i + 1}
                    </span>
                  </div>
                  <p className='lp-step__solves'>Fixes: {s.solves}</p>
                  <h3 className='lp-step__title'>{s.title}</h3>
                  <p className='lp-step__body'>{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Testimonial */}
      <section
        className='lp-testimonial'
        aria-label='What our client says'
      >
        <div className='lp-section__inner'>
          <Reveal>
            <figure className='lp-testimonial__card'>
              <blockquote className='lp-testimonial__quote'>
                <p>
                  &ldquo;As a non-profit hosting over 50 events a year, we rely
                  heavily on our sponsors to help us bring best-in-class
                  programming to our community. Tracking and fulfilling all of
                  those commitments used to feel nearly impossible, but Tu-Do
                  has been a game-changer.&rdquo;
                </p>
              </blockquote>
              <figcaption className='lp-testimonial__author'>
                <span
                  className='lp-testimonial__avatar'
                  aria-hidden='true'
                >
                  N
                </span>
                <span>
                  <span className='lp-testimonial__name'>Nicole</span>
                  <span className='lp-testimonial__role'>
                    Membership Mamager{" "}
                  </span>
                </span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="lp-team">
        <div className="lp-section__inner">
          <h2 id="lp-team-title" className="lp-section__title">
            Our Team
          </h2>
          <p className="lp-section__team">TU-DO team</p>

          <ul className="lp-team__grid">
            {TEAM.map((person, i) => (
              <li key={person.heading} className="lp-team__item">
                <Reveal delay={i * 0.1}>
                  <ImageryCard {...person} />
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closing CTA */}
      <section
        className='lp-closing'
        aria-labelledby='lp-closing-title'
      >
        <div className='lp-section__inner lp-closing__inner'>
          <h2
            id='lp-closing-title'
            className='lp-closing__title'
          >
            Start using Tu-Do today and never miss a task again
          </h2>
          <div className='lp-closing__action'>{cta}</div>
        </div>
      </section>

      {/* FAQs */}
      <section
        className='lp-faq'
        aria-labelledby='lp-faq-title'
      >
        <div className='lp-section__inner lp-faq__inner'>
          <h2
            id='lp-faq-title'
            className='lp-section__title'
          >
            Questions
          </h2>
          <div className='lp-faq__list'>
            {FAQS.map((f) => (
              <details
                key={f.q}
                className='lp-faq__item'
              >
                <summary className='lp-faq__question'>{f.q}</summary>
                <p className='lp-faq__answer'>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

/* Pop-up images. Simple drawings for now; swap for real images later. */

function ClockImage() {
  return (
    <svg
      viewBox='0 0 120 80'
      className='lp-popup__svg'
    >
      <circle
        cx='60'
        cy='40'
        r='28'
        fill='#fff'
        stroke='#001D3D'
        strokeWidth='4'
      />
      <path
        d='M60 22v18l12 8'
        fill='none'
        stroke='#FFC300'
        strokeWidth='4'
        strokeLinecap='round'
      />
      <path
        d='M22 18l-8-6M98 18l8-6'
        stroke='#001D3D'
        strokeWidth='4'
        strokeLinecap='round'
      />
    </svg>
  );
}

function PileImage() {
  return (
    <svg
      viewBox='0 0 120 80'
      className='lp-popup__svg'
    >
      <rect
        x='26'
        y='20'
        width='48'
        height='56'
        rx='3'
        fill='#E8EDF5'
        stroke='#001D3D'
        strokeWidth='3'
        transform='rotate(-10 50 48)'
      />
      <rect
        x='40'
        y='14'
        width='48'
        height='56'
        rx='3'
        fill='#fff'
        stroke='#001D3D'
        strokeWidth='3'
        transform='rotate(6 64 42)'
      />
      <rect
        x='34'
        y='8'
        width='48'
        height='56'
        rx='3'
        fill='#fff'
        stroke='#001D3D'
        strokeWidth='3'
      />
      <path
        d='M42 22h32M42 32h32M42 42h20'
        stroke='#FFC300'
        strokeWidth='3'
        strokeLinecap='round'
      />
      <circle
        cx='92'
        cy='16'
        r='10'
        fill='#DC2626'
      />
      <text
        x='92'
        y='20.5'
        textAnchor='middle'
        fontSize='12'
        fontWeight='700'
        fill='#fff'
      >
        9
      </text>
    </svg>
  );
}

function StickyImage() {
  return (
    <svg
      viewBox='0 0 120 80'
      className='lp-popup__svg'
    >
      <rect
        x='20'
        y='14'
        width='40'
        height='40'
        fill='#FDE68A'
        transform='rotate(-8 40 34)'
      />
      <rect
        x='56'
        y='22'
        width='40'
        height='40'
        fill='#FDE68A'
        transform='rotate(10 76 42)'
      />
      <text
        x='38'
        y='40'
        textAnchor='middle'
        fontSize='16'
        fontWeight='700'
        fill='#001D3D'
        transform='rotate(-8 40 34)'
      >
        ??
      </text>
      <text
        x='76'
        y='48'
        textAnchor='middle'
        fontSize='11'
        fontWeight='700'
        fill='#DC2626'
        transform='rotate(10 76 42)'
      >
        To Do?
      </text>
    </svg>
  );
}
