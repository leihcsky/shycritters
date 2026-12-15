import { ClassroomShell } from "@/components/classroom/ClassroomShell";

export default function HomePage() {
  return (
    <main>
      <ClassroomShell />
      <section className="seo-section" aria-label="About Shy Critters">
        <h1
          style={{
            fontFamily: "var(--font-fraunces), var(--sc-font-display)",
            fontSize: "clamp(2rem, 4vw, 2.75rem)",
            margin: "0 0 0.75rem",
            color: "#f4f7f2",
          }}
        >
          Make Quiet Time Magical
        </h1>
        <p>
          Shy Critters is a free interactive classroom noise meter for teachers.
          Students need no devices, accounts, or clicks — the class simply finds
          a voice level that fits the activity, and shy forest creatures may
          appear.
        </p>

        <h2>How it works</h2>
        <ol>
          <li>Start a session on the classroom display (microphone optional in Demo).</li>
          <li>Keep volume in a healthy teaching range to discover critters.</li>
          <li>Too loud for too long? Critters hide, pause, or rest — then return.</li>
          <li>Permanent discoveries stay with the class; Reset never erases them.</li>
        </ol>

        <h2>Privacy</h2>
        <p>
          Audio is processed locally in the browser for volume estimation only.
          Shy Critters does not record, upload, or store classroom audio, student
          names, or volume histories.
        </p>

        <h2>FAQ</h2>
        <p>
          <strong>Do students need phones?</strong> No. Only the teacher display
          runs the tool.
        </p>
        <p>
          <strong>Is it free?</strong> Yes — no ads, no login, no subscriptions
          in the current scope.
        </p>
      </section>
    </main>
  );
}
