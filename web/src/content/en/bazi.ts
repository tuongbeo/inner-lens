import type { ArticleContent } from "@/content/types";

export const EN_BAZI_CONTENT = {
  kind: "method",
  meta: {
    title: "Bazi on Inner Lens",
    description:
      "Create a Bazi profile from confirmed birth details, explore time context, and compare two profiles without deterministic fate scoring.",
  },
  heading: "Bazi on Inner Lens",
  eyebrow: "A structure to observe, not a verdict on the future",
  intro: [
    "Bazi — often called the Four Pillars — uses birth date and time information to construct a traditional time-based chart and relationships among its components.",
    "Inner Lens focuses on calculating chart data consistently from confirmed inputs and conventions while keeping traditional interpretation separate from deterministic chart facts.",
  ],
  sections: [
    {
      id: "required-details",
      heading: "What does Inner Lens need?",
      paragraphs: [
        "Depending on the time basis you choose, ChatGPT may need to confirm:",
      ],
      bullets: [
        "birth date",
        "local birth time",
        "calendar convention when relevant",
        "gender when required by the calculation method",
        "IANA timezone",
        "birthplace label",
        "longitude if you explicitly choose solar-time correction",
        "day-boundary convention when the time is close to a boundary that could change the date or time branch",
      ],
      subsections: [
        {
          heading: "When longitude is needed",
          paragraphs: [
            "Not every request needs longitude. With civil time, confirmed local time and an IANA timezone are normally the primary inputs.",
          ],
        },
      ],
    },
    {
      id: "time-bases",
      heading: "Three time bases",
      definitions: [
        {
          term: "civil",
          description:
            "Uses the confirmed wall-clock time under the relevant IANA timezone.",
        },
        {
          term: "local-mean-solar",
          description:
            "Adjusts civil time for longitude relative to the standard meridian.",
        },
        {
          term: "apparent-solar",
          description:
            "Adds the Equation of Time to local mean solar time.",
        },
      ],
      paragraphs: [
        "Inner Lens does not assume that one solar correction is universally more correct across all traditions. If a correction creates a material chart change, that difference should be disclosed so the user knows which convention is being used.",
      ],
    },
    {
      id: "capabilities",
      heading: "What can you do with Bazi?",
      subsections: [
        {
          heading: "Create a personal profile",
          paragraphs: [
            "Generate a Bazi raw profile from confirmed birth details and use the structured result as the source for later explanation.",
          ],
        },
        {
          heading: "Explore annual and decade context",
          paragraphs: [
            "After a profile has been calculated in the current conversation, Inner Lens can return active-decade and annual-pillar context for reflective discussion.",
            "This is traditional context, not a statistical probability that an event will occur.",
          ],
        },
        {
          heading: "Compare two profiles",
          paragraphs: [
            "Inner Lens can compare selected structures between two Bazi profiles that were both calculated and confirmed in the same conversation.",
            "The goal is to surface points for discussion, not to generate a compatibility score or determine the quality of a relationship.",
          ],
        },
      ],
    },
    {
      id: "reading",
      heading: "How to read the result",
      subsections: [
        {
          heading: "1. Chart facts",
          paragraphs: [
            "For example, a pillar, branch, element, or structural relationship that actually appears in the structured result.",
          ],
        },
        {
          heading: "2. Traditional interpretation",
          paragraphs: [
            "An explanation of a traditional rule or reading, clearly labeled as interpretation.",
          ],
        },
        {
          heading: "3. Reflection",
          paragraphs: [
            "A question or perspective the user can consider in real life.",
            "If a claim is not supported by chart evidence or lies outside the calculation scope, it should not be presented as a fact.",
          ],
        },
      ],
    },
    {
      id: "boundaries",
      heading: "What Inner Lens does not do",
      bullets: [
        "It does not guarantee that you will become rich, poor, marry, divorce, or experience a specific event.",
        "It does not use Bazi to make investment decisions, diagnose health conditions, or give legal direction.",
        "It does not rank people by chart.",
        "It does not create a compatibility or fate score.",
        "It does not use a server-side profile from another conversation.",
        "It does not present traditional interpretation as scientific conclusion.",
      ],
    },
    {
      id: "prompts",
      heading: "Suggested prompts",
      quotes: [
        "Create my Bazi profile. First confirm the complete date, time, timezone, and any relevant convention; then show chart facts before interpretation.",
        "Use the Bazi profile we just created to explore the context for 2026. Keep tool data and traditional interpretation clearly separated.",
        "Compare these two Bazi profiles for points worth reflecting on. Do not rate compatibility or determine the future of the relationship.",
      ],
      links: [{ label: "Open Inner Lens in ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
