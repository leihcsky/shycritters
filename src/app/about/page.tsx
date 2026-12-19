import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

export const metadata: Metadata = {
  title: "About ShyCritters | Classroom Noise Meter",
  description:
    "ShyCritters is a free classroom noise meter for teachers: project a calm classroom scene, keep audio local, and need no student devices. Independent of Shy Safari.",
  alternates: {
    canonical: "/about/",
  },
  openGraph: {
    title: "About ShyCritters | Classroom Noise Meter",
    description:
      "Free interactive classroom noise meter for teachers. Local audio, no student accounts, forest meadow first.",
    url: "https://shycritters.com/about/",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <ContentPage
      currentPath="/about/"
      eyebrow="About"
      title="About ShyCritters"
      lead="ShyCritters is a free, browser-based classroom noise meter for teachers who want quieter work time without turning volume into a contest."
    >
      <section aria-labelledby="about-what">
        <h2 id="about-what">What we make</h2>
        <p>
          Open the page on the computer connected to your projector, press
          Start, and set a volume goal for the activity. While the room stays
          under the goal, shy forest critters can appear in the Whispering Meadow
          clearing. Stay too loud for too long and they get shy — then drip back
          when the class settles.
        </p>
        <p>
          Students need no phones, accounts, or clicks. Only the teacher display
          runs the meter. Audio stays on that computer for a relative loudness
          estimate; it is not a calibrated decibel meter and does not record
          speech.
        </p>
      </section>

      <section aria-labelledby="about-who">
        <h2 id="about-who">Who it is for</h2>
        <p>
          English-speaking teachers and classrooms first, with room to grow.
          Typical moments: independent work, reading blocks, tests, centers, and
          partner talk — anytime a shared visual cue helps more than another
          “shh.”
        </p>
      </section>

      <section aria-labelledby="about-independence">
        <h2 id="about-independence">Independent product</h2>
        <p>
          ShyCritters is an original project. It is inspired by the general idea
          of quiet-time discovery games for classrooms, but it is{" "}
          <strong>not affiliated with, endorsed by, or an official product of
          Shy Safari</strong>{" "}
          or any other third-party brand. Names, art, code, and design are our
          own. If you already use Shy Safari and want a comparison, see{" "}
          <Link href="/shy-safari-alternative/">Shy Safari alternative</Link>{" "}
          or the guide{" "}
          <Link href="/guides/what-is-shy-safari/">What is Shy Safari?</Link>.
        </p>
      </section>

      <section aria-labelledby="about-product">
        <h2 id="about-product">What ships today</h2>
        <ul>
          <li>Free to use — no login required for the classroom tool.</li>
          <li>No ads inside the classroom experience in the current product.</li>
          <li>
            Forest meadow scene with discovery, optional mystery eggs, hatch
            mode, class profiles, codex, and habitat growth stored in the
            browser.
          </li>
          <li>
            Privacy defaults documented on the{" "}
            <Link href="/privacy/">Privacy</Link> page.
          </li>
        </ul>
      </section>

      <section aria-labelledby="about-contact">
        <h2 id="about-contact">Contact</h2>
        <p>
          Feedback from teachers helps us decide what to fix next. Email{" "}
          <a href="mailto:contact@shycritters.com">contact@shycritters.com</a> with
          classroom notes, accessibility issues, or privacy questions. We read
          messages as capacity allows; this is not an emergency support line.
        </p>
        <p>
          Ready for class? Open the{" "}
          <Link href="/">classroom noise meter</Link>, or browse{" "}
          <Link href="/help/">Help</Link> for Start, Settings, and mode tips.
        </p>
      </section>
    </ContentPage>
  );
}
