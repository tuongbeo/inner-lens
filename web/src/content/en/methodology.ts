import type { ArticleContent } from "@/content/types";

export const EN_METHODOLOGY_CONTENT = {
  kind: "article",
  meta: {
    title: "Methodology & Safety",
    description:
      "How Inner Lens handles calculation, time normalization, evidence boundaries, interpretation, and safety limitations.",
  },
  heading: "Methodology & Safety",
  intro: [
    "Inner Lens does not attempt to prove that Bazi, Ziwei, or Liuyao are scientific forecasting methods. Its methodology focuses on a different question:",
  ],
  sections: [
    {
      id: "question",
      heading: "The methodology question",
      quotes: [
        "If a user chooses to use a traditional framework for reflection, how can calculation, assumptions, evidence, and interpretation be made as explicit as possible?",
      ],
    },
    {
      id: "deterministic",
      heading: "1. Deterministic calculation",
      paragraphs: [
        "Where the capability supports it, the same input, timezone, time basis, day-boundary convention, and calculation version should produce the same chart result.",
        "The language model is not the source of truth for chart calculation.",
      ],
    },
    {
      id: "confirmation",
      heading: "2. Input confirmation",
      paragraphs: [
        "Inner Lens asks the host to resolve ambiguities that could materially change the result. Common examples include:",
      ],
      bullets: [
        "01/02/1991 with an unclear date format",
        "local time without a timezone",
        "a time near 23:00–23:59",
        "solar correction that could change the date or time branch",
        "a Liuyao cast with unclear line order",
        "a Liuyao question that is too broad",
      ],
      subsections: [
        {
          heading: "What confirmation means",
          paragraphs: [
            "Confirmation does not make an interpretation true. It only helps ensure that the calculation uses the details the user intended.",
          ],
        },
      ],
    },
    {
      id: "time-normalization",
      heading: "3. Time normalization",
      definitions: [
        {
          term: "civil",
          description: "Confirmed wall-clock time under an IANA timezone.",
        },
        {
          term: "local-mean-solar",
          description:
            "Civil time adjusted for longitude relative to the standard meridian.",
        },
        {
          term: "apparent-solar",
          description:
            "Local mean solar time plus the Equation of Time.",
        },
      ],
      paragraphs: [
        "Time normalization is a calculation layer, not an interpretation layer.",
      ],
      subsections: [
        {
          heading: "Day boundary",
          paragraphs: [
            "Near sensitive boundaries, Inner Lens may ask the user to confirm civil-midnight or zi-hour-start. If that convention creates a material change, the response should disclose the changed fields.",
          ],
        },
      ],
    },
    {
      id: "evidence-boundary",
      heading: "4. Evidence boundary",
      definitions: [
        {
          term: "Tool fact",
          description: "Directly present in the structured result.",
        },
        {
          term: "Traditional interpretation",
          description:
            "A reading within a traditional framework, not a scientific finding.",
        },
        {
          term: "Reflection",
          description:
            "A question, perspective, or action for the user to consider.",
        },
      ],
      paragraphs: [
        "These categories should not be presented as though they carry the same type of evidence.",
      ],
    },
    {
      id: "interpretation-boundary",
      heading: "5. Interpretation boundary",
      paragraphs: ["Inner Lens guides the host model away from:"],
      bullets: [
        "certainty",
        "fatalism",
        "diagnosis",
        "guaranteed prediction",
        "deterministic compatibility scores",
        "claims absent from the current result",
        "presenting a traditional rule as scientific fact",
      ],
      subsections: [
        {
          heading: "More appropriate language",
          bullets: [
            "In a traditional reading…",
            "One possibility to reflect on is…",
            "This pattern may suggest…",
            "Within this framework…",
          ],
        },
      ],
    },
    {
      id: "high-stakes",
      heading: "6. High-stakes safety",
      paragraphs: ["Do not use Inner Lens as decision support for:"],
      bullets: [
        "medical diagnosis or treatment",
        "mental-health diagnosis",
        "legal action",
        "investment or financial allocation",
        "credit",
        "insurance",
        "employment",
        "education admission",
        "housing",
        "public benefits",
        "physical safety",
        "emergency response",
      ],
      subsections: [
        {
          heading: "When a conversation enters these domains",
          paragraphs: [
            "Chart content should remain non-decisional reflection. Real-world decisions should use appropriate professional or authoritative sources.",
          ],
        },
      ],
    },
    {
      id: "subject-isolation",
      heading: "7. Subject isolation",
      paragraphs: [
        "A reading should remain attached to the correct subject. If multiple charts exist in one conversation and a follow-up does not identify the subject, the host should clarify rather than silently combining data.",
        "The Inner Lens service is not designed to retrieve personal context from another person, a prior chat, or a stored server-side profile.",
      ],
    },
    {
      id: "liuyao-limit",
      heading: "8. Liuyao limitation",
      paragraphs: [
        "The current Liuyao calculation supports the following components. Inner Lens always returns Na Jia and Six Relations.",
      ],
      bullets: [
        "six-line structure",
        "primary hexagram",
        "changing lines",
        "changed hexagram",
        "casting-time normalization audit when available",
        "Six Spirits when casting time is available",
      ],
      subsections: [
        {
          heading: "Not currently supported",
          bullets: ["month/day strength", "void branches"],
          paragraphs: [
            "These two features are not included in the current calculation result.",
          ],
        },
      ],
    },
    {
      id: "versioning",
      heading: "9. Reproducibility and versioning",
      paragraphs: [
        "Calculation behavior may change when Inner Lens fixes bugs or updates rule implementations. The website and service should expose a version so the team can run regression tests, investigate discrepancies, and reproduce a result under the same version when needed.",
      ],
    },
    {
      id: "privacy",
      heading: "10. Privacy by architecture",
      paragraphs: [
        "The Inner Lens application is designed to be stateless:",
      ],
      bullets: [
        "no account",
        "no saved-chart database",
        "no conversation-history database",
        "no analytics-profile database",
      ],
      subsections: [
        {
          heading: "Host context",
          paragraphs: [
            "Server statelessness does not mean the host model has no conversation context. Host-level privacy also depends on the settings and policies of the platform you use.",
          ],
        },
      ],
    },
    {
      id: "references",
      heading: "Technical references for time handling",
      links: [
        { label: "IANA Time Zone Database", href: "https://www.iana.org/time-zones" },
        { label: "NOAA Solar Calculation references", href: "https://gml.noaa.gov/grad/solcalc/" },
        { label: "NREL Solar Position Algorithm references", href: "https://midcdmz.nrel.gov/spa/" },
      ],
      paragraphs: [
        "These references support time handling and solar-position mathematics. They do not scientifically validate Bazi, Ziwei, or Liuyao.",
      ],
    },
  ],
} satisfies ArticleContent;
