import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/seo/ContentPage";

export const metadata: Metadata = {
  title: "Help | ShyCritters Classroom Noise Meter",
  description:
    "How to start ShyCritters, set a volume goal, use Discovery or Hatch, review the codex and habitat, and go fullscreen for projection.",
  alternates: {
    canonical: "/help/",
  },
  openGraph: {
    title: "Help | ShyCritters Classroom Noise Meter",
    description:
      "Teacher help for the free ShyCritters classroom noise meter: Start, Settings, Discovery vs Hatch, and fullscreen tips.",
    url: "https://shycritters.com/help/",
    type: "website",
  },
};

export default function HelpPage() {
  return (
    <ContentPage
      currentPath="/help/"
      eyebrow="Help"
      title="Teacher help"
      lead="Quick answers for projecting ShyCritters, tuning the volume goal, and keeping discoveries, hatch residents, and habitat growth on this computer."
    >
      <section aria-labelledby="help-start">
        <h2 id="help-start">Start a quiet-time session</h2>
        <ol>
          <li>
            Open <Link href="/">shycritters.com</Link> on the computer connected
            to your projector or interactive whiteboard.
          </li>
          <li>
            Press <strong>Start</strong> and allow the microphone when the
            browser asks.
          </li>
          <li>
            In <strong>Settings</strong>, pick an activity preset or drag the
            volume goal line to match the voice level you want.
          </li>
          <li>
            Choose what happens when it gets too loud (hide, pause, or rest),
            then use <strong>Fullscreen</strong> so the scene fills the board.
          </li>
        </ol>
        <p>
          Short spikes — a dropped book, a knock at the door — are meant not to
          wipe the scene. The room has to stay over the goal for a moment before
          critters react. <strong>Pause</strong> or <strong>End</strong> when
          you are finished; ending releases the microphone.
        </p>
      </section>

      <section aria-labelledby="help-modes">
        <h2 id="help-modes">Discovery vs Hatch</h2>
        <p>
          Everyday classes can leave <strong>Discovery</strong> selected: critters
          appear as the room stays calm. Switch to <strong>Hatch</strong> when
          you want one egg and one quiet goal for a permanent resident.
        </p>
        <p>
          Mode lives under <strong>Settings → More options → Session mode</strong>
          so it does not crowd the main controls. Change it before you Start
          (or after End / Reset). If an unfinished egg is waiting, continue or
          discard it before switching modes.
        </p>
      </section>

      <section aria-labelledby="help-settings">
        <h2 id="help-settings">Settings worth knowing</h2>
        <ul>
          <li>
            <strong>Volume goal</strong> — green under the line, red over it;
            stay loud for a few seconds and critters get shy.
          </li>
          <li>
            <strong>How often critters appear</strong> — lively, normal, relaxed,
            or a custom pace.
          </li>
          <li>
            <strong>Show all critters</strong> — preview the meadow cast before
            you project, including rarer finds; it does not save permanent
            progress.
          </li>
          <li>
            <strong>Codex and Habitat</strong> — open these from the classroom
            controls to review discoveries, hatch residents, and unlocked decor
            for the active class.
          </li>
          <li>
            Optional mic calibration and sound-effect mute (mute does not turn
            off listening).
          </li>
        </ul>
      </section>

      <section aria-labelledby="help-progress">
        <h2 id="help-progress">Progress, Reset, and classes</h2>
        <p>
          <strong>Reset</strong> clears the current session only. Hatched
          residents, discoveries, and habitat growth stay in this browser for the
          active class. Use the Class panel to create or switch classes on the
          same device. Clearing site data deletes local progress — there is no
          cloud backup.
        </p>
        <p>
          If you see a message about another tab, keep only one ShyCritters tab
          open so saves do not conflict, then refresh if the warning sticks.
        </p>
      </section>

      <section aria-labelledby="help-fullscreen">
        <h2 id="help-fullscreen">Fullscreen and idle controls</h2>
        <p>
          Fullscreen expands the classroom view. While a session is running,
          ordinary controls fade after a few seconds without mouse, touch, or
          keyboard activity — move or press a key to bring them back. Pause,
          open panels, hatch prompts, and save or mic errors keep controls
          visible.
        </p>
      </section>

      <section aria-labelledby="help-more">
        <h2 id="help-more">More reading</h2>
        <ul>
          <li>
            <Link href="/privacy/">Privacy policy</Link> — what the mic does and
            what stays local.
          </li>
          <li>
            <Link href="/about/">About</Link> — product overview and contact.
          </li>
          <li>
            Homepage FAQ under the tool — free use, devices, and “is it real
            dB?”
          </li>
          <li>
            <Link href="/guides/">Guides</Link> — how classroom noise meters
            differ, plus related comparison pages.
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
