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

const TITLE =
  "Best Classroom Noise Meters for Teachers: Free & Interactive Tools";
const DESCRIPTION =
  "Compare classroom noise meters by lesson fit: quiet-reward games, Bouncy Balls, ClassDojo, dashboard bars, and dB estimators, with prices and evidence labels.";
const URL = "https://shycritters.com/guides/best-classroom-noise-meters/";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "best classroom noise meters",
    "best noise meters for teachers",
    "free classroom noise meters",
    "best classroom noise monitor",
  ],
  alternates: { canonical: "/guides/best-classroom-noise-meters/" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    type: "article",
    images: [
      {
        url: "/seo/shycritters-scene.webp",
        width: 1200,
        height: 675,
        alt: "ShyCritters classroom noise meter projected as a calm meadow scene",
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
    question: "What is the best classroom noise meter?",
    answer:
      "There is no single best meter for every class. Choose by the job: a quiet-reward scene, a bouncing visual, a dashboard bar beside a timer, a ClassDojo toolkit meter, a star-and-alarm app, or a decibel estimator.",
  },
  {
    question: "Are free classroom noise meters accurate in decibels?",
    answer:
      "Usually no. Laptop and Chromebook microphones are not calibrated sound-level meters. Honest classroom tools use a relative scale or warn that a browser dB number is an estimate.",
  },
  {
    question: "Do students need devices?",
    answer:
      "For the projector tools compared here, no. The teacher computer runs the meter and the class shares one screen.",
  },
  {
    question: "Do these tools record the classroom?",
    answer:
      "The products compared here describe microphone use as loudness measurement rather than speech recording. Always read the current privacy page for the tool you open, because policies can change.",
  },
];

export default function BestClassroomNoiseMetersPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: TITLE,
      description: DESCRIPTION,
      datePublished: GUIDE_DATE_PUBLISHED,
      dateModified: GUIDE_DATE_MODIFIED,
      author: GUIDE_AUTHOR_JSONLD,
      publisher: GUIDE_PUBLISHER_JSONLD,
      image: "https://shycritters.com/seo/shycritters-scene.webp",
      mainEntityOfPage: URL,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://shycritters.com/" },
        { "@type": "ListItem", position: 2, name: "Guides", item: "https://shycritters.com/guides/" },
        {
          "@type": "ListItem",
          position: 3,
          name: "Best classroom noise meters",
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
      currentPath="/guides/best-classroom-noise-meters/"
      eyebrow="Guide"
      title="Best Classroom Noise Meters for Teachers"
      lead="Classroom noise meters turn room volume into something students can see. Start with the lesson, then pick the feedback style. There is no overall first place on this page."
      wide
      jsonLd={jsonLd}
      byline={{
        author: GUIDE_AUTHOR_NAME,
        authorHref: "/about/",
        updated: GUIDE_DATE_MODIFIED_LABEL,
        updatedIso: GUIDE_DATE_MODIFIED,
      }}
    >
      <p className="seo-disclosure">
        This guide is written by the ShyCritters team. It is not an independent
        third-party review. We include ShyCritters as one game-style option and
        do not claim it is the best classroom noise meter overall. Prices and
        features were checked on official pages on {GUIDE_DATE_MODIFIED_LABEL}.
        Hands-on notes cover live tools we could open. Login walls are marked.
      </p>

      <section aria-labelledby="best-picks">
        <h2 id="best-picks">Quick picks by classroom job</h2>
        <p>
          These are starting points, not a ranked top 10. Match the cue to the
          minutes you actually need quieter.
        </p>
        <div className="seo-picks">
          <article className="seo-pick">
            <h3>Quiet reading or a test</h3>
            <p>
              A quiet-reward scene or a traffic-light view. Shy Safari and
              ShyCritters sit here. Avoid a bouncing meter if loudness itself
              becomes the event.
            </p>
          </article>
          <article className="seo-pick">
            <h3>First demo with a young class</h3>
            <p>
              Bouncy Balls is the fastest cause-and-effect visual we opened
              without an account. Set sensitivity before you project it for a
              whole lesson.
            </p>
          </article>
          <article className="seo-pick">
            <h3>You already run ClassDojo</h3>
            <p>
              ClassDojo Noise Meter lives in Toolkit. Official pages describe
              customizable microphone sensitivity, animations, and phone remote
              control. A teacher login is required.
            </p>
          </article>
          <article className="seo-pick">
            <h3>Timer and instructions already on the board</h3>
            <p>
              Classroomscreen Sound level can sit beside other widgets. Basic is
              $0; saving screens is Pro.
            </p>
          </article>
          <article className="seo-pick">
            <h3>Science demo or a rough room check</h3>
            <p>
              Use a calibrated meter for real measurements.{" "}
              <a href="https://realtimesoundmeter.org/" rel="noopener noreferrer">
                RealTimeSoundMeter.org
              </a>{" "}
              is a browser dB estimator with history, frequency view, and a
              local Save Report. The site itself calls the number a
              reference-only estimate.
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="best-types">
        <h2 id="best-types">Five kinds of classroom noise meter</h2>
        <ul>
          <li>
            <strong>Quiet-reward scenes</strong> — animals or critters appear
            while the class stays under a goal. Shy Safari and ShyCritters sit
            here.
          </li>
          <li>
            <strong>Reactive bouncing meters</strong> — objects jump as the
            room gets louder. Easy for young children to read.
          </li>
          <li>
            <strong>Dashboard or toolkit bars</strong> — Classroomscreen Sound
            level, or ClassDojo Noise Meter inside a class toolkit.
          </li>
          <li>
            <strong>Alarm and star meters</strong> — a dial or graphic changes,
            sometimes with a bell, counter, or stars.
          </li>
          <li>
            <strong>Decibel estimators</strong> — a dB-style number, history, or
            spectrum. Better for a science demo than for eight-year-olds
            self-regulating partner talk.
          </li>
        </ul>
      </section>

      <section aria-labelledby="best-table">
        <h2 id="best-table">Classroom noise meters at a glance</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Checked {GUIDE_DATE_MODIFIED_LABEL}. Hands-on means we opened the
              live tool. Official means the claim comes from the product’s own
              pages. Unverified cells are marked.
            </caption>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Feedback</th>
                <th scope="col">Price</th>
                <th scope="col">Account</th>
                <th scope="col">Threshold / sensitivity</th>
                <th scope="col">Evidence</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">ShyCritters</th>
                <td>Quiet-reward forest scene</td>
                <td>Free</td>
                <td>No login</td>
                <td>Relative 1–99% goal</td>
                <td>Hands-on, our product</td>
              </tr>
              <tr>
                <th scope="row">Shy Safari</th>
                <td>Quiet-reward animal scenes</td>
                <td>Free; official site says no ads or premium</td>
                <td>No account</td>
                <td>Silent / Independent / Partner or drag line</td>
                <td>Hands-on start and live scene; timing from official site</td>
              </tr>
              <tr>
                <th scope="row">Bouncy Balls</th>
                <td>Balls bounce with volume</td>
                <td>Free</td>
                <td>No account on the public page</td>
                <td>
                  Sensitivity and Total sliders after Start; alerts none / beep
                  / shush. No classroom goal line.
                </td>
                <td>Hands-on live menu; slider range from the live page script</td>
              </tr>
              <tr>
                <th scope="row">ClassDojo Noise Meter</th>
                <td>Toolkit noise visual for the class screen</td>
                <td>Official Toolkit pages: free, part of the ClassDojo app</td>
                <td>Teacher login required in our check</td>
                <td>Official page: customizable microphone sensitivity</td>
                <td>Official pages read; live meter not opened past login</td>
              </tr>
              <tr>
                <th scope="row">Classroomscreen Sound level</th>
                <td>Dashboard volume bar</td>
                <td>Basic $0; Pro $36/year</td>
                <td>Anonymous board opened; saving screens is Pro</td>
                <td>Official help: max-noise slider, optional bell, smoothing</td>
                <td>Hands-on anonymous board; widget details from official help</td>
              </tr>
              <tr>
                <th scope="row">Too Noisy</th>
                <td>Dial / theme meter, optional stars and alarms</td>
                <td>Pro web app listed at $18/year; App Store Pro $7.99</td>
                <td>Pro web app directed us to login; full session not completed</td>
                <td>Official pages: sensitivity; Pro lists damper and thresholds</td>
                <td>Marketing page opened; paid web session unverified</td>
              </tr>
              <tr>
                <th scope="row">Classroom Noise Monitor</th>
                <td>Safari, traffic light, monster, dinosaur views</td>
                <td>Official FAQ: free; banner ads below the tool</td>
                <td>No sign-up</td>
                <td>Relative 0–100 limit slider</td>
                <td>Hands-on Start listening session</td>
              </tr>
              <tr>
                <th scope="row">RealTimeSoundMeter.org</th>
                <td>dB-style number, history, frequency view</td>
                <td>Free browser tool</td>
                <td>No sign-up needed</td>
                <td>Not a classroom goal line; it estimates decibels</td>
                <td>Hands-on idle dashboard; live reading depends on mic access</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="best-tools">
        <h2 id="best-tools">The tools, with limits</h2>

        <h3>ShyCritters — quiet-reward meadow with class progress</h3>
        <p className="seo-evidence">Hands-on · our product</p>
        <p>
          ShyCritters is a free browser meter that fills a forest meadow while
          the class stays under a volume goal. Teachers can use Discovery,
          optional mystery eggs, Hatch mode, a local codex, class profiles, and
          habitat growth. Audio stays on the computer; the classroom tool does
          not record speech. Site analytics may run through Google Tag Manager.
        </p>
        <SeoFigure
          src="/seo/shycritters-scene.webp"
          width={1200}
          height={675}
          alt="ShyCritters projected classroom scene with forest critters during quiet work"
          caption="ShyCritters during a calm session. This is a product screenshot, not a stock classroom photo."
        />
        <ul>
          <li>
            <strong>Useful when</strong> you want quiet to grow a scene, with
            collection or hatch over several lessons.
          </li>
          <li>
            <strong>Limits:</strong> English only today; one meadow scene;
            relative scale, not dB.
          </li>
        </ul>

        <h3>Shy Safari — seven-scene quiet-reward original</h3>
        <p className="seo-evidence">Hands-on live scene · official timing</p>
        <p>
          The official site describes a free projector game: stay under the
          volume goal and shy animals appear. Scenes include savanna, reef,
          space, prehistoric, forest, jungle, and Arctic. Default too-loud
          reaction: animals run away; Pause is optional.
        </p>
        <SeoFigure
          src="/seo/tools/shy-safari-live.webp"
          width={1200}
          height={750}
          alt="Live Shy Safari savanna scene after Start"
          caption="Hands-on check, 19 December 2026: Shy Safari after Start on the public site. Microphone permission was granted in the test browser."
        />
        <ul>
          <li>
            <strong>Useful when</strong> you want more scene and language
            choice, or the class already loves the safari loop.
          </li>
          <li>
            <strong>Limits:</strong> still a relative classroom meter; progress
            is described as staying in the browser.
          </li>
        </ul>
        <p>
          <a href="https://www.shysafari.com/" rel="noopener noreferrer">
            Shy Safari official site
          </a>
          {" · "}
          <Link href="/guides/what-is-shy-safari/">What is Shy Safari?</Link>
        </p>

        <h3>Bouncy Balls — fast, playful, volume-reactive</h3>
        <p className="seo-evidence">Hands-on live menu</p>
        <p>
          Press Start bouncing, allow the microphone, and balls react to the
          room. After Start, the live menu we opened showed Microphone,
          Sensitivity, Total, Theme, and Noise Alert. Themes: Plastic, Emoji,
          Numbers, Bubbles, Eyeballs. Alerts: No sound, Beep, or Shush. There is
          no numbered classroom goal line.
        </p>
        <p>
          Sensitivity is a slider, not a Silent / Independent / Partner preset.
          The live page script we inspected scales that slider from 0 to 2 and
          the ball-count slider from 25 to 250. Older third-party write-ups that
          quote a 0–200 sensitivity range were not used. Raise sensitivity only
          until the balls move at the volume you actually want; a high setting
          can treat keyboard taps as noise.
        </p>
        <SeoFigure
          src="/seo/tools/bouncy-balls-live.webp"
          width={1200}
          height={750}
          alt="Bouncy Balls live screen with Sensitivity, Total, Theme, and Noise Alert controls"
          caption="Hands-on check, 19 December 2026: Bouncy Balls after Start bouncing, with the microphone turned on in the test browser."
        />
        <ul>
          <li>
            <strong>Useful when</strong> a young class needs an immediate
            cause-and-effect visual.
          </li>
          <li>
            <strong>Limits:</strong> the screen gets more active as the room
            gets louder. The privacy page we opened lists microphone permission
            without recording, and also says the service collects some personal
            data and uses hosting infrastructure. Read the current policy
            before projecting.
          </li>
        </ul>
        <p>
          <a href="https://bouncyballs.org/" rel="noopener noreferrer">
            bouncyballs.org
          </a>
        </p>

        <h3>ClassDojo Noise Meter — toolkit meter behind a teacher login</h3>
        <p className="seo-evidence">Official pages · live meter not opened</p>
        <p>
          ClassDojo’s public Noise Meter page describes a classroom meter that
          visualizes volume so students can self-manage. It lists customizable
          microphone sensitivity, fun animations, and remote control via a
          phone. The Toolkit page says the tools are free and part of the
          ClassDojo app on iOS, Android, and the web. Help Center instructions
          say to open a class, open Toolkit, and start Noise Meter; DojoCast
          can send the phone view to a computer or smartboard.
        </p>
        <p>
          In our {GUIDE_DATE_MODIFIED_LABEL} check,{" "}
          <a href="https://teach.classdojo.com/" rel="noopener noreferrer">
            teach.classdojo.com
          </a>{" "}
          redirected to a teacher login. We did not create an account, so the
          live meter UI, default sensitivity, and current animation were not
          hands-on verified. Third-party lists that describe green-to-red bar
          columns were not used as source of truth.
        </p>
        <SeoFigure
          src="/seo/tools/classdojo-login.webp"
          width={1200}
          height={750}
          alt="ClassDojo teacher login screen that appears before Toolkit"
          caption="Hands-on check, 19 December 2026: ClassDojo teacher login. The live Noise Meter sits behind this account wall."
        />
        <ul>
          <li>
            <strong>Useful when</strong> the class already uses ClassDojo and
            you want Toolkit tools on the same login.
          </li>
          <li>
            <strong>Limits:</strong> not a no-account projector page. Confirm
            current Toolkit access on the teacher account you already have.
          </li>
        </ul>
        <p>
          <a
            href="https://www.classdojo.com/toolkit/noisemeter/"
            rel="noopener noreferrer"
          >
            ClassDojo Noise Meter
          </a>
        </p>

        <h3>Classroomscreen Sound level — meter inside a teaching board</h3>
        <p className="seo-evidence">Hands-on board · official widget help</p>
        <p>
          Classroomscreen is an online whiteboard. Sound level is one widget
          among timers, polls, and other tools. Official pricing: Basic $0 with
          all 26 widgets; Pro $3/month billed $36/year to save and share
          screens. The Sound level help page describes a max-noise slider,
          optional bell, microphone select, and smoothing for coughs or dropped
          items. We opened an anonymous board. The first-run screen said
          unsaved boards need Pro to keep work.
        </p>
        <SeoFigure
          src="/seo/tools/classroomscreen-board.webp"
          width={1200}
          height={750}
          alt="Anonymous Classroomscreen board with the widget toolbar including Sound level"
          caption="Hands-on check, 19 December 2026: an anonymous Classroomscreen board. Sound level is launched from the bottom toolbar."
        />
        <ul>
          <li>
            <strong>Useful when</strong> the noise cue should sit beside the
            timer and lesson instructions.
          </li>
          <li>
            <strong>Limits:</strong> it is a dashboard meter, not a quiet-reward
            scene. Saving whole screens between periods is a Pro feature.
          </li>
        </ul>
        <p>
          <a href="https://classroomscreen.com/" rel="noopener noreferrer">
            Classroomscreen
          </a>
        </p>

        <h3>Too Noisy — classroom dial with optional stars and alarms</h3>
        <p className="seo-evidence">Official marketing page · paid web session not completed</p>
        <p>
          Too Noisy is a classroom noise meter from Edtech Monster. Official
          pages describe graphics that change as volume rises, a sensitivity
          slider, and, in Pro, alarms, counters, themes, damper, calibration,
          and star awards. Pricing is split across products: the App Store lists
          Too Noisy Pro at $7.99; the Pro web app pricing page lists $18 paid
          annually with a 30-day trial. The Pro web app required login in our
          earlier check, so we did not complete a full hands-on session.
        </p>
        <SeoFigure
          src="/seo/tools/toonoisy-marketing.webp"
          width={1200}
          height={750}
          alt="Too Noisy Pro official marketing page with mobile and web app buttons"
          caption="Official Too Noisy Pro marketing page, opened 19 December 2026. This is not a live classroom session."
        />
        <ul>
          <li>
            <strong>Useful when</strong> you want a dedicated noise dial,
            audible alerts, or star rewards, including on a tablet.
          </li>
          <li>
            <strong>Limits:</strong> the fuller feature set is paid. Confirm the
            current store listing before you buy.
          </li>
        </ul>
        <p>
          <a href="https://toonoisyapp.com/" rel="noopener noreferrer">
            toonoisyapp.com
          </a>
        </p>

        <h3>Classroom Noise Monitor — safari view plus traffic light</h3>
        <p className="seo-evidence">Hands-on Start listening</p>
        <p>
          The official page offers safari animals, a traffic light, a monster,
          and a dinosaur. Teachers drag a relative 0–100 limit. Optional alarms
          include chime, bell, or buzzer. The FAQ says the tool is free, with
          banner ads below the tool, never inside the monitor or fullscreen. It
          also states it is not the same product as Shy Safari. In our live
          check, Start listening began a safari session with a Quiet-for timer
          and a visible limit marker.
        </p>
        <SeoFigure
          src="/seo/tools/classroom-noise-monitor-live.webp"
          width={1200}
          height={750}
          alt="Classroom Noise Monitor safari view during a quiet listening session"
          caption="Hands-on check, 19 December 2026: Classroom Noise Monitor after Start listening, safari view, alarm off."
        />
        <ul>
          <li>
            <strong>Useful when</strong> you want a safari-style view or a
            simple traffic light, and ads below the tool are acceptable.
          </li>
          <li>
            <strong>Limits:</strong> safari animals hide together when the
            room is too loud, which is a different loop from a slow collection.
          </li>
        </ul>
        <p>
          <a href="https://classnoisemonitor.com/" rel="noopener noreferrer">
            classnoisemonitor.com
          </a>
        </p>

        <h3>RealTimeSoundMeter.org — a decibel estimator, not a class game</h3>
        <p className="seo-evidence">Hands-on idle dashboard · official limits</p>
        <p>
          The .org site is a free browser sound meter. The dashboard we opened
          showed a dB reading, Start Measuring, Align reading, Frequency, and
          History (30s). Official how-to: allow the microphone, watch the live
          reading, then Stop and Save Report for a local PDF with min, average,
          and max. The site says audio is processed in the browser and not
          uploaded. It also says the number is a reference-only estimate,
          device microphones vary, and the tool is not a certified Class 1/2
          meter.
        </p>
        <SeoFigure
          src="/seo/tools/realtimesoundmeter-org.webp"
          width={1200}
          height={750}
          alt="RealTimeSoundMeter.org idle dashboard with Start Measuring"
          caption="Hands-on check, 19 December 2026: RealTimeSoundMeter.org before a measurement. No classroom goal line is shown."
        />
        <ul>
          <li>
            <strong>Useful when</strong> a science class wants a rough number,
            a history graph, or a saved report, not a behaviour cue.
          </li>
          <li>
            <strong>Limits:</strong> no classroom volume goal, no quiet-reward
            scene, and not a substitute for a calibrated sound-level meter. The
            older .com address is a different site and is not the source used
            here.
          </li>
        </ul>
        <p>
          <a href="https://realtimesoundmeter.org/" rel="noopener noreferrer">
            realtimesoundmeter.org
          </a>
        </p>
      </section>

      <section aria-labelledby="best-privacy">
        <h2 id="best-privacy">Registration, projection, thresholds, and privacy</h2>
        <ul>
          <li>
            <strong>Account:</strong> Shy Safari, ShyCritters, Bouncy Balls,
            Classroom Noise Monitor, and RealTimeSoundMeter.org can be opened
            without a student login. Classroomscreen can be tried without
            paying; saving screens is Pro. ClassDojo Noise Meter and Too Noisy
            Pro web access required a teacher login in our checks.
          </li>
          <li>
            <strong>Threshold:</strong> a movable goal matters when silent
            reading and partner talk happen on the same day. Bouncy Balls uses
            a sensitivity slider instead of a labeled classroom line.
          </li>
          <li>
            <strong>Privacy:</strong> prefer tools that say audio is processed
            locally and not recorded. Read the current policy. School mic
            permission still applies.
          </li>
        </ul>
      </section>

      <section aria-labelledby="best-scenarios">
        <h2 id="best-scenarios">Which meter fits the lesson</h2>
        <div className="seo-table-wrap">
          <table>
            <caption className="seo-caption">
              Starting suggestions, not exclusive rankings.
            </caption>
            <thead>
              <tr>
                <th scope="col">Classroom moment</th>
                <th scope="col">Often a good fit</th>
                <th scope="col">Watch out for</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Silent reading or a test</td>
                <td>Quiet-reward scene, traffic light, or a low dashboard bar</td>
                <td>Bouncing or alarm sounds that become the event</td>
              </tr>
              <tr>
                <td>Independent work</td>
                <td>Shy Safari, ShyCritters, or Classroom Noise Monitor safari / monster views</td>
                <td>A goal so strict that every whisper empties the scene</td>
              </tr>
              <tr>
                <td>Partner or group talk</td>
                <td>A raised threshold on a goal-based meter, or Classroomscreen beside a timer</td>
                <td>Leaving the silent-work line in place during discussion</td>
              </tr>
              <tr>
                <td>Class already on ClassDojo</td>
                <td>ClassDojo Noise Meter from Toolkit</td>
                <td>Assuming it works without a teacher login</td>
              </tr>
              <tr>
                <td>Early years, first demo</td>
                <td>Bouncy Balls</td>
                <td>A sensitivity setting so high that ordinary work looks noisy</td>
              </tr>
              <tr>
                <td>Science or facilities check</td>
                <td>A calibrated meter; RealTimeSoundMeter.org only as a rough demo</td>
                <td>Treating a laptop dB estimate as a legal reading</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="best-choose">
        <h2 id="best-choose">How to choose a noise meter for teachers</h2>
        <ol>
          <li>Decide whether quiet should be rewarded, or loudness merely shown.</li>
          <li>Check that the classroom computer can grant microphone access.</li>
          <li>Prefer a relative classroom scale unless you truly need decibels.</li>
          <li>Set the goal or sensitivity for today’s activity, then teach the cue for two minutes.</li>
          <li>Ignore tools that hide price, ads, or recording claims.</li>
          <li>Turn the meter off when volume is not the learning goal.</li>
        </ol>
      </section>

      <section aria-labelledby="best-faq">
        <h2 id="best-faq">Teacher FAQ</h2>
        {faqs.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="best-sources">
        <h2 id="best-sources">Sources and related pages</h2>
        <ul className="seo-sources">
          <li>
            <a href="https://www.shysafari.com/" rel="noopener noreferrer">
              Shy Safari
            </a>
          </li>
          <li>
            <a href="https://bouncyballs.org/" rel="noopener noreferrer">
              Bouncy Balls
            </a>
            {" · "}
            <a href="https://bouncyballs.org/privacy/" rel="noopener noreferrer">
              privacy policy
            </a>
          </li>
          <li>
            <a href="https://www.classdojo.com/toolkit/noisemeter/" rel="noopener noreferrer">
              ClassDojo Noise Meter
            </a>
            {" · "}
            <a
              href="https://help.classdojo.com/hc/en-us/articles/115003765143-Using-Noise-Meter-and-Syncing-it-to-Your-Computer"
              rel="noopener noreferrer"
            >
              Help Center
            </a>
          </li>
          <li>
            <a href="https://classroomscreen.com/pricing" rel="noopener noreferrer">
              Classroomscreen pricing
            </a>
            {" · "}
            <a
              href="https://classroomscreen.com/widgets/sound-level"
              rel="noopener noreferrer"
            >
              Sound level widget
            </a>
          </li>
          <li>
            <a href="https://toonoisyapp.com/" rel="noopener noreferrer">
              Too Noisy
            </a>
          </li>
          <li>
            <a href="https://classnoisemonitor.com/" rel="noopener noreferrer">
              Classroom Noise Monitor
            </a>
          </li>
          <li>
            <a href="https://realtimesoundmeter.org/" rel="noopener noreferrer">
              RealTimeSoundMeter.org
            </a>
          </li>
        </ul>
        <p>
          Related:{" "}
          <Link href="/guides/what-is-shy-safari/">What is Shy Safari?</Link>
          {" · "}
          <Link href="/shy-safari-alternative/">Shy Safari alternative</Link>
          {" · "}
          <Link href="/privacy/">ShyCritters privacy</Link>
          {" · "}
          <Link href="/">classroom noise meter</Link>
        </p>
      </section>
    </ContentPage>
  );
}
