import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

const TITLE = "What Is Shy Safari? How the Classroom Noise Game Works";
const DESCRIPTION =
  "What is Shy Safari? A free classroom noise game: quiet work brings shy animals onto the projector. How it works, how to start, limits, and similar tools.";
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
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
  },
};

const faqs = [
  {
    question: "What is Shy Safari?",
    answer:
      "Shy Safari is a free browser classroom noise monitor. Teachers project a calm scene; while the class stays under a volume goal, shy animals appear one at a time. If the room stays too loud, the official site says animals run away by default, or the scene can pause.",
  },
  {
    question: "How does the Shy Safari noise meter work?",
    answer:
      "The computer microphone estimates how loud the room is. Teachers set Silent, Independent, or Partner work, or drag the goal line. Short noises are ignored. The official site describes about six seconds just over the goal, or about one second if much louder, before the too-loud reaction.",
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
      dateModified: "2026-12-19",
      author: { "@type": "Organization", name: "ShyCritters" },
      publisher: { "@type": "Organization", name: "ShyCritters", url: "https://shycritters.com/" },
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
      lead="Shy Safari is a free classroom noise game. Teachers put a calm scene on the projector; if the room stays calm, shy animals come out. This guide explains the official tool first. ShyCritters is mentioned later as one similar option, not as a replacement for reading how Shy Safari itself works."
      jsonLd={jsonLd}
    >
      <p className="seo-note">
        Facts below are taken from{" "}
        <a href="https://www.shysafari.com/" rel="noopener noreferrer">
          shysafari.com
        </a>{" "}
        and{" "}
        <a href="https://www.shysafari.com/about" rel="noopener noreferrer">
          the Shy Safari About page
        </a>
        , read on 19 December 2026. ShyCritters is not affiliated with Shy
        Safari or teacher.dev. Older GitHub notes for the project still describe
        a pause-and-stay loud reaction; the live site is the source used here.
      </p>

      <section aria-labelledby="shy-what">
        <h2 id="shy-what">Shy Safari in one paragraph</h2>
        <p>
          Shy Safari is a classroom noise level monitor that runs in a web
          browser. A teacher projects a savanna, coral reef, deep space,
          prehistoric floodplain, woodland clearing, rainforest jungle, or
          Arctic sea ice. The computer microphone listens to room volume. While
          the class stays under the volume goal, shy animals — or, in deep
          space, telescope sightings — come out one at a time. The official
          description contrasts this with a bouncing noise meter: there is no
          score, needle, or red warning light as the main cue. The reward for
          quiet work is the scene filling with life.
        </p>
      </section>

      <section aria-labelledby="shy-why">
        <h2 id="shy-why">Why teachers use a Shy Safari classroom game</h2>
        <p>
          The official site lists independent work, reading time, tests,
          centers, and group work. The whole class shares one screen. Students
          need nothing. Teachers use it when a shared visual cue is easier than
          repeating “shh,” and when they want quiet to feel like something the
          class is building rather than a punishment for noise.
        </p>
        <p>
          That design is the reason many teachers first hear about Shy Safari
          from a colleague, TikTok, or Instagram clip: the animals are the
          feedback. A bouncing meter can make loudness look exciting. A shy
          animal scene tries to make calm look interesting.
        </p>
      </section>

      <section aria-labelledby="shy-how">
        <h2 id="shy-how">How Shy Safari works</h2>
        <h3>Animals and scenes</h3>
        <p>
          The official site currently lists seven scenes. Each scene has its
          own roster — for example 17 savanna animals and 18 coral-reef
          animals — with a few rarer creatures. Common animals appear more
          often; rare ones may not show up in every session. Each scene keeps
          the animals that class has spotted, and the collection remembers
          them.
        </p>
        <h3>Arrival timing</h3>
        <p>
          According to the official how-to, the first animal appears after 10
          to 20 quiet seconds. After that, about one animal arrives every five
          minutes of quiet work. Teachers can choose Relaxed, Normal, or
          Lively, or type a custom number of minutes.
        </p>
        <h3>How it decides the room is too loud</h3>
        <p>
          Short noises such as a knock or a dropped book are not treated as a
          loud spell. The official site says the room has to stay over the goal
          for a bit first: about six seconds if it is just over, or about one
          second if it is much louder. Once the class quiets down, the scene
          clears within three seconds. Calibration is optional: five seconds of
          silence and five seconds of normal talking.
        </p>
        <h3>What happens when it gets too loud</h3>
        <p>
          The scene clouds over — dust on the savanna, murky water on the reef,
          and similar weather in the other scenes — and no new animals come
          out. Then the teacher’s setting decides the rest:
        </p>
        <ul>
          <li>
            <strong>Animals run away (default).</strong> While the room stays
            too loud, animals leave the scene over time.
          </li>
          <li>
            <strong>Pause the scene.</strong> Animals hold still, nothing is
            taken away, and progress toward the next animal waits until the
            room is calm again.
          </li>
        </ul>
      </section>

      <section aria-labelledby="shy-start">
        <h2 id="shy-start">How to start and set the classroom volume</h2>
        <ol>
          <li>
            Open{" "}
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              shysafari.com
            </a>{" "}
            on the computer connected to the projector.
          </li>
          <li>
            Pick a scene, press Start, and allow the microphone when the
            browser asks.
          </li>
          <li>
            Set the volume goal: Silent, Independent (quiet whispers), or
            Partner work (conversation voices), or drag the line.
          </li>
          <li>
            Let the class work. Change pace, microphone, or the too-loud
            reaction in Settings if the default does not match the room.
          </li>
        </ol>
        <p>
          The official FAQ says it needs a computer with a microphone and a
          current browser such as Chrome, Edge, Firefox, or Safari. It is
          designed for a projector or large screen, and the site says it can
          also run on a tablet or phone.
        </p>
      </section>

      <section aria-labelledby="shy-activities">
        <h2 id="shy-activities">Activities it is built for</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Typical Shy Safari uses, based on the official activity goals.
            </caption>
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Official starting goal</th>
                <th scope="col">What the class watches</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Silent work or tests</td>
                <td>Silent</td>
                <td>A scene that stays calm only if talking stays down</td>
              </tr>
              <tr>
                <td>Independent work or reading</td>
                <td>Independent, quiet whispers</td>
                <td>Animals arriving while most students stay in their own work</td>
              </tr>
              <tr>
                <td>Partner or group talk</td>
                <td>Partner work, conversation voices</td>
                <td>A higher goal so ordinary talk does not empty the scene</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          A noise game still cannot tell whether students are learning. A quiet
          room can be off task, and a lively room can be working. Use the tool
          for the minutes when volume itself is the problem.
        </p>
      </section>

      <section aria-labelledby="shy-limits">
        <h2 id="shy-limits">Practical limits and notes</h2>
        <ul>
          <li>
            It needs a working microphone and browser permission. School
            device policies can block the mic.
          </li>
          <li>
            Like other browser meters, it is not a calibrated decibel
            instrument. The goal is relative to the room and device.
          </li>
          <li>
            Progress and settings stay in that browser, according to the
            official FAQ. Clearing site data would remove them. Cloud backup
            is not described on the official pages we read.
          </li>
          <li>
            Languages listed: English, Spanish, and French.
          </li>
          <li>
            Price: the official site says free, with no ads and no premium
            version. We did not find a paid classroom tier on 19 December
            2026.
          </li>
          <li>
            Some third-party “alternative” pages describe Shy Safari as a paid
            iPad app. That does not match the official site we read; treat
            those claims as unreliable.
          </li>
        </ul>
      </section>

      <section aria-labelledby="shy-similar">
        <h2 id="shy-similar">Similar classroom volume tools</h2>
        <p>
          Teachers looking up how Shy Safari works often also want to know
          what else exists. These are different jobs, not a ranking:
        </p>
        <ul>
          <li>
            <strong>Quiet-reward scenes.</strong> Tools in the same family
            fill a scene while the class stays under a goal. Shy Safari is one.
            ShyCritters is another independent forest-meadow game with
            discovery, optional hatch, and local class progress.
          </li>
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
            <strong>Numeric estimators.</strong> Sites such as{" "}
            <a href="https://realtimesoundmeter.com/" rel="noopener noreferrer">
              RealTimeSoundMeter
            </a>{" "}
            show a dBA-style number. Those pages themselves warn that a
            browser reading is an estimate, not a lab measurement.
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
          page compares it with ShyCritters, including when staying with Shy
          Safari is the better call. You can also try the{" "}
          <Link href="/">ShyCritters classroom tool</Link> if you want another
          free scene to project.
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
