import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";
import {
  GUIDE_AUTHOR_JSONLD,
  GUIDE_AUTHOR_NAME,
  GUIDE_DATE_MODIFIED,
  GUIDE_DATE_MODIFIED_LABEL,
  GUIDE_DATE_PUBLISHED,
  GUIDE_PUBLISHER_JSONLD,
} from "@/lib/seo/guide-meta";

const TITLE = "Classroom Noise Meter Guides | ShyCritters";
const DESCRIPTION =
  "Teacher guides for classroom volume: how ShyCritters works in a lesson, how noise meters differ, and related comparison pages.";
const URL = "https://shycritters.com/guides/";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/guides/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "website",
    images: [
      {
        url: "/seo/shycritters-share.webp",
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
    images: ["/seo/shycritters-share.webp"],
  },
};

export default function GuidesHubPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: TITLE,
      url: URL,
      description: DESCRIPTION,
      datePublished: GUIDE_DATE_PUBLISHED,
      dateModified: GUIDE_DATE_MODIFIED,
      author: GUIDE_AUTHOR_JSONLD,
      publisher: GUIDE_PUBLISHER_JSONLD,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://shycritters.com/" },
        { "@type": "ListItem", position: 2, name: "Guides", item: URL },
      ],
    },
  ];

  return (
    <ContentPage
      currentPath="/guides/"
      eyebrow="Guides"
      title="Classroom noise meter guides"
      lead="Practical pages for teachers using a shared volume cue. Start with ShyCritters in class, then compare other classroom meters if you need a different kind of feedback."
      jsonLd={jsonLd}
      byline={{
        author: GUIDE_AUTHOR_NAME,
        authorHref: "/about/",
        updated: GUIDE_DATE_MODIFIED_LABEL,
        updatedIso: GUIDE_DATE_MODIFIED,
      }}
    >
      <div className="seo-card-list">
        <article className="seo-card">
          <h2>
            <Link href="/guides/best-classroom-noise-meters/">
              Best classroom noise meters for teachers
            </Link>
          </h2>
          <p>
            An objective comparison of quiet-reward scenes, bouncing meters,
            dashboard bars, toolkit meters, and decibel estimators — with prices,
            classroom-use notes, and no overall first place.
          </p>
        </article>
        <article className="seo-card">
          <h2>
            <Link href="/shy-safari-alternative/">
              Looking for a Shy Safari alternative?
            </Link>
          </h2>
          <p>
            For teachers who already know that game and want to see how
            ShyCritters differs: original meadow art, rare critters, mystery
            hatch, a class codex, and habitat growth.
          </p>
        </article>
      </div>
      <p>
        Ready to project a meter? Open the{" "}
        <Link href="/">classroom noise meter</Link> or read{" "}
        <Link href="/help/">Help</Link> for Start, Settings, Discovery vs Hatch,
        Codex, and Habitat.
      </p>
    </ContentPage>
  );
}
