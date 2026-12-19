import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

const TITLE = "Classroom Noise Meter Guides | ShyCritters";
const DESCRIPTION =
  "Teacher guides for classroom volume tools: what Shy Safari is, how classroom noise meters differ, and when a quiet-reward game may fit your lesson.";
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
      lead="Short, practical pages for teachers comparing quiet-time tools. These guides explain other products first, then note where ShyCritters may be a fit."
      jsonLd={jsonLd}
    >
      <div className="seo-card-list">
        <article className="seo-card">
          <h2>
            <Link href="/guides/what-is-shy-safari/">What is Shy Safari?</Link>
          </h2>
          <p>
            A plain-language explanation of the classroom noise game: how quiet
            work brings animals out, how teachers set a volume goal, and what
            the official site says about privacy and limits.
          </p>
        </article>
        <article className="seo-card">
          <h2>
            <Link href="/guides/best-classroom-noise-meters/">
              Best classroom noise meters for teachers
            </Link>
          </h2>
          <p>
            A comparison of game-style scenes, bouncing meters, dashboard bars,
            star-and-alarm apps, and decibel estimators — with prices and
            classroom-use notes, written by the ShyCritters team.
          </p>
        </article>
        <article className="seo-card">
          <h2>
            <Link href="/shy-safari-alternative/">
              Looking for a Shy Safari alternative?
            </Link>
          </h2>
          <p>
            For teachers who already know Shy Safari and want a clear comparison
            with ShyCritters, including when it still makes sense to keep the
            original.
          </p>
        </article>
      </div>
      <p>
        Ready to project a meter? Open the{" "}
        <Link href="/">classroom noise meter</Link> or read{" "}
        <Link href="/help/">Help</Link> for Start, Settings, and Discovery vs
        Hatch.
      </p>
    </ContentPage>
  );
}
