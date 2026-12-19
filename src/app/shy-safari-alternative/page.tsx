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

const TITLE = "Shy Safari Alternative – Free Classroom Noise Game";
const DESCRIPTION =
  "A free Shy Safari alternative with rare critters, mystery eggs, habitat growth, and class progress. Compare scenes, pace, and when to keep Shy Safari.";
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
        url: "/seo/shycritters-scene.webp",
        width: 1200,
        height: 675,
        alt: "ShyCritters classroom scene with forest critters on a calm meadow",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/seo/shycritters-scene.webp"],
  },
};

const faqs = [
  {
    question: "Is ShyCritters an official Shy Safari product?",
    answer:
      "No. ShyCritters is an independent classroom tool and is not affiliated with Shy Safari or teacher.dev.",
  },
  {
    question: "Is there a free Shy Safari alternative?",
    answer:
      "Yes. Both Shy Safari and ShyCritters are free browser tools with no student accounts. ShyCritters has no paid classroom tier in the current product.",
  },
  {
    question: "Do I need a different classroom noise game, or just more scenes?",
    answer:
      "If your class wants savanna, reef, space, prehistoric, jungle, or Arctic scenes, or Spanish and French, Shy Safari still offers more scene and language choice. If you want rare finds, mystery eggs, habitat growth, and class progress in one forest meadow, ShyCritters is the closer fit.",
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
      datePublished: GUIDE_DATE_PUBLISHED,
      dateModified: GUIDE_DATE_MODIFIED,
      author: GUIDE_AUTHOR_JSONLD,
      publisher: GUIDE_PUBLISHER_JSONLD,
      image: "https://shycritters.com/seo/shycritters-scene.webp",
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
      lead="ShyCritters keeps the quiet-reward idea: project a calm scene, set a volume goal, and let shy forest critters appear while the class stays under the line. The difference is what quiet time builds — rare finds, mystery eggs, a growing habitat, and class progress that stays on this computer."
      wide
      jsonLd={jsonLd}
      byline={{
        author: GUIDE_AUTHOR_NAME,
        authorHref: "/about/",
        updated: GUIDE_DATE_MODIFIED_LABEL,
        updatedIso: GUIDE_DATE_MODIFIED,
      }}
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
        Shy Safari facts below come from the live official site, checked on{" "}
        {GUIDE_DATE_MODIFIED_LABEL}. Unconfirmed details are marked unverified.
      </p>

      <section aria-labelledby="alt-table">
        <h2 id="alt-table">Shy Safari and ShyCritters, side by side</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Compared from the live Shy Safari site and the current ShyCritters
              product on {GUIDE_DATE_MODIFIED_LABEL}.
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
                <td>Free; no ads inside the classroom tool</td>
              </tr>
              <tr>
                <th scope="row">Account</th>
                <td>No sign-up</td>
                <td>No student or teacher login</td>
              </tr>
              <tr>
                <th scope="row">Scenes and languages</th>
                <td>Seven scenes; English, Spanish, and French</td>
                <td>One forest meadow; English</td>
              </tr>
              <tr>
                <th scope="row">Quiet reward</th>
                <td>Animals appear one at a time; some are rare</td>
                <td>Discovery with rarity tiers; optional mystery eggs</td>
              </tr>
              <tr>
                <th scope="row">First arrival / later pace</th>
                <td>10 to 20 quiet seconds, then about every five minutes</td>
                <td>Default 15 seconds, then about every two minutes on normal</td>
              </tr>
              <tr>
                <th scope="row">Too loud</th>
                <td>Default: scene clouds and animals run away; optional Pause</td>
                <td>Default: critters get shy and move toward cover; optional pause or rest</td>
              </tr>
              <tr>
                <th scope="row">What the class keeps</th>
                <td>Animals spotted per scene, stored in the browser</td>
                <td>Codex, hatch residents, habitat decor, and local class profiles</td>
              </tr>
              <tr>
                <th scope="row">Volume scale</th>
                <td>Silent / Independent / Partner, or drag the line; optional calibration</td>
                <td>Relative 1–99% goal with the same three presets; optional calibration</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="alt-diff">
        <h2 id="alt-diff">What changes after the first quiet minute</h2>
        <p>
          Shy Safari currently offers seven scenes — savanna, coral reef, deep
          space, prehistoric, forest, jungle, and Arctic. Its official site says
          common animals appear more often and rare ones may not show up in every
          session. Each scene keeps a collection of animals the class has
          spotted.
        </p>
        <p>
          ShyCritters currently ships one forest meadow with 18 critters across
          common, uncommon, rare, and legendary tiers. Discovery sightings stay
          in a class codex. Optional mystery eggs, and a dedicated Hatch mode,
          can add permanent residents. About every 10 minutes of effective quiet
          unlocks the next habitat decor piece on this computer. Teachers can
          switch class profiles without student names.
        </p>
        <SeoFigure
          src="/seo/shycritters-scene.webp"
          width={1200}
          height={675}
          alt="ShyCritters classroom display showing forest critters in a calm meadow"
          caption="Live ShyCritters classroom scene during quiet work. The volume bar stays under the goal line while critters remain in the meadow."
          priority
        />
        <SeoFigure
          src="/seo/shycritters-hatch.webp"
          width={1200}
          height={675}
          alt="ShyCritters hatch prompt revealing a legendary Moss Dragon after a mystery egg"
          caption="Hatch reward in ShyCritters. A finished egg can become a permanent meadow resident for that class."
        />
        <SeoFigure
          src="/seo/shycritters-habitat.webp"
          width={1200}
          height={675}
          alt="ShyCritters Habitat panel listing unlocked decor and permanent residents"
          caption="Habitat panel: quiet time unlocks decor, and hatched residents stay with the class on this computer."
        />
      </section>

      <section aria-labelledby="alt-same">
        <h2 id="alt-same">What still feels familiar</h2>
        <ul>
          <li>Free browser tools for a projector or interactive whiteboard.</li>
          <li>No student accounts and no install for core classroom use.</li>
          <li>Quiet work fills a scene instead of driving a bouncing score.</li>
          <li>Teachers set a volume goal for silent, independent, or partner work.</li>
          <li>Brief noises such as a dropped book are meant to be ignored.</li>
          <li>Microphone audio is measured locally and not recorded.</li>
        </ul>
      </section>

      <section aria-labelledby="alt-when">
        <h2 id="alt-when">When a teacher might keep Shy Safari</h2>
        <p>
          Stay with Shy Safari if the class wants a savanna, reef, space,
          dinosaur, jungle, or Arctic scene; if you need Spanish or French on
          the board; or if the current collection-and-scene loop is already
          working.
        </p>
        <h3>When ShyCritters may fit better</h3>
        <ul>
          <li>
            A class that likes rare finds, a codex, and mystery eggs rather than
            a single “animal appeared” moment.
          </li>
          <li>
            Hatch as a whole-class quiet goal, with a resident that stays after
            the session.
          </li>
          <li>
            Several classes sharing one computer, with local switching and
            habitat growth.
          </li>
          <li>
            Independent reading or tests, when you want a faster default later
            pace that you can still slow down.
          </li>
        </ul>
      </section>

      <div className="seo-cta-row">
        <Link href="/" className="seo-cta">
          Open the classroom tool
        </Link>
        <Link href="/help/" className="seo-cta seo-cta-secondary">
          Read Start and Settings help
        </Link>
      </div>

      <section aria-labelledby="alt-other">
        <h2 id="alt-other">Other games like Shy Safari</h2>
        <p>
          Search results for similar apps often also show bouncing meters and
          dashboard widgets. Those solve different jobs. A bouncing meter such
          as{" "}
          <a href="https://bouncyballs.org/" rel="noopener noreferrer">
            Bouncy Balls
          </a>{" "}
          shows volume by making objects jump. A board such as{" "}
          <a href="https://classroomscreen.com/" rel="noopener noreferrer">
            Classroomscreen
          </a>{" "}
          can place a sound-level bar beside a timer. For a wider comparison,
          use the{" "}
          <Link href="/guides/best-classroom-noise-meters/">
            best classroom noise meters
          </Link>{" "}
          guide.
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
            ShyCritters product Help, Privacy, and live classroom tool, checked{" "}
            {GUIDE_DATE_MODIFIED_LABEL}.
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
