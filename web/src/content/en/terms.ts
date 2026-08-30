import type { ArticleContent } from "@/content/types";

export const EN_TERMS_CONTENT = {
  kind: "legal",
  meta: {
    title: "Terms of Use",
    description: "Terms governing use of the Inner Lens website and MCP tools.",
  },
  heading: "Terms of Use",
  updated: "Updated August 30, 2026",
  intro: [
    "By accessing the website or using Inner Lens tools, you agree to use the service under the terms below.",
  ],
  sections: [
    {
      id: "what-it-is",
      heading: "1. What Inner Lens is",
      paragraphs: [
        "Inner Lens is a self-discovery and reflection tool that uses structured data from traditional systems such as Bazi, Ziwei, and Liuyao.",
        "Inner Lens provides calculation and presentation within its published capability. Traditional interpretation may be produced by a host model such as ChatGPT.",
      ],
    },
    {
      id: "what-it-is-not",
      heading: "2. What Inner Lens is not",
      paragraphs: ["Inner Lens is not a:"],
      bullets: [
        "scientific assessment",
        "guaranteed prediction service",
        "medical or mental-health service",
        "legal service",
        "financial or investment adviser",
        "emergency service",
        "eligibility or risk-scoring system for high-impact decisions",
      ],
      subsections: [
        {
          heading: "Use boundary",
          paragraphs: [
            "Do not use the result as the sole basis for a consequential decision.",
          ],
        },
      ],
    },
    {
      id: "independent",
      heading: "3. Independent third-party service",
      paragraphs: [
        "Inner Lens is an independent service that uses the Model Context Protocol to connect to compatible hosts.",
        "Inner Lens is not OpenAI or ChatGPT and does not claim to be created, operated, sponsored, certified, or endorsed by OpenAI.",
        "Your use of ChatGPT remains subject to OpenAI's terms, policies, and account controls.",
      ],
    },
    {
      id: "conditions",
      heading: "4. Conditions of use",
      paragraphs: ["You must:"],
      bullets: [
        "meet the age requirements of the host platform and applicable law",
        "provide only information you have the right to provide",
        "not use the service for unlawful purposes",
        "not intentionally overload, interfere with, or disrupt the service",
        "not attempt to bypass security or access controls",
        "not use outputs to automate high-impact decisions about another person",
      ],
    },
    {
      id: "other-data",
      heading: "5. Other people's personal data",
      paragraphs: [
        "If you provide birth details or other data about another person, you are responsible for ensuring that you have an appropriate right or consent to do so.",
        "Inner Lens is not designed to profile another person for employment, credit, insurance, housing, education, healthcare, law-enforcement, or similar consequential decisions.",
      ],
    },
    {
      id: "accuracy",
      heading: "6. Accuracy and limitations",
      paragraphs: [
        "We aim to keep calculations consistent within the current implementation and version. However:",
      ],
      bullets: [
        "incorrect inputs produce incorrect results",
        "different time conventions can produce different charts",
        "traditional schools may use different rules",
        "software can contain bugs",
        "traditional interpretation is not scientific fact",
      ],
      subsections: [
        {
          heading: "No universal guarantee",
          paragraphs: [
            "Inner Lens does not guarantee that an output is correct for every school, purpose, or situation.",
          ],
        },
      ],
    },
    {
      id: "agency",
      heading: "7. User agency",
      paragraphs: [
        "Outputs should be treated as material for reflection. You remain responsible for your real-world decisions and actions.",
        "Do not rely exclusively on Inner Lens for matters that can materially affect health, finances, rights, safety, or other people.",
      ],
    },
    {
      id: "availability",
      heading: "8. Availability",
      paragraphs: ["The service may:"],
      bullets: [
        "change",
        "be upgraded",
        "be temporarily unavailable",
        "apply rate limits",
        "discontinue a capability",
        "correct a calculation rule or bug",
      ],
      subsections: [
        {
          heading: "No availability guarantee",
          paragraphs: [
            "We do not guarantee uninterrupted or error-free availability.",
          ],
        },
      ],
    },
    {
      id: "intellectual-property",
      heading: "9. Intellectual property",
      paragraphs: [
        "Inner Lens software, brand, visual identity, and original service content belong to their respective owners or are used under applicable licenses.",
        "You retain any rights you have in the content you provide.",
        "You permit Inner Lens to process that input only as needed to provide the current request, protect the service, and comply with applicable legal obligations.",
      ],
    },
    {
      id: "third-party",
      heading: "10. Third-party services",
      paragraphs: [
        "Some functionality depends on a host or infrastructure provider. We do not control the availability, policies, or account behavior of those third-party services.",
      ],
    },
    {
      id: "disclaimer",
      heading: "11. Disclaimer",
      paragraphs: [
        "To the extent permitted by law, the service is provided as is and as available. We do not warrant that:",
      ],
      bullets: [
        "traditional interpretation is true",
        "a prediction will occur",
        "an output is suitable for a professional purpose",
        "the service will always be error-free or uninterrupted",
      ],
      subsections: [
        {
          heading: "Mandatory rights",
          paragraphs: [
            "Mandatory rights provided by applicable law are not excluded by these terms.",
          ],
        },
      ],
    },
    {
      id: "liability",
      heading: "12. Limitation of liability",
      paragraphs: [
        "To the extent permitted by law, Inner Lens is not responsible for indirect, incidental, or consequential loss arising from reliance on traditional interpretation or use of the service outside its published scope.",
        "This section does not exclude liability that cannot legally be excluded.",
      ],
    },
    {
      id: "changes",
      heading: "13. Changes to these terms",
      paragraphs: [
        "We may update these Terms when capabilities, law, or service architecture changes. The latest update date will appear at the top of this page.",
      ],
    },
    {
      id: "contact",
      heading: "14. Contact",
      paragraphs: ["Questions about these Terms:"],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
    {
      id: "publishing-note",
      heading: "Legal publishing note",
      paragraphs: [
        "The legal operator name and governing law were not provided in the brief, so this draft intentionally does not invent them. Add them if required by the submission process or applicable jurisdiction.",
      ],
    },
  ],
} satisfies ArticleContent;
