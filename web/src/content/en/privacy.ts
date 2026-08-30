import type { ArticleContent } from "@/content/types";

export const EN_PRIVACY_CONTENT = {
  kind: "legal",
  meta: {
    title: "Privacy Policy",
    description:
      "How Inner Lens handles data when providing its website and MCP tools.",
  },
  heading: "Privacy Policy",
  updated: "Updated August 30, 2026",
  intro: [
    "This policy describes how Inner Lens handles data when you visit the website or use Inner Lens tools through a compatible host such as ChatGPT.",
  ],
  sections: [
    {
      id: "scope",
      heading: "1. Scope",
      paragraphs: ["This policy applies to:"],
      bullets: [
        "the inner.lens.io.vn website",
        "the Inner Lens MCP service",
        "data sent to Inner Lens tools for calculation or presentation",
      ],
      subsections: [
        {
          heading: "Host handling",
          paragraphs: [
            "ChatGPT or another host handles your conversation under that host's own policies, settings, and terms.",
          ],
        },
      ],
    },
    {
      id: "data-processed",
      heading: "2. Data Inner Lens may process",
      paragraphs: ["Depending on the workflow, Inner Lens may receive:"],
      bullets: [
        "the question text or reflection prompt required by a tool",
        "birth date and time",
        "casting date and time",
        "gender when required by the calculation method",
        "IANA timezone",
        "a birthplace label or casting-location label",
        "longitude when the user selects a solar-time basis that requires it",
        "six line values from an existing Liuyao cast",
        "a structured chart object created earlier in the same conversation for follow-up calculation or rendering",
        "version and technical request metadata needed to operate the service",
      ],
    },
    {
      id: "not-required",
      heading: "3. Data we do not require for the service",
      paragraphs: [
        "Inner Lens does not require the following for its current calculations:",
      ],
      bullets: [
        "payment-card details",
        "bank credentials",
        "passwords",
        "MFA codes",
        "government-issued identification numbers",
        "passport numbers",
        "tax identification numbers",
        "medical records",
        "health diagnoses",
        "biometric templates",
        "biometric template data",
      ],
      subsections: [
        {
          heading: "Do not send unnecessary data",
          paragraphs: [
            "If a conversation contains these data, do not send them to Inner Lens unless a future capability genuinely requires them and has a specific policy. Current capabilities do not require them.",
          ],
        },
      ],
    },
    {
      id: "purposes",
      heading: "4. Purposes of processing",
      paragraphs: ["Inner Lens uses inputs to:"],
      bullets: [
        "validate a request",
        "normalize time when required",
        "calculate Bazi, Ziwei, or Liuyao data within the current capability",
        "generate chart or text presentation",
        "create follow-up structured context from an existing result",
        "protect, diagnose, and maintain service reliability",
      ],
      subsections: [
        {
          heading: "Inner Lens does not use your inputs to",
          bullets: [
            "sell data",
            "run targeted advertising",
            "build an advertising profile",
            "train an Inner Lens machine-learning model",
            "determine eligibility for credit, employment, insurance, housing, education, or public benefits",
          ],
        },
      ],
    },
    {
      id: "storage",
      heading: "5. Storage and stateless architecture",
      paragraphs: [
        "The Inner Lens application has no user-account database and does not store:",
      ],
      bullets: [
        "user profiles",
        "birth profiles",
        "saved charts",
        "casting history",
        "conversation history",
        "analytics profiles",
      ],
      subsections: [
        {
          heading: "Technical logs",
          paragraphs: [
            "A tool request is processed to return the result for the current request. Operating infrastructure may create limited technical logs or security metadata.",
            "Inner Lens is designed not to intentionally log full tool payloads in application logs. Technical logs, if any, are retained according to operational configuration, security and reliability needs, and applicable legal obligations.",
          ],
        },
      ],
    },
    {
      id: "infrastructure",
      heading: "6. Infrastructure and third parties",
      paragraphs: [
        "Inner Lens uses Cloudflare as part of the infrastructure that provides the service. Request data may pass through infrastructure-provider systems for routing, security, and execution.",
        "If you use Inner Lens in ChatGPT, OpenAI processes the conversation and host-level data under OpenAI's policies and account settings. Inner Lens does not control account-level ChatGPT Memory or data controls.",
      ],
    },
    {
      id: "geocoding",
      heading: "7. No silent geocoding",
      paragraphs: [
        "Inner Lens does not need to convert a birthplace into a precise location for every request.",
        "If a calculation needs longitude for a solar-time basis, the user or host should provide or confirm the relevant longitude rather than Inner Lens silently inferring a precise location from a place name.",
      ],
    },
    {
      id: "other-people",
      heading: "8. Other people's data",
      paragraphs: [
        "Provide another person's personal data only when you have the appropriate right or consent to do so.",
        "Do not use Inner Lens to collect, infer, or evaluate another person's sensitive traits for consequential decisions.",
      ],
    },
    {
      id: "security",
      heading: "9. Security",
      paragraphs: [
        "The production service uses HTTPS.",
        "We apply reasonable technical and operational measures to reduce unauthorized access, abuse, and leakage. No Internet system can be guaranteed to be completely secure.",
      ],
    },
    {
      id: "rights",
      heading: "10. Data rights and requests",
      paragraphs: [
        "Because Inner Lens does not maintain an account or saved-user-profile store, we will normally have no stored profile to export or delete.",
        "You may contact us to ask what categories of data Inner Lens processes, report a privacy concern, request review of a technical log related to a specific incident, or submit a data-rights request under applicable law.",
        "To manage conversation history, Memory, or data stored by ChatGPT, use the controls provided by OpenAI.",
      ],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
    {
      id: "children",
      heading: "11. Children",
      paragraphs: [
        "Inner Lens is not directed to children under 13.",
        "Users must also satisfy the age requirements of the host platform and applicable law in their location.",
      ],
    },
    {
      id: "changes",
      heading: "12. Changes to this policy",
      paragraphs: [
        "We may update this Privacy Policy when capabilities, infrastructure, or legal requirements change. The latest update date will appear at the top of this page.",
      ],
    },
    {
      id: "contact",
      heading: "13. Contact",
      paragraphs: ["Privacy questions and security reports:"],
      links: [
        { label: "support@inner.lens.io.vn", href: "mailto:support@inner.lens.io.vn" },
      ],
    },
  ],
} satisfies ArticleContent;
