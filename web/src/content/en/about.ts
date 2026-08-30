import type { ArticleContent } from "@/content/types";

export const EN_ABOUT_CONTENT = {
  kind: "article",
  meta: {
    title: "About Inner Lens",
    description:
      "Why Inner Lens separates calculation from interpretation and sets clear boundaries around Bazi, Ziwei, and Liuyao.",
  },
  heading: "About Inner Lens",
  eyebrow: "A tool for reflection, not a prediction machine",
  intro: [
    "Inner Lens was built around a specific problem: when traditional systems such as Bazi, Ziwei, and Liuyao are brought into an AI conversation, calculation, assumptions, and interpretation can easily become mixed together.",
    "Inner Lens separates details confirmed by the user, data produced by the calculation engine, traditional interpretation explained by ChatGPT, and reflection or action considered by the user.",
    "The goal is not to turn a traditional system into science. The goal is to make the experience more transparent, more consistent, and less likely to create false certainty.",
  ],
  sections: [
    {
      id: "design-principles",
      heading: "Design principles",
      subsections: [
        {
          heading: "The model should not improvise calculations",
          paragraphs: [
            "Facts that can be derived from calendar rules, timezone handling, time conventions, or chart logic should come from a calculation tool rather than being reconstructed by a language model.",
          ],
        },
        {
          heading: "Interpretation should identify itself as interpretation",
          paragraphs: [
            "A traditional rule or chart reading should not be presented as though it were a scientific fact or an empirically validated conclusion.",
          ],
        },
        {
          heading: "Ambiguity should be resolved before a tool call",
          paragraphs: [
            "01/02/1991 can be interpreted under different date formats. 23:30 may sit near a day-boundary convention. A birthplace should not silently become a longitude without confirmation.",
            "Inner Lens is designed to clarify and confirm before calculating.",
          ],
        },
        {
          heading: "Context needs boundaries",
          paragraphs: [
            "Inner Lens is designed to use details and Inner Lens results from the current conversation for each reading. The service has no user-profile database and does not rely on a stored server-side profile.",
          ],
        },
      ],
    },
    {
      id: "where-it-runs",
      heading: "Where does Inner Lens run?",
      paragraphs: [
        "Inner Lens is an independent service that connects to a compatible host through the Model Context Protocol (MCP).",
        "Inside ChatGPT, the host can:",
      ],
      bullets: [
        "clarify and confirm inputs",
        "call an Inner Lens tool",
        "receive a structured result",
        "display a chart",
        "interpret the result in the conversation",
      ],
      subsections: [
        {
          heading: "Relationship to OpenAI",
          paragraphs: [
            "Inner Lens is not OpenAI or ChatGPT and does not claim to be created, operated, sponsored, certified, or endorsed by OpenAI.",
          ],
        },
      ],
    },
    {
      id: "current-capabilities",
      heading: "Current capabilities",
      subsections: [
        {
          heading: "Bazi",
          bullets: [
            "Personal Bazi profile",
            "Civil / local mean solar / apparent solar time basis",
            "Day-boundary sensitivity",
            "Active-decade and annual context",
            "Two-profile structural comparison context",
            "Visual chart presentation",
          ],
        },
        {
          heading: "Ziwei",
          bullets: [
            "Personal Ziwei profile",
            "Complete 12-palace chart",
            "Structured chart data",
            "Accessible visual/text presentation",
            "Time and boundary confirmation flow",
          ],
        },
        {
          heading: "Liuyao",
          bullets: [
            "New three-coin virtual cast",
            "Existing six-line cast input",
            "Primary hexagram",
            "Changing lines",
            "Changed hexagram",
            "Casting-time normalization audit when provided",
          ],
          paragraphs: [
            "Current capability should not be described more broadly than the implementation. Calendrical Liuyao features such as Na Jia, Six Relations, Six Spirits, month/day strength, or void branches should not be represented as available unless the calculation engine actually supplies them.",
          ],
        },
      ],
    },
    {
      id: "no-fate-score",
      heading: "No “fate score”",
      paragraphs: ["Inner Lens does not generate a number that says:"],
      bullets: [
        "a person is objectively good or bad",
        "two people are X% compatible",
        "a year will certainly be good or bad",
        "an event will certainly happen",
        "a decision should be made solely because of a chart",
      ],
      subsections: [
        {
          heading: "User agency",
          paragraphs: [
            "A reflection system is more useful when it preserves context, uncertainty, and user agency.",
          ],
        },
      ],
    },
    {
      id: "stateless",
      heading: "A stateless product",
      paragraphs: [
        "Inner Lens does not require a separate account and has no application database storing:",
      ],
      bullets: [
        "birth profiles",
        "chart history",
        "casting history",
        "conversation history",
        "user analytics profiles",
      ],
      subsections: [
        {
          heading: "Current-request processing",
          paragraphs: [
            "Required data is processed to return the result for the current request. Infrastructure providers may process technical metadata necessary to operate and protect the service; see the Privacy Policy for details.",
          ],
        },
      ],
    },
    {
      id: "scope",
      heading: "Scope statement",
      paragraphs: ["Inner Lens is not a:"],
      bullets: [
        "scientific personality assessment",
        "mental-health assessment",
        "diagnostic tool",
        "medical, legal, or financial adviser",
        "employment, credit, insurance, housing, or education decision system",
        "emergency service",
        "guaranteed forecasting service",
      ],
      subsections: [
        {
          heading: "Purpose",
          paragraphs: [
            "It is a structured reflection tool for people who want to engage with traditional systems while keeping chart facts, interpretation, and limitations explicit.",
          ],
        },
      ],
    },
  ],
} satisfies ArticleContent;
