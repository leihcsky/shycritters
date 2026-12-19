import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";
import { SeoFigure } from "@/components/seo/SeoFigure";
import {
  GUIDE_AUTHOR_JSONLD,
  GUIDE_AUTHOR_NAME,
  GUIDE_DATE_MODIFIED,
  GUIDE_DATE_MODIFIED_LABEL,
  GUIDE_DATE_PUBLISHED,
  GUIDE_PUBLISHER_JSONLD,
} from "@/lib/seo/guide-meta";

const TITLE = "What Is Shy Safari? How the Classroom Noise Game Works";
const DESCRIPTION =
  "What is Shy Safari? How the free classroom noise game works, first-use tips, microphone checks, why animals may not appear, and activity setups.";
const URL = "https://shycritters.com/guides/what-is-shy-safari/";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "what is shy safari",
    "shy safari classroom game",
    "how does shy safari work",
    "shy safari noise meter",
  ],
  alternates: { canonical: "/guides/what-is-shy-safari/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "article",
    images: [
      {
        url: "/seo/tools/shy-safari-live.webp",
        width: 1200,
        height: 750,
        alt: "Shy Safari savanna scene during a quiet classroom session",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/seo/tools/shy-safari-live.webp"],
  },
};

const faqs = [
  {
    question: "What is Shy Safari?",
    answer:
      "Shy Safari is a free browser classroom noise monitor. Teachers project a calm scene; while the class stays under a volume goal, shy animals appear one at a time. If the room stays too loud, the official site says animals run away by default, or the scene can pause.",
  },
  {
    question: "Why are no animals appearing?",
    answer:
      "The official site says the first animal needs 10 to 20 quiet seconds, then about one every five minutes of quiet work. Animals also stay away if the microphone is blocked, the volume goal is stricter than the activity, or the room has already triggered the too-loud reaction.",
  },
  {
    question: "Is Shy Safari free?",
    answer:
      "Yes. The official site and About page say there are no paywalls, ads, or premium version, and no account is required.",
  },
  {
    question: "Does Shy Safari record students?",
    answer:
      "The official site says the microphone is used only to measure loudness on the computer, and nothing is recorded, saved, or sent anywhere.",
  },
];

export default function WhatIsShySafariPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: TITLE,
      description: DESCRIPTION,
      datePublished: GUIDE_DATE_PUBLISHED,
      dateModified: GUIDE_DATE_MODIFIED,
      author: GUIDE_AUTHOR_JSONLD,
      publisher: GUIDE_PUBLISHER_JSONLD,
      image: "https://shycritters.com/seo/tools/shy-safari-live.webp",
      mainEntityOfPage: URL,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://shycritters.com/" },
        { "@type": "ListItem", position: 2, name: "Guides", item: "https://shycritters.com/guides/" },
        { "@type": "ListItem", position: 3, name: "What is Shy Safari?", item: URL },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ];

  return (
    <ContentPage
      currentPath="/guides/what-is-shy-safari/"
      eyebrow="Guide"
      title="What Is Shy Safari?"
      lead="Shy Safari is a free classroom noise game. Teachers put a calm scene on the projector; if the room stays calm, shy animals come out. This guide explains the official tool, then covers first-use setup, microphone problems, and why a class might see an empty scene."
      jsonLd={jsonLd}
      byline={{
        author: GUIDE_AUTHOR_NAME,
        authorHref: "/about/",
        updated: GUIDE_DATE_MODIFIED_LABEL,
        updatedIso: GUIDE_DATE_MODIFIED,
      }}
    >
      <p className="seo-note">
        Product facts below are taken from{" "}
        <a href="https://www.shysafari.com/" rel="noopener noreferrer">
          shysafari.com
        </a>{" "}
        and{" "}
        <a href="https://www.shysafari.com/about" rel="noopener noreferrer">
          the Shy Safari About page
        </a>
        , read on {GUIDE_DATE_MODIFIED_LABEL}. Classroom setup notes are
        practical checks for projector use, not extra claims from the official
        FAQ. Older GitHub notes still describe a pause-and-stay loud reaction;
        the live site is the source used here.
      </p>

      <section aria-labelledby="shy-what">
        <h2 id="shy-what">The short answer</h2>
        <p>
          Shy Safari is a browser classroom noise monitor. A teacher projects
          one of seven scenes. The computer microphone estimates room volume.
          While the class stays under the volume goal, shy animals — or, in deep
          space, telescope sightings — come out one at a time. The official
          description contrasts this with a bouncing noise meter: the reward for
          quiet work is the scene filling with life.
        </p>
        <p>
          It is free, needs no account, and is meant for a shared screen.
          Students do not need devices. Languages listed on the official site:
          English, Spanish, and French.
        </p>
        <SeoFigure
          src="/seo/tools/shy-safari-start.webp"
          width={1200}
          height={750}
          alt="Shy Safari start screen with Savanna selected and a Start button"
          caption="Hands-on check, 19 December 2026: the public Shy Safari start screen before the microphone session begins."
          priority
        />
      </section>

      <section aria-labelledby="shy-why">
        <h2 id="shy-why">Why teachers look it up</h2>
        <p>
          Many teachers first see a clip of animals appearing, then search for
          how the game actually behaves in a lesson. The official site lists
          independent work, reading time, tests, centers, and group work. The
          useful question is usually not “what is the savanna?” but “will this
          work on our board, and what should I do if nothing appears?”
        </p>
      </section>

      <section aria-labelledby="shy-how">
        <h2 id="shy-how">How a session behaves</h2>
        <p>
          The official how-to says the first animal appears after 10 to 20
          quiet seconds. After that, about one animal arrives every five minutes
          of quiet work, unless the teacher chooses Relaxed, Normal, Lively, or
          a custom number of minutes. Common animals appear more often; rare
          ones may not show up in every session. Each scene keeps its own
          collection.
        </p>
        <p>
          Short noises such as a knock or a dropped book are not treated as a
          loud spell. The official site says the room has to stay over the goal
          for about six seconds if it is just over, or about one second if it is
          much louder. Once the class quiets down, the scene clears within three
          seconds.
        </p>
        <p>
          When the room stays too loud, the scene clouds over and no new
          animals come out. By default, animals then run away. Teachers can
          choose Pause instead, which holds the scene still and waits for calm.
        </p>
        <SeoFigure
          src="/seo/tools/shy-safari-live.webp"
          width={1200}
          height={750}
          alt="Shy Safari savanna after Start, with a bird flying over an otherwise empty scene"
          caption="Hands-on check, 19 December 2026: a live savanna session after Start. The first animal can take 10 to 20 quiet seconds, so an empty opening scene is expected."
        />
      </section>

      <section aria-labelledby="shy-first">
        <h2 id="shy-first">First-use advice for teachers</h2>
        <ol>
          <li>
            Open{" "}
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              shysafari.com
            </a>{" "}
            on the computer that feeds the projector, not on a student laptop
            at the back of the room.
          </li>
          <li>
            Pick a scene, press Start, and allow the microphone when the
            browser asks. Tell the class the microphone measures loudness only.
          </li>
          <li>
            Spend two minutes teaching the cue: whisper, partner voice, and
            “too loud for this task.” Then set Silent, Independent, or Partner
            to match the activity.
          </li>
          <li>
            Leave the scene up long enough for the first animal. If the class
            stares at an empty savanna for the first 15 seconds, that wait is
            part of the official timing, not a failed start.
          </li>
          <li>
            If the default run-away reaction feels too sharp for a first
            lesson, switch to Pause in Settings before you rely on the tool
            during a test.
          </li>
        </ol>
        <p>
          Calibration is optional. The official site describes five seconds of
          silence and five seconds of normal talking. Use it when the meter
          feels mismatched to the room, not as a required first step.
        </p>
      </section>

      <section aria-labelledby="shy-mic">
        <h2 id="shy-mic">Microphone problems</h2>
        <p>
          The official FAQ says Shy Safari needs a computer with a microphone
          and a current browser such as Chrome, Edge, Firefox, or Safari.
          Laptops, Chromebooks, and interactive whiteboards can work. If the
          session never starts listening, check these classroom causes:
        </p>
        <ul>
          <li>
            The browser permission prompt was dismissed or blocked. Open the
            site settings from the lock or tune icon and set Microphone to
            Allow, then reload and press Start again.
          </li>
          <li>
            Another app is holding the microphone. Close video-call tools such
            as Zoom or Teams before projecting.
          </li>
          <li>
            The computer is using the wrong input. A classroom board may have
            no microphone of its own, so the laptop or USB mic has to be the
            selected device.
          </li>
          <li>
            School policy blocks microphones on student Chromebooks. Run the
            tool on the teacher device instead.
          </li>
          <li>
            The laptop is closed, muted at the system level, or sitting in a
            drawer. The microphone needs to hear the room, not the furniture.
          </li>
        </ul>
        <p>
          These are general browser and classroom checks. Shy Safari’s official
          pages we read do not publish a longer device-by-device repair guide.
        </p>
      </section>

      <section aria-labelledby="shy-missing">
        <h2 id="shy-missing">Why animals may not appear</h2>
        <ul>
          <li>
            <strong>The quiet stretch is still too short.</strong> Official
            timing is 10 to 20 seconds for the first animal, then about every
            five minutes.
          </li>
          <li>
            <strong>The goal is stricter than the activity.</strong> Partner
            talk on a Silent line will keep the scene empty even when students
            are working as asked.
          </li>
          <li>
            <strong>The room already counted as too loud.</strong> New animals
            wait while the scene is clouded. On the default setting, animals
            already out can leave.
          </li>
          <li>
            <strong>The pace is Relaxed, or a long custom interval.</strong>{" "}
            Later arrivals slow down even if the class is calm.
          </li>
          <li>
            <strong>You are waiting for a rare animal.</strong> The official
            site says rare creatures may not appear in every session.
          </li>
          <li>
            <strong>You switched scenes.</strong> Each scene keeps its own
            animals, so a full savanna collection does not fill the reef.
          </li>
          <li>
            <strong>The microphone is not actually listening.</strong> If Start
            never received permission, the scene cannot respond to quiet work.
          </li>
        </ul>
      </section>

      <section aria-labelledby="shy-activities">
        <h2 id="shy-activities">Using it in different classroom activities</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Starting setups based on the official activity goals, plus
              classroom notes for first use.
            </caption>
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Starting goal</th>
                <th scope="col">Practical note</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Silent work or tests</td>
                <td>Silent</td>
                <td>
                  Teach the cue before the test starts. Pause may be calmer
                  than animals running off mid-paper.
                </td>
              </tr>
              <tr>
                <td>Independent work or reading</td>
                <td>Independent, quiet whispers</td>
                <td>
                  Wait for the first animal before deciding the tool “isn’t
                  working.” A five-minute later pace is normal.
                </td>
              </tr>
              <tr>
                <td>Partner or group talk</td>
                <td>Partner work, conversation voices</td>
                <td>
                  Raise the line when the task needs talk. Leaving the silent
                  goal in place empties the scene during ordinary discussion.
                </td>
              </tr>
              <tr>
                <td>Centers or stations</td>
                <td>Independent or Partner, depending on the station</td>
                <td>
                  Change the goal when the task changes. One line cannot fit
                  silent reading and group building at the same time.
                </td>
              </tr>
              <tr>
                <td>Whole-class discussion or presentations</td>
                <td>Usually turn the game off</td>
                <td>
                  A quiet-reward scene fights the purpose of presenting. Use it
                  for the minutes when volume itself is the problem.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          A noise game still cannot tell whether students are learning. A quiet
          room can be off task, and a lively room can be working.
        </p>
      </section>

      <section aria-labelledby="shy-limits">
        <h2 id="shy-limits">Practical limits</h2>
        <ul>
          <li>
            Like other browser meters, it is not a calibrated decibel
            instrument. The goal is relative to the room and device.
          </li>
          <li>
            Settings stay in that browser, according to the official FAQ.
            Clearing site data would remove them. Cloud backup is not described
            on the official pages we read.
          </li>
          <li>
            Some third-party pages describe Shy Safari as a paid iPad app. That
            does not match the official site we read.
          </li>
        </ul>
      </section>

      <section aria-labelledby="shy-similar">
        <h2 id="shy-similar">If you need a different kind of cue</h2>
        <p>
          Teachers looking up how Shy Safari works often also want to know what
          else exists. These are different jobs, not a ranking:
        </p>
        <ul>
          <li>
            <strong>Reactive meters.</strong>{" "}
            <a href="https://bouncyballs.org/" rel="noopener noreferrer">
              Bouncy Balls
            </a>{" "}
            makes objects bounce as the room gets louder.
          </li>
          <li>
            <strong>Dashboard bars.</strong>{" "}
            <a href="https://classroomscreen.com/widgets/sound-level" rel="noopener noreferrer">
              Classroomscreen Sound level
            </a>{" "}
            sits beside timers and other board widgets.
          </li>
          <li>
            <strong>Toolkit meters.</strong>{" "}
            <a href="https://www.classdojo.com/toolkit/noisemeter/" rel="noopener noreferrer">
              ClassDojo Noise Meter
            </a>{" "}
            lives inside a ClassDojo teacher account.
          </li>
          <li>
            <strong>Numeric estimators.</strong>{" "}
            <a href="https://realtimesoundmeter.org/" rel="noopener noreferrer">
              RealTimeSoundMeter.org
            </a>{" "}
            shows a dB-style number, history, and a frequency view. The site
            itself says the reading is a reference-only estimate, not a
            calibrated measurement.
          </li>
        </ul>
        <p>
          For a teacher-by-teacher comparison, see{" "}
          <Link href="/guides/best-classroom-noise-meters/">
            best classroom noise meters
          </Link>
          . If you already use Shy Safari and want a different quiet-reward
          game, the{" "}
          <Link href="/shy-safari-alternative/">Shy Safari alternative</Link>{" "}
          page compares scene choice, pace, and class progress.
        </p>
      </section>

      <section aria-labelledby="shy-faq">
        <h2 id="shy-faq">Quick answers</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="shy-sources">
        <h2 id="shy-sources">Sources</h2>
        <ul className="seo-sources">
          <li>
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              Shy Safari — free classroom noise level monitor
            </a>
          </li>
          <li>
            <a href="https://www.shysafari.com/about" rel="noopener noreferrer">
              About Shy Safari
            </a>
          </li>
          <li>
            <a href="https://www.teacher.dev/apps/shy-safari/" rel="noopener noreferrer">
              Shy Safari on teacher.dev
            </a>
          </li>
          <li>
            <a
              href="https://github.com/teacherdotdev/shy-safari"
              rel="noopener noreferrer"
            >
              teacherdotdev/shy-safari on GitHub
            </a>{" "}
            — useful background; loud-reaction wording can lag the live site.
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
