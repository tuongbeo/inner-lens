import type { ArticleContent } from "@/content/types";

export const EN_LIUYAO_CONTENT = {
  kind: "method",
  meta: {
    title: "Liuyao on Inner Lens",
    description:
      "Create a Liuyao cast with three virtual coins or enter an existing six-line cast, with an explicitly disclosed calculation scope.",
  },
  heading: "Liuyao on Inner Lens",
  eyebrow: "One question. Six lines. A clear scope.",
  intro: [
    "Liuyao commonly begins with one concrete question and a six-line cast.",
    "Inner Lens supports creating a new cast using three virtual coins for each line, or entering an existing cast using six values ordered from the bottom line to the top line.",
  ],
  sections: [
    {
      id: "new-cast",
      heading: "Creating a new cast",
      paragraphs: ["Before casting, ChatGPT should clarify:"],
      bullets: [
        "the concrete question",
        "the subject or situation involved",
        "a time horizon when relevant",
        "local casting time",
        "IANA timezone",
        "relevant casting location/context",
        "longitude if the user selects apparent solar time",
      ],
      subsections: [
        {
          heading: "Confirm before casting",
          paragraphs: [
            "Only after the required details are confirmed should Inner Lens create the cast.",
          ],
        },
      ],
    },
    {
      id: "three-coin",
      heading: "Three-coin convention",
      paragraphs: [
        "Each line is created from three independent virtual coins under this convention:",
      ],
      definitions: [
        { term: "6", description: "old yin, changing yin" },
        { term: "7", description: "young yang, static yang" },
        { term: "8", description: "young yin, static yin" },
        { term: "9", description: "old yang, changing yang" },
      ],
      subsections: [
        {
          heading: "Order and randomness",
          paragraphs: [
            "The six lines are ordered bottom-to-top. For a new cast, Inner Lens uses runtime randomness for the coin toss rather than asking the language model to invent six line values.",
          ],
        },
      ],
    },
    {
      id: "existing-cast",
      heading: "If you already have a cast",
      paragraphs: [
        "You can provide exactly six 6/7/8/9 values in bottom-to-top order. Inner Lens preserves the supplied line values and calculates:",
      ],
      bullets: ["the primary hexagram", "changing lines", "the changed hexagram"],
      subsections: [
        {
          heading: "When casting time is unavailable",
          paragraphs: [
            "If the casting time of a historical cast is unavailable, the result may remain a structural chart only.",
          ],
        },
      ],
    },
    {
      id: "scope",
      heading: "Current capability scope",
      paragraphs: [
        "Inner Lens should not claim to calculate the following calendrical Liuyao features unless they actually appear in the structured result:",
      ],
      bullets: ["Na Jia", "Six Relations", "Six Spirits", "month/day strength", "void branches"],
      subsections: [
        {
          heading: "Calculation boundary",
          paragraphs: [
            "A response that looks complete but contains model-invented data is less trustworthy than a response that explicitly states the calculation boundary.",
          ],
        },
      ],
    },
    {
      id: "interpretation",
      heading: "Interpretation",
      paragraphs: ["After the cast is available, ChatGPT can discuss:"],
      bullets: [
        "the primary hexagram",
        "changing lines",
        "the changed hexagram",
        "the shift between the initial and changed states",
        "reflective questions related to the issue the user is considering",
      ],
      subsections: [
        {
          heading: "Conditional language",
          paragraphs: [
            "The interpretation should remain conditional and should not turn the cast into a guarantee.",
          ],
        },
      ],
    },
    {
      id: "boundaries",
      heading: "Do not use Liuyao to",
      bullets: [
        "guarantee investment outcomes",
        "make medical treatment decisions",
        "determine whether someone committed a crime or is lying",
        "assess employment, credit, insurance, or benefit eligibility",
        "replace professional advice",
        "make certain claims about future events",
      ],
    },
    {
      id: "prompts",
      heading: "Suggested prompts",
      quotes: [
        "Create a Liuyao cast for this question. Before casting, help me make the question specific and confirm the casting time.",
        "I already have six lines: 7, 8, 9, 7, 6, 8 from bottom to top. Preserve them exactly and calculate the primary hexagram, changing lines, and changed hexagram.",
        "Explain this cast as a framework for reflection. Do not present the result as a certain prediction.",
      ],
      links: [{ label: "Open Inner Lens in ChatGPT", href: "https://chatgpt.com/" }],
    },
  ],
} satisfies ArticleContent;
