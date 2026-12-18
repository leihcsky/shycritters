import Link from "next/link";
import { ClassroomShell } from "@/components/classroom/ClassroomShell";
import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { SiteFooter } from "@/components/seo/SiteFooter";

export default function HomePage() {
  return (
    <main>
      <HomeJsonLd />
      <ClassroomShell />

      <article className="seo-section">
        <header className="seo-header">
          <p className="seo-eyebrow">Free for teachers · No student devices</p>
          <h1>Free Classroom Noise Meter for Teachers</h1>
          <p className="seo-lead">
            ShyCritters is a free classroom noise meter that runs in your browser.
            Project it to the board, set a volume goal for the activity, and let
            shy forest critters appear while the room stays calm. Students need
            nothing — no phones, no accounts, no clicks.
          </p>
        </header>

        <section aria-labelledby="what-it-is">
          <h2 id="what-it-is">What this classroom noise meter does</h2>
          <p>
            A classroom noise meter turns the microphone on your classroom
            computer into a shared visual cue. Instead of repeating “shh,” you
            give the class a clear goal: stay under the line on the volume bar
            and the scene fills with life. Cross the line for too long and
            critters get shy — one by one they show a warning, then slip toward
            cover. When the room settles, they can drip back, and quiet time
            keeps earning new discoveries.
          </p>
          <p>
            ShyCritters is built for independent work, reading blocks, tests,
            centers, and partner talk. It measures a relative level from 0 to
            100 for your device and room — not calibrated decibels — so you
            tune the goal to the lesson you are actually teaching.
          </p>
        </section>

        <section aria-labelledby="how-to-use">
          <h2 id="how-to-use">How to use it in class</h2>
          <ol>
            <li>
              Open ShyCritters on the computer connected to your projector or
              interactive whiteboard.
            </li>
            <li>
              Press <strong>Start</strong> and allow the microphone when the
              browser asks.
            </li>
            <li>
              In <strong>Settings</strong>, set the goal line (1%–99%). Critters
              keep arriving while the meter stays left of that line — pick a
              starting point for silent, independent, or partner talk if you
              want a quick default.
            </li>
            <li>
              Choose what happens when it gets too loud: critters run to cover,
              the session pauses, or they rest — then go fullscreen so the scene
              fills the board.
            </li>
            <li>
              Let the class work. The first visitor appears after a short stretch
              of effective quiet; later discoveries follow the pace you set
              (lively, normal, or relaxed).
            </li>
          </ol>
          <p>
            Short spikes — a dropped book, a knock at the door — are designed
            not to wipe the scene. The room has to stay over the goal for a
            moment before critters react. Pause or End releases the microphone
            when you are finished.
          </p>
        </section>

        <section aria-labelledby="volume-goals">
          <h2 id="volume-goals">Setting a volume goal for each activity</h2>
          <p>
            Critters keep arriving while the meter stays left of the goal line.
            The line is a percent from 1% to 99% on this device — not a real
            decibel reading. Start with a preset, then drag the line to match
            the voice level you want:
          </p>
          <div className="seo-table-wrap">
            <table>
              <caption className="seo-caption">
                Starting points for the classroom noise meter goal line
              </caption>
              <thead>
                <tr>
                  <th scope="col">Activity</th>
                  <th scope="col">Sounds like</th>
                  <th scope="col">Where to start</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Silent work / tests</td>
                  <td>Almost no talking</td>
                  <td>About 20% (strict)</td>
                </tr>
                <tr>
                  <td>Independent work</td>
                  <td>Quiet whispers OK</td>
                  <td>About 40% (default)</td>
                </tr>
                <tr>
                  <td>Partner talk</td>
                  <td>Conversation voices at tables</td>
                  <td>About 65% (more room)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            If critters hide when the room feels fine, raise the percent. If
            they never react, lower it. Place the computer where it hears the
            whole room fairly — not next to the noisiest table or a loud vent.
          </p>
        </section>

        <section aria-labelledby="not-db">
          <h2 id="not-db">A classroom tool, not a decibel meter</h2>
          <p>
            Browser microphones are not calibrated sound-level meters. The same
            room can read differently on a Chromebook, an iPad, or a USB mic, so
            a confident “62 dB” from a web page would look precise without being
            accurate. ShyCritters shows a relative 0–100 level and a goal you
            set for the activity. The only question it answers is: is the room
            louder than the volume you asked for?
          </p>
        </section>

        <section aria-labelledby="different">
          <h2 id="different">What makes ShyCritters different</h2>
          <p>
            Many classroom noise meters flash red, bounce, or score the class for
            being loud. That can turn volume into a game of its own. ShyCritters
            rewards calm work instead: the scene is the feedback. Beyond a live
            meter, teachers also get durable class progress that stays on the
            device:
          </p>
          <ul>
            <li>
              <strong>Discovery</strong> — critters appear during quiet
              stretches; loud moments pause progress instead of erasing what the
              class already earned.
            </li>
            <li>
              <strong>Mystery hatch</strong> — optional eggs in Discovery, or a
              dedicated Hatch Mode with a clear quiet-time target.
            </li>
            <li>
              <strong>Habitat growth</strong> — effective quiet unlocks habitat
              decor over time for that class.
            </li>
            <li>
              <strong>Codex and classes</strong> — keep a local creature log and
              switch between classes on the same computer without student
              accounts.
            </li>
            <li>
              <strong>Teacher controls</strong> — volume goal line, loud
              reaction (hide / pause / rest), appear pace, optional mic setup,
              and a “show all critters” preview before you project.
            </li>
          </ul>
          <p>
            Right now the live scene is the Whispering Meadow forest clearing.
            Progress is stored in this browser (IndexedDB / local settings).
            Clearing site data removes it — there is no cloud class roster.
          </p>
        </section>

        <section aria-labelledby="privacy">
          <h2 id="privacy">Privacy: audio stays on this computer</h2>
          <p>
            The microphone is used only to estimate loudness, moment by moment,
            in your browser. ShyCritters does not record speech, upload audio,
            identify who made a sound, or keep a history of volume samples.
            Students never sign in. When you End the session or close the tab,
            the mic is released. Full details are on the{" "}
            <Link href="/privacy/">Privacy Policy</Link> page.
          </p>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq">Classroom noise meter FAQ</h2>

          <h3>Is ShyCritters a free classroom noise meter?</h3>
          <p>
            Yes. There is no login, no subscription, and no ads inside the
            classroom tool in the current product. Open the page and start.
          </p>

          <h3>Do students need phones or accounts?</h3>
          <p>
            No. Only the teacher display runs the meter. The whole class shares
            one screen.
          </p>

          <h3>Does it record the classroom?</h3>
          <p>
            No. Audio is processed locally for a loudness number only. Nothing
            is saved or sent as a recording.
          </p>

          <h3>Does it show real decibels?</h3>
          <p>
            No. It uses a relative 0–100 scale you tune to your room and
            microphone — the honest approach for an uncalibrated browser mic.
          </p>

          <h3>Will a sneeze scare every critter away?</h3>
          <p>
            Brief noises are meant to be ignored. The room must stay over the
            goal for a short stretch before critters react, and when they do,
            they leave one at a time rather than clearing the whole scene at
            once.
          </p>

          <h3>What devices work?</h3>
          <p>
            A laptop, Chromebook, or computer with a microphone and a modern
            browser (Chrome, Edge, Firefox, or Safari). It is designed for a
            projector or interactive whiteboard; tablets work when the browser
            can use the mic.
          </p>

          <h3>How is this different from a bouncing noise meter?</h3>
          <p>
            Bouncing or flashing meters show how loud the room is, which can
            make noise more interesting. ShyCritters shows a calm scene that
            grows when the class stays under the goal — the reward is what
            appears on the board, not a score to beat.
          </p>
        </section>

        <SiteFooter />
      </article>
    </main>
  );
}
