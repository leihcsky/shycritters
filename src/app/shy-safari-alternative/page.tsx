import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

const TITLE = "Shy Safari Alternative – Free Classroom Noise Game";
const DESCRIPTION =
  "Looking for a Shy Safari alternative? Try ShyCritters, a free classroom noise game with discovery, mystery hatch, and class progress. Independent of Shy Safari.";
const URL = "https://shycritters.com/shy-safari-alternative/";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "shy safari alternative",
    "free shy safari alternative",
    "games like shy safari",
    "similar apps to shy safari",
  ],
  alternates: { canonical: "/shy-safari-alternative/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "website",
    images: [
      {
        url: "/seo/shycritters-scene.png",
        width: 1366,
        height: 768,
        alt: "ShyCritters classroom scene with forest critters on a calm meadow",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/seo/shycritters-scene.png"],
  },
};

const faqs = [
  {
    question: "Is ShyCritters an official Shy Safari product?",
    answer:
      "No. ShyCritters is an independent classroom tool. It is not affiliated with, endorsed by, or an official product of Shy Safari or teacher.dev.",
  },
  {
    question: "Is there a free Shy Safari alternative?",
    answer:
      "Yes. Both Shy Safari and ShyCritters are free browser tools with no student accounts. ShyCritters has no paid classroom tier in the current product.",
  },
  {
    question: "Do I need a different classroom noise game, or just more scenes?",
    answer:
      "If your class wants savanna, reef, space, prehistoric, jungle, or Arctic scenes, or Spanish and French, Shy Safari still offers more scene and language choice. If you want eggs, a codex, permanent residents, and habitat growth in one forest meadow, ShyCritters is the closer fit.",
  },
  {
    question: "Does ShyCritters record the classroom?",
    answer:
      "No. The microphone is used only for a relative loudness estimate on the teacher’s computer. Speech is not recorded or uploaded.",
  },
];

export default function ShySafariAlternativePage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITLE,
      url: URL,
      description: DESCRIPTION,
      isPartOf: { "@type": "WebSite", name: "ShyCritters", url: "https://shycritters.com/" },
      about: { "@type": "Thing", name: "Shy Safari alternative" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://shycritters.com/" },
        {
          "@type": "ListItem",
          position: 2,
          name: "Shy Safari alternative",
          item: URL,
        },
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
      currentPath="/shy-safari-alternative/"
      eyebrow="For teachers who already know Shy Safari"
      title="Looking for a Shy Safari Alternative?"
      lead="ShyCritters is a free classroom noise game in the same family as Shy Safari: project a calm scene, set a volume goal, and let quiet work bring shy critters onto the board. It is an independent product, not an official Shy Safari app."
      wide
      jsonLd={jsonLd}
    >
      <div className="seo-cta-row">
        <Link href="/" className="seo-cta">
          Try ShyCritters now
        </Link>
        <Link href="/guides/what-is-shy-safari/" className="seo-cta seo-cta-secondary">
          New to Shy Safari?
        </Link>
      </div>

      <p className="seo-disclosure">
        ShyCritters is independent of Shy Safari. Shy Safari facts below come from
        the live official site and About page, checked on 19 December 2026. If a
        detail could not be confirmed, it is marked unverified.
      </p>

      <section aria-labelledby="alt-what">
        <h2 id="alt-what">What ShyCritters is</h2>
        <p>
          Open ShyCritters on the computer connected to your projector, press
          Start, allow the microphone, and set a volume goal. While the room
          stays under that goal, forest critters can appear in the meadow.
          Students need no phones or logins. The meter uses a relative 1–99%
          goal for this device — not calibrated decibels — and audio stays in
          the browser.
        </p>
        <figure className="seo-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seo/shycritters-scene.png"
            width={1366}
            height={768}
            alt="ShyCritters classroom display showing Leaf Fox, Firefly Deer, a dragon, and Pond Frog in a calm forest meadow"
          />
          <figcaption>
            Live ShyCritters classroom scene during quiet work. The volume bar
            stays under the goal line while critters remain in the meadow.
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="alt-same">
        <h2 id="alt-same">What the two tools share</h2>
        <ul>
          <li>Free browser tools for a projector or interactive whiteboard.</li>
          <li>No student accounts and no install for the core classroom use.</li>
          <li>Quiet work is rewarded with a scene filling up, rather than a bouncing score.</li>
          <li>Teachers set a volume goal for silent, independent, or partner work.</li>
          <li>Brief noises such as a dropped book are meant to be ignored.</li>
          <li>Microphone audio is measured locally and not recorded.</li>
        </ul>
      </section>

      <section aria-labelledby="alt-diff">
        <h2 id="alt-diff">Where the classroom experience diverges</h2>
        <p>
          Shy Safari currently offers seven scenes — savanna, coral reef, deep
          space, prehistoric, forest, jungle, and Arctic — plus English,
          Spanish, and French. Its official site says the first animal appears
          after 10 to 20 quiet seconds, then about every five minutes of quiet
          work, with Relaxed, Normal, or Lively pace. By default, too much noise
          clouds the scene and animals run away; teachers can choose Pause
          instead. Each scene keeps a collection of animals the class has
          spotted.
        </p>
        <p>
          ShyCritters currently ships one forest meadow with 18 critters. The
          first discovery is set to 15 seconds of effective quiet by default,
          then about every two minutes on the normal pace, with lively, relaxed,
          or custom timing. Discovery sightings stay in a class codex. Optional
          mystery eggs, and a dedicated Hatch mode, can add permanent residents.
          Effective quiet also unlocks habitat decor over time. Teachers can
          switch class profiles on the same computer.
        </p>
        <figure className="seo-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seo/shycritters-hatch.png"
            width={1366}
            height={768}
            alt="ShyCritters hatch prompt revealing a legendary Moss Dragon after a mystery egg"
          />
          <figcaption>
            Hatch reward in ShyCritters. A finished egg can become a permanent
            meadow resident for that class.
          </figcaption>
        </figure>
        <figure className="seo-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/seo/shycritters-habitat.png"
            width={1366}
            height={768}
            alt="ShyCritters Habitat panel listing unlocked decor and permanent residents"
          />
          <figcaption>
            Habitat panel: quiet time unlocks decor, and hatched residents stay
            with the class on this computer.
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="alt-table">
        <h2 id="alt-table">Shy Safari and ShyCritters, side by side</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Compared from the live Shy Safari site and the current ShyCritters
              product on 19 December 2026.
            </caption>
            <thead>
              <tr>
                <th scope="col">In class</th>
                <th scope="col">Shy Safari</th>
                <th scope="col">ShyCritters</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Price and ads</th>
                <td>Free; official site says no paywall, ads, or premium version</td>
                <td>Free; no ads inside the classroom tool in the current product</td>
              </tr>
              <tr>
                <th scope="row">Account</th>
                <td>No sign-up</td>
                <td>No student or teacher login for the classroom tool</td>
              </tr>
              <tr>
                <th scope="row">Scenes</th>
                <td>Seven scenes listed on the official site</td>
                <td>One forest meadow today</td>
              </tr>
              <tr>
                <th scope="row">Languages</th>
                <td>English, Spanish, and French</td>
                <td>English</td>
              </tr>
              <tr>
                <th scope="row">Quiet reward</th>
                <td>Animals appear one at a time while the room stays under the goal</td>
                <td>Critters appear during Discovery; optional mystery eggs</td>
              </tr>
              <tr>
                <th scope="row">First arrival</th>
                <td>Official site: 10 to 20 quiet seconds</td>
                <td>Default 15 seconds of effective quiet; adjustable</td>
              </tr>
              <tr>
                <th scope="row">Later pace</th>
                <td>About every five minutes by default; Relaxed / Normal / Lively or custom minutes</td>
                <td>About every two minutes on normal; lively / normal / relaxed or custom</td>
              </tr>
              <tr>
                <th scope="row">Too loud</th>
                <td>Default: scene clouds and animals run away; optional Pause</td>
                <td>Default: critters get shy and move toward cover; optional pause or rest</td>
              </tr>
              <tr>
                <th scope="row">Collection</th>
                <td>Animals spotted per scene and class, stored in the browser</td>
                <td>Codex, class profiles, hatch residents, and habitat growth in this browser</td>
              </tr>
              <tr>
                <th scope="row">Volume scale</th>
                <td>Adjustable goal with Silent / Independent / Partner; optional calibration</td>
                <td>Relative 1–99% goal with the same three activity presets; optional calibration</td>
              </tr>
              <tr>
                <th scope="row">Privacy claim</th>
                <td>Official site: measured on the computer, never recorded or sent</td>
                <td>Local loudness only; no speech recording. Site analytics may run via Google Tag Manager</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="alt-when">
        <h2 id="alt-when">When a teacher might keep Shy Safari</h2>
        <p>
          Stay with Shy Safari if the class wants a savanna, reef, space,
          dinosaur, jungle, or Arctic scene; if you need Spanish or French on
          the board; or if the current collection-and-scene loop is already
          working. Those are real reasons to stay with the original tool.
        </p>
        <h3>When ShyCritters may fit better</h3>
        <ul>
          <li>
            Independent reading or tests, when you want the first visitor
            quickly and a later pace you can slow down or speed up.
          </li>
          <li>
            A class that likes a longer collection: codex counts, rarity, and
            mystery eggs rather than a single “animal appeared” moment.
          </li>
          <li>
            Hatch as a whole-class quiet goal for a few minutes, with a resident
            that stays after the session.
          </li>
          <li>
            Several classes sharing one computer, with local class switching and
            habitat growth that does not depend on student names.
          </li>
        </ul>
      </section>

      <section aria-labelledby="alt-other">
        <h2 id="alt-other">Other games like Shy Safari</h2>
        <p>
          Search results for similar apps often also show other quiet-reward
          tools, bouncing meters, and dashboard widgets. Those solve different
          jobs. A bouncing meter such as{" "}
          <a href="https://bouncyballs.org/" rel="noopener noreferrer">
            Bouncy Balls
          </a>{" "}
          shows volume by making objects jump. A board such as{" "}
          <a href="https://classroomscreen.com/" rel="noopener noreferrer">
            Classroomscreen
          </a>{" "}
          can place a sound-level bar beside a timer. For a wider comparison of
          classroom noise meters, use the{" "}
          <Link href="/guides/best-classroom-noise-meters/">
            best classroom noise meters
          </Link>{" "}
          guide. If you are still learning the original tool, start with{" "}
          <Link href="/guides/what-is-shy-safari/">What is Shy Safari?</Link>
        </p>
      </section>

      <section aria-labelledby="alt-faq">
        <h2 id="alt-faq">Questions teachers ask when looking for an alternative</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="alt-sources">
        <h2 id="alt-sources">Sources</h2>
        <ul className="seo-sources">
          <li>
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              Shy Safari official site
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
            ShyCritters product Help, Privacy, and live classroom tool, checked
            19 December 2026.
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
