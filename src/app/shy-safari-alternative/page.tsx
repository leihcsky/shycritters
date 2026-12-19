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
  "A free Shy Safari alternative with original meadow art, rare critters, mystery eggs, a class codex, and habitat growth.";
const URL = "https://shycritters.com/shy-safari-alternative/";
const SHARE_IMAGE = "/seo/shycritters-share.webp";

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
        url: SHARE_IMAGE,
        width: 1200,
        height: 630,
        alt: "ShyCritters brand mark above the Whispering Meadow classroom scene",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const faqs = [
  {
    question: "Is ShyCritters an official Shy Safari product?",
    answer:
      "No. ShyCritters is an independent classroom tool with its own art, code, and design.",
  },
  {
    question: "Is there a free Shy Safari alternative?",
    answer:
      "Yes. ShyCritters is a free browser tool with no student accounts and no paid classroom tier in the current product.",
  },
  {
    question: "What does ShyCritters add beyond a quiet-reward scene?",
    answer:
      "ShyCritters uses original forest art, rarity tiers, optional mystery eggs, a class codex, permanent hatch residents, and habitat decor that grows with effective quiet.",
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
      image: "https://shycritters.com/seo/shycritters-share.webp",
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
      eyebrow="A free classroom noise game"
      title="Looking for a Shy Safari Alternative?"
      lead="ShyCritters is a free classroom noise meter with original Whispering Meadow art. Quiet work can reveal rare critters, hatch mystery eggs, fill a class codex, and grow a habitat that stays on this computer."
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
        <Link href="/help/" className="seo-cta seo-cta-secondary">
          Read Start and Settings help
        </Link>
      </div>

      <section aria-labelledby="alt-diff">
        <h2 id="alt-diff">What ShyCritters is built around</h2>
        <p>
          The live scene is original Whispering Meadow art. Eighteen critters
          span common, uncommon, rare, and legendary tiers. Discovery sightings
          stay in a class codex. Optional mystery eggs, and a dedicated Hatch
          mode, can add permanent residents. About every 10 minutes of
          effective quiet unlocks the next habitat decor piece for that class.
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

      <section aria-labelledby="alt-table">
        <h2 id="alt-table">A short comparison</h2>
        <p className="seo-disclosure">
          Shy Safari facts below come from the live official site, checked on{" "}
          {GUIDE_DATE_MODIFIED_LABEL}.
        </p>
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
                <th scope="row">Art and collection</th>
                <td>Seven scenes; animals spotted per scene</td>
                <td>Original meadow art; rarity tiers, codex, hatch residents</td>
              </tr>
              <tr>
                <th scope="row">What quiet time builds</th>
                <td>A scene collection stored in the browser</td>
                <td>Codex, mystery hatch, habitat decor, and local class profiles</td>
              </tr>
              <tr>
                <th scope="row">Languages</th>
                <td>English, Spanish, and French</td>
                <td>English</td>
              </tr>
              <tr>
                <th scope="row">Volume scale</th>
                <td>Silent / Independent / Partner, or drag the line</td>
                <td>Relative 1–99% goal with the same three presets</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="alt-when">
        <h2 id="alt-when">When to choose which tool</h2>
        <p>
          Keep Shy Safari if the class wants more scene and language choice, or
          if the current loop is already working. ShyCritters may fit better
          when teachers want original meadow art, rare finds, mystery hatch, a
          lasting codex, and habitat growth for one or more classes on the same
          computer.
        </p>
      </section>

      <div className="seo-cta-row">
        <Link href="/" className="seo-cta">
          Open the classroom tool
        </Link>
        <Link href="/guides/best-classroom-noise-meters/" className="seo-cta seo-cta-secondary">
          Compare classroom noise meters
        </Link>
      </div>

      <section aria-labelledby="alt-faq">
        <h2 id="alt-faq">Questions teachers ask when looking for an alternative</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <p>
        More teacher pages are listed under{" "}
        <Link href="/guides/">Guides</Link>.
      </p>

      <section aria-labelledby="alt-sources">
        <h2 id="alt-sources">Source</h2>
        <ul className="seo-sources">
          <li>
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              Shy Safari official site
            </a>
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
