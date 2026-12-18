/**
 * Homepage structured data for crawlers and AI overviews.
 * Keep claims aligned with the live product (forest meadow, local-only audio).
 */

const faqEntities = [
  {
    question: "Is ShyCritters a free classroom noise meter?",
    answer:
      "Yes. There is no login, no subscription, and no ads inside the classroom tool in the current product. Open the page and start.",
  },
  {
    question: "Do students need phones or accounts?",
    answer:
      "No. Only the teacher display runs the meter. The whole class shares one screen.",
  },
  {
    question: "Does ShyCritters record the classroom?",
    answer:
      "No. Audio is processed locally for a loudness number only. Nothing is saved or sent as a recording.",
  },
  {
    question: "Does it show real decibels?",
    answer:
      "No. It uses a relative 0–100 scale you tune to your room and microphone — the honest approach for an uncalibrated browser mic.",
  },
  {
    question: "Will a sneeze scare every critter away?",
    answer:
      "Brief noises are meant to be ignored. The room must stay over the goal for a short stretch before critters react, and when they do, they leave one at a time rather than clearing the whole scene at once.",
  },
  {
    question: "What devices work with this classroom noise meter?",
    answer:
      "A laptop, Chromebook, or computer with a microphone and a modern browser such as Chrome, Edge, Firefox, or Safari. It is designed for a projector or interactive whiteboard.",
  },
] as const;

export function HomeJsonLd() {
  const software = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "ShyCritters",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web Browser",
    url: "https://shycritters.com/",
    description:
      "Free classroom noise meter for teachers. Project a classroom scene that fills with shy critters while the class stays under a volume goal. Audio stays on the computer; students need no devices.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    audience: {
      "@type": "EducationalAudience",
      educationalRole: "teacher",
    },
    featureList: [
      "Browser-based classroom noise meter",
      "Volume goal for silent, independent, and partner work",
      "Classroom scene discovery when the room stays calm",
      "Optional mystery hatch and habitat growth",
      "Local-only loudness measurement — no audio recording",
      "No student accounts or devices required",
    ],
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqEntities.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const webpage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Free Classroom Noise Meter for Teachers | ShyCritters",
    url: "https://shycritters.com/",
    description:
      "Teachers: project this free classroom noise meter. Quiet brings forest critters to the board—no student devices, no login, audio stays local.",
    isPartOf: {
      "@type": "WebSite",
      name: "ShyCritters",
      url: "https://shycritters.com/",
    },
    about: {
      "@type": "Thing",
      name: "classroom noise meter",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(software) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webpage) }}
      />
    </>
  );
}
