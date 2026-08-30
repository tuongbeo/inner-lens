import type { ArticleContent } from "@/content/types";

export const EN_ZIWEI_CONTENT = {
  kind: "method",
  meta: {
    title: "Ziwei on Inner Lens",
    description:
      "Create a complete twelve-palace Ziwei chart from confirmed birth details, with structured data, visual presentation, and conditional interpretation.",
  },
  heading: "Ziwei on Inner Lens",
  eyebrow: "Chart first. Interpretation second.",
  intro: [
    "Ziwei is a traditional chart system with a rich structure. When a language model reconstructs the chart directly in prose, a small input or calculation error can propagate into many incorrect conclusions.",
    "Inner Lens prioritizes confirmed input → deterministic chart data → twelve-palace presentation → conditional interpretation.",
  ],
  sections: [
    {
      id: "before-calculation",
      heading: "Before the chart is calculated",
      paragraphs: [
        "ChatGPT is designed to confirm details that can affect the chart, including:",
      ],
      bullets: [
        "the subject being read",
        "birth date and date format",
        "local birth time",
        "IANA timezone",
        "gender when required by the calculation method",
        "relevant birthplace/context",
        "time basis",
        "day-boundary convention near sensitive boundaries",
      ],
      subsections: [
        {
          heading: "Disclose material changes",
          paragraphs: [
            "If a correction changes the date or time branch, that difference should be disclosed before interpretation.",
          ],
        },
      ],
    },
    {
      id: "twelve-palaces",
      heading: "The twelve-palace chart",
      paragraphs: [
        "Inner Lens can produce a structured Ziwei profile and present a complete twelve-palace chart.",
        "The visual chart is a presentation layer. The structured result remains the source for chart facts.",
        "If a surface cannot render the visual component, the system should use a text alternative rather than silently omitting the chart.",
      ],
    },
    {
      id: "reading",
      heading: "How should a reading be presented?",
      subsections: [
        {
          heading: "Step 1 — Chart overview",
          paragraphs: [
            "Let the user see the overall structure before interpretation.",
          ],
        },
        {
          heading: "Step 2 — Deterministic facts",
          paragraphs: [
            "State facts that are directly present in the result. Do not reconstruct them from memory or another conversation.",
          ],
        },
        {
          heading: "Step 3 — Traditional interpretation",
          paragraphs: [
            "Explain the palaces or patterns relevant to the user with language such as “In a traditional reading…”, “One possible interpretation is…”, or “Within this framework…”.",
            "Avoid statements such as “You will definitely…”, “Your fate requires…”, or “This proves that…”.",
          ],
        },
        {
          heading: "Step 4 — Reflection",
          paragraphs: [
            "End with grounded points for reflection or real-world action tied to the evidence already discussed.",
          ],
        },
      ],
    },
    {
      id: "common-topics",
      heading: "Common areas of reflection",
      bullets: [
        "self-understanding and response patterns",
        "work and preferred environments",
        "finances as reflection, not investment advice",
        "relationships",
        "changing themes across periods",
        "specific palaces in the chart",
      ],
      paragraphs: [
        "A chart should not be used to establish health status, fertility, life expectancy, or personal risk as a medical fact.",
      ],
    },
    {
      id: "boundaries",
      heading: "What Inner Lens does not do",
      bullets: [
        "It does not claim that Ziwei is a scientific assessment.",
        "It does not guarantee future outcomes.",
        "It does not diagnose medical or mental-health conditions.",
        "It does not make career, investment, credit, or legal decisions for the user.",
        "It should not use another person's chart details unless the user has the right to provide them.",
        "The MCP service does not rely on memory outside the current conversation.",
      ],
    },
    {
      id: "prompts",
      heading: "Suggested prompts",
      quotes: [
        "Create my Ziwei chart. Clarify the date format and confirm all required details before calling the tool. Show the chart before interpreting it.",
        "Return only the chart and structured data, with no interpretation.",
        "From this chart, explore themes related to work using the traditional framework, but do not guarantee outcomes or make decisions for me.",
      ],
      links: [{ label: "Open Inner Lens in ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
