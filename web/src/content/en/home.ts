import type { LandingContent } from "@/content/types";

export const EN_HOME_CONTENT = {
  kind: "landing",
  meta: {
    title: "Inner Lens — Bazi, Ziwei, and Liuyao for reflection",
    description:
      "Explore Bazi, Ziwei, and Liuyao through structured chart data, transparent interpretation, and clearly stated boundaries.",
  },
  eyebrow: "SELF-DISCOVERY, NOT CERTAINTY",
  heading: "Look within, with clearer data.",
  intro: [
    "Inner Lens brings Bazi, Ziwei, and Liuyao into conversations with ChatGPT around one simple principle: calculate first, interpret second.",
    "Inputs are confirmed before a chart is calculated or a cast is created. Inner Lens produces structured data from the chosen method; ChatGPT can then explain it conditionally while keeping calculated chart facts separate from traditional interpretation.",
  ],
  primaryCta: { label: "Open Inner Lens in ChatGPT", href: "https://chatgpt.com/" },
  secondaryCta: { label: "Read Methodology & Safety", href: "/en/methodology" },
  methodsHeading: "Three lenses, three ways to ask",
  methods: [
    {
      pageKey: "bazi",
      title: "Bazi",
      body: "Explore the Four Pillars structure derived from confirmed birth date, time, and timezone details. Inner Lens can provide a Bazi profile, decade and year context, and comparison context between two profiles for reflective discussion.",
      boundary:
        "It does not generate a compatibility score or determine the fate of a relationship.",
      linkLabel: "Explore Bazi",
    },
    {
      pageKey: "ziwei",
      title: "Ziwei",
      body: "Create a Ziwei chart with a complete twelve-palace structure, structured chart data, and a visual presentation. Chart elements are calculated from confirmed birth details before ChatGPT interprets them.",
      linkLabel: "Explore Ziwei",
    },
    {
      pageKey: "liuyao",
      title: "Liuyao",
      body: "Create a new cast using three virtual coins per line, or provide an existing six-line cast. Inner Lens returns the primary hexagram, changing lines, and changed hexagram within the currently supported calculation scope.",
      linkLabel: "Explore Liuyao",
    },
  ],
  workflowHeading: "Data first. Interpretation second.",
  workflow: [
    {
      number: "01",
      title: "Confirm",
      body: "ChatGPT clarifies ambiguous dates, local date and time, timezone, subject, and any time conventions that could materially affect the result.",
    },
    {
      number: "02",
      title: "Calculate",
      body: "Inner Lens performs the calculation through its MCP server and returns structured data. For Bazi and Ziwei, the same confirmed inputs and conventions produce the same calculated result.",
    },
    {
      number: "03",
      title: "Present",
      body: "Results can be rendered as a visual chart with a text alternative so the core information does not depend on one presentation surface.",
    },
    {
      number: "04",
      title: "Reflect",
      body: "ChatGPT explains the result conditionally. Calculated chart facts and traditional interpretation remain distinct rather than being blended into a claim of certainty.",
    },
  ],
  boundariesHeading: "Inner Lens is intentionally bounded",
  boundaries: [
    {
      title: "Not predictive science",
      body: "Bazi, Ziwei, and Liuyao are traditional interpretive systems. Inner Lens does not claim that they are scientifically validated methods for predicting personality, future events, or life outcomes.",
    },
    {
      title: "Not a decision-maker",
      body: "Do not use Inner Lens as the sole basis for medical, legal, financial, safety, or other consequential decisions.",
    },
    {
      title: "No stored user profiles",
      body: "Inner Lens does not create user accounts and has no application database for saved profiles, charts, or conversation history. Each request is handled independently by the service.",
    },
  ],
  privacyStatement:
    "Inner Lens does not operate a model that learns from submitted content, does not train a model on your inputs, and does not use those inputs for advertising.",
  timeHeading: "When time precision matters",
  timeIntro:
    "A small change in timezone, longitude, solar-time correction, or day-boundary convention can change part of a chart.",
  timeBases: [
    { code: "civil", body: "Confirmed civil time under an IANA timezone." },
    {
      code: "local-mean-solar",
      body: "Civil time adjusted for longitude relative to the standard meridian.",
    },
    {
      code: "apparent-solar",
      body: "Local mean solar time plus the Equation of Time.",
    },
  ],
  timeBoundary:
    "When a convention can change the date or time branch, Inner Lens discloses the difference before interpretation.",
  finalHeading: "Start with a specific question",
  examples: [
    "Create my Ziwei chart and explain the chart facts before interpreting them.",
    "Create my Bazi profile and show the context for 2026.",
    "Compare two Bazi profiles for reflection without rating the relationship.",
    "Create a Liuyao cast for this question and explain the limits of the result.",
  ],
  sharingNote:
    "Share only information you are comfortable providing. If birth details or casting time are unclear, confirm them before calculation.",
} satisfies LandingContent;
