import type { ArticleContent } from "@/content/types";

export const EN_HOW_IT_WORKS_CONTENT = {
  kind: "article",
  meta: {
    title: "How Inner Lens works",
    description:
      "From input confirmation to MCP calculation, structured results, chart presentation, and conditional interpretation.",
  },
  heading: "How Inner Lens works",
  intro: [
    "Inner Lens separates a reading into multiple layers of responsibility instead of trying to do everything inside one component.",
  ],
  sections: [
    {
      id: "flow",
      heading: "One conversation, multiple layers of responsibility",
      codeBlock:
        "You\n↓\nChatGPT clarifies and confirms\n↓\nInner Lens MCP tool\n↓\nInput validation\n↓\nTime normalization + calculation\n↓\nStructured result\n↓\nChart / text presentation\n↓\nChatGPT gives a conditional interpretation\n↓\nYou decide what it means for you",
    },
    {
      id: "goal",
      heading: "1. Start with a goal",
      paragraphs: ["For example:"],
      bullets: [
        "create a Bazi profile",
        "create a Ziwei chart",
        "explore annual context",
        "compare two Bazi profiles",
        "create a Liuyao cast",
        "calculate an existing six-line cast",
      ],
      subsections: [
        {
          heading: "Stay within scope",
          paragraphs: [
            "A more concrete question makes it easier to keep the conversation within scope.",
          ],
        },
      ],
    },
    {
      id: "clarify",
      heading: "2. ChatGPT resolves ambiguity",
      paragraphs: [
        "A tool call should not happen merely because the input looks complete. Details that may require confirmation include:",
      ],
      bullets: [
        "date format",
        "local date/time",
        "timezone",
        "subject",
        "gender when required by the calculation",
        "time basis",
        "longitude for solar-time modes",
        "day-boundary convention",
        "Liuyao line order",
        "one concrete Liuyao question",
      ],
    },
    {
      id: "mcp",
      heading: "3. Inner Lens receives input through MCP",
      paragraphs: [
        "Inner Lens is a remote MCP service. Tool inputs are validated before calculation.",
        "The service currently does not require:",
      ],
      bullets: [
        "an Inner Lens user account",
        "a password",
        "payment-card details",
        "a user's OpenAI API key",
        "a stored user-profile database",
      ],
    },
    {
      id: "time-normalization",
      heading: "4. Time normalization is handled separately",
      paragraphs: [
        "For time-sensitive charts, Inner Lens keeps time normalization out of the language model. The system can:",
      ],
      bullets: [
        "resolve IANA timezone semantics",
        "account for DST through timezone data",
        "use civil time",
        "adjust local mean solar time for longitude",
        "add the Equation of Time for apparent solar time",
        "record boundary sensitivity",
      ],
      subsections: [
        {
          heading: "No silent chart changes",
          paragraphs: [
            "If a convention changes a material field, that change should be disclosed instead of silently changing the chart.",
          ],
        },
      ],
    },
    {
      id: "structured-result",
      heading: "5. Calculation returns a structured result",
      paragraphs: ["The structured result becomes the source for:"],
      bullets: [
        "chart facts",
        "chart rendering",
        "follow-up context tools",
        "interpretation inside the conversation",
      ],
      subsections: [
        {
          heading: "Do not reconstruct from memory",
          paragraphs: [
            "The language model should not reconstruct a raw chart from memory or from another conversation.",
          ],
        },
      ],
    },
    {
      id: "presentation",
      heading: "6. Chart presentation is separate from reasoning",
      paragraphs: [
        "Inner Lens supports visual chart presentation and a text alternative. Users can inspect chart structure before prose interpretation, and accessibility or UI limitations do not remove the core information.",
      ],
    },
    {
      id: "interpretation",
      heading: "7. ChatGPT interprets",
      paragraphs: [
        "Inner Lens does not operate a separate LLM to write predictions. The host model uses the structured result to explain the chart.",
        "A response that follows the product principles should distinguish tool evidence from traditional interpretation and keep interpretive language conditional.",
      ],
    },
    {
      id: "follow-ups",
      heading: "8. Follow-ups reuse the current conversation result",
      paragraphs: [
        "A Bazi raw profile created in the current conversation can be passed to:",
      ],
      bullets: [
        "life-cycle context",
        "annual context",
        "compatibility structure",
      ],
      subsections: [
        {
          heading: "The server does not save profiles",
          paragraphs: [
            "This reduces the need to guess the chart again. The Inner Lens server does not save that profile for retrieval in a later conversation.",
          ],
        },
      ],
    },
    {
      id: "memory",
      heading: "Host memory and server statelessness are different things",
      paragraphs: [
        "Inner Lens has no server-side profile database. However, an MCP server cannot change account-level Memory or context behavior in ChatGPT.",
        "If you need host-level isolation, use the controls available in ChatGPT, such as Temporary Chat or appropriate Memory settings.",
      ],
    },
    {
      id: "principle",
      heading: "The core principle",
      quotes: [
        "Inner Lens is responsible for structured calculation within its supported capability. ChatGPT is responsible for presentation and interpretation. You keep the decision.",
      ],
    },
  ],
} satisfies ArticleContent;
