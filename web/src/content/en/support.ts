import type { ArticleContent } from "@/content/types";

export const EN_SUPPORT_CONTENT = {
  kind: "article",
  meta: {
    title: "Support",
    description:
      "How to troubleshoot issues, report problems, and contact Inner Lens support without sending unnecessary sensitive data.",
  },
  heading: "Support",
  eyebrow: "We are here to help",
  sections: [
    {
      id: "before-reporting",
      heading: "Before reporting a problem",
      paragraphs: ["If Inner Lens does not behave as expected, check:"],
      bullets: [
        "Did you clearly specify Bazi, Ziwei, or Liuyao?",
        "Did ChatGPT confirm the date format, local time, and IANA timezone?",
        "If using solar time, were longitude and the time basis confirmed?",
        "If entering Liuyao lines, did you provide exactly six values in bottom-to-top order?",
        "Are you requesting a capability outside the current scope?",
      ],
      subsections: [
        {
          heading: "Start fresh when needed",
          paragraphs: [
            "In many cases, starting a new conversation with clear inputs removes context ambiguity.",
          ],
        },
      ],
    },
    {
      id: "status",
      heading: "Basic service checks",
      bullets: [
        "Website: https://inner.lens.io.vn/",
        "MCP endpoint: https://inner.lens.io.vn/mcp",
        "Health endpoint: https://inner.lens.io.vn/health",
      ],
      subsections: [
        {
          heading: "Isolate the issue",
          paragraphs: [
            "If the website works but a tool does not, the issue may be with the connection, host surface, or MCP request rather than the landing page.",
          ],
        },
      ],
    },
    {
      id: "bug-report",
      heading: "Reporting a bug",
      paragraphs: ["Include:"],
      bullets: [
        "when the issue occurred and the timezone",
        "the method involved: Bazi, Ziwei, or Liuyao",
        "the minimum steps or prompt needed to reproduce it",
        "the error message, if any",
        "the Inner Lens version, if displayed",
        "the host or surface you were using",
        "a screenshot with personal data redacted, if needed",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
      subsections: [
        {
          heading: "Do not email unless necessary",
          bullets: [
            "full birth date and time",
            "private conversation transcripts",
            "government IDs or passport numbers",
            "passwords",
            "API keys",
            "MFA codes",
            "payment information",
            "medical records",
            "another person's sensitive data",
          ],
          paragraphs: [
            "If the issue occurs only with a particular input, use a fictional or redacted reproduction whenever possible.",
          ],
        },
      ],
    },
    {
      id: "different-chart",
      heading: "My input is correct but the chart looks different",
      paragraphs: ["Possible causes include:"],
      bullets: [
        "a different date format",
        "a different timezone",
        "DST handling",
        "civil time vs solar time",
        "a different longitude",
        "civil-midnight vs zi-hour-start",
        "a calculation-version change",
        "a traditional school using different rules",
      ],
      subsections: [
        {
          heading: "Report the convention",
          paragraphs: [
            "When reporting a discrepancy, describe the convention you expected rather than only stating that the chart is wrong.",
          ],
        },
      ],
    },
    {
      id: "delete-data",
      heading: "I want to delete my data",
      paragraphs: [
        "The Inner Lens application does not store saved charts or profiles or conversation history in its database.",
        "For ChatGPT conversation history or Memory, use ChatGPT's data controls.",
        "If you believe an Inner Lens technical log may contain data related to a specific incident, contact support with the incident time and the minimum technical details required to investigate it.",
      ],
    },
    {
      id: "openai-support",
      heading: "I need help from OpenAI",
      paragraphs: [
        "Inner Lens is an independent service. The following issues should be handled through OpenAI Support:",
      ],
      bullets: [
        "ChatGPT accounts",
        "subscriptions or billing",
        "ChatGPT Memory",
        "conversation deletion in ChatGPT",
        "Plugin or connection permissions on the ChatGPT side",
        "OpenAI policy enforcement",
      ],
    },
    {
      id: "safety",
      heading: "Safety",
      paragraphs: [
        "Inner Lens is not an emergency or professional-advice service.",
        "If an issue concerns real-world health, safety, legal, or financial matters, do not delay appropriate professional support while waiting for a chart interpretation.",
      ],
    },
    {
      id: "contact",
      heading: "Contact",
      paragraphs: [
        "When possible, use the subject: [Inner Lens Support] <short description>.",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
  ],
} satisfies ArticleContent;
