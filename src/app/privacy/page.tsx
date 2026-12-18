import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

export const metadata: Metadata = {
  title: "Privacy Policy | ShyCritters",
  description:
    "How ShyCritters handles microphone audio and classroom progress: loudness stays in the browser, no speech recording, no student accounts.",
  alternates: {
    canonical: "/privacy/",
  },
  openGraph: {
    title: "Privacy Policy | ShyCritters",
    description:
      "Microphone audio is used only for a local loudness estimate. Progress stays in this browser.",
    url: "https://shycritters.com/privacy/",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <ContentPage
      currentPath="/privacy/"
      eyebrow="Privacy"
      title="Privacy Policy"
      lead="ShyCritters is built for classroom projection with local-only loudness measurement. This page explains what stays on the teacher’s computer and what does not leave the room."
    >
      <section aria-labelledby="privacy-summary">
        <h2 id="privacy-summary">Short version</h2>
        <ul>
          <li>
            The microphone is used only to estimate loudness in the browser.
          </li>
          <li>We do not record speech, upload audio, or identify speakers.</li>
          <li>Students never create accounts or enter personal information.</li>
          <li>
            Class progress (discoveries, eggs, habitat) is stored in this
            browser’s storage, not in a cloud roster.
          </li>
          <li>
            The classroom tool does not show ads. Anonymous site analytics may
            run via Google Tag Manager (see below).
          </li>
        </ul>
      </section>

      <section aria-labelledby="privacy-audio">
        <h2 id="privacy-audio">Microphone and audio</h2>
        <p>
          When a teacher presses Start and grants permission, the browser
          microphone API provides short audio samples so ShyCritters can compute
          a relative loudness level (0–100). Samples are processed on the
          device. ShyCritters does not save audio files, does not keep a history
          of volume samples, and does not send audio to a server.
        </p>
        <p>
          Ending the session, resetting, or closing the tab releases the
          microphone. Pausing stops gameplay timing; leaving the page or ending
          the session is the clean way to stop listening.
        </p>
      </section>

      <section aria-labelledby="privacy-storage">
        <h2 id="privacy-storage">What is stored locally</h2>
        <p>
          Progress and preferences are saved in the teacher’s browser so a class
          can continue across sessions on the same device:
        </p>
        <ul>
          <li>
            Settings such as volume goals, feedback mode, and discovery pace
            (typically in local storage).
          </li>
          <li>
            Class profiles, discoveries, unfinished eggs, hatch residents, and
            habitat growth (typically in IndexedDB).
          </li>
        </ul>
        <p>
          Clearing site data for shycritters.com removes this progress. There is
          no cloud backup and no student name field required to use the tool.
        </p>
      </section>

      <section aria-labelledby="privacy-children">
        <h2 id="privacy-children">Students, schools, and children</h2>
        <p>
          ShyCritters is intended for teachers projecting to a shared classroom
          display. Students do not sign in. The product is not designed to
          collect children’s personal information. Schools remain responsible for
          their own device, network, and student-privacy policies when using any
          browser tool with a microphone.
        </p>
        <p>
          Local loudness processing is not a substitute for legal advice or a
          claim of compliance with every school or regional privacy statute.
          Review this page and your district rules before classroom use.
        </p>
      </section>

      <section aria-labelledby="privacy-third">
        <h2 id="privacy-third">Third parties, cookies, and analytics</h2>
        <p>
          The classroom tool does not require a login and does not embed
          third-party advertising networks. We use{" "}
          <strong>Google Tag Manager</strong> (container{" "}
          <code>GTM-56992CRV</code>) to load measurement tags that help us
          understand anonymous site usage (for example page views). Tags loaded
          through Tag Manager may set cookies or similar identifiers according
          to Google’s products and your browser settings. Microphone audio and
          classroom progress are not sent through Tag Manager.
        </p>
        <p>
          Hosting providers may also see ordinary web-server logs (for example
          request times and IP addresses) when you load the site; that is
          separate from the local audio processing described above.
        </p>
      </section>

      <section aria-labelledby="privacy-contact">
        <h2 id="privacy-contact">Questions</h2>
        <p>
          For privacy questions about ShyCritters, see the{" "}
          <Link href="/about/">About</Link> page for how to reach us, or start
          from the <Link href="/">classroom tool</Link>.
        </p>
        <p>
          <em>Last updated: December 18, 2026.</em>
        </p>
      </section>
    </ContentPage>
  );
}
