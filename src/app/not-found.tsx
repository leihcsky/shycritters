import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

export const metadata: Metadata = {
  title: "Page not found | ShyCritters",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <ContentPage
      currentPath=""
      eyebrow="404"
      title="Page not found"
      lead="That address is not on ShyCritters. The classroom tool is still here — pick a path below."
    >
      <section aria-labelledby="not-found-links">
        <h2 id="not-found-links">Helpful links</h2>
        <ul>
          <li>
            <Link href="/">Classroom noise meter</Link> — start quiet time
          </li>
          <li>
            <Link href="/help/">Help</Link> — Start, Settings, Discovery vs Hatch
          </li>
          <li>
            <Link href="/guides/">Guides</Link> — classroom volume tools
          </li>
          <li>
            <Link href="/about/">About</Link> — what ShyCritters is
          </li>
          <li>
            <Link href="/privacy/">Privacy</Link> — local audio and storage
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
