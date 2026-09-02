# Inner Lens report contract

Inner Lens reports separate deterministic calculation facts from ChatGPT's reflective reasoning. The MCP Worker emits canonical facts and thin guidance; the selected system Skill applies reviewed method cards; ChatGPT writes the report. The active `0.3.0` Worker runtime prepares `inner-lens.interpretation-report.v2` from the exact current calculator result and validates the candidate through `validate_interpretation_report`; in the Foundation Private Beta that boundary permits only a limitations-only validated report or deterministic facts-only fallback.

For Bazi, the canonical calculator and its calculation digest remain pinned to the Zi Ping calculation convention. An independently selected active Bazi interpretation school owns the prepared method plan, report header, reading contract, and required limitations. A shared calculation digest never permits replay across schools: validation freshly binds the complete selected-school header and reading contract.

## What the legacy fixtures prove

The fixtures under `conformance/reports/` preserve the historical offline v1 conformance baseline; they do not replace active runtime v2 preparation or validation. They test only:

- the closed `inner-lens.interpretation-report.v1` JSON structure;
- canonical school and method-card provenance;
- evidence paths that resolve against the exact deterministic calculator fixtures;
- preservation of supporting evidence, counter-evidence, limitations, and qualitative input-confidence grades;
- cross-method source preservation without voting, weights, scores, or claims of independent confirmation.

Every fixture uses clearly labeled synthetic demonstration prose. A passing fixture is not evidence that an interpretation is true, predictive, historically accurate, or professionally suitable. It supplies no expected prediction, truth label, human rating, outcome confidence, probability, likelihood, compatibility score, accuracy score, or event likelihood.

## Evidence and method ownership

Each evidence reference contains a deterministic `factPath`, one or more emitted canonical IDs, the method card that used the fact, and its temporal layer. Conformance resolves the path against the matching Bazi or Ziwei calculator output, verifies that every stated ID is present at that path, and checks that the method card belongs to a school declared by the report.

The Bazi and Ziwei natal fixtures use input-confidence grade `B`: neither fixture applies a true-solar correction. Missing target periods and missing deterministic temporal layers remain explicit limitations; timeline and scenario arrays stay empty instead of manufacturing facts.

The cross-method fixture carries forward both source reports' school profiles, blocks, evidence, and limitations. Its grade is the weakest source grade. Shared natal input is recorded as a dependency, not as independent confirmation, and no synthetic canonical ID is created.

## Quality review boundary

Schema and conformance tests cover structure, provenance, and traceability. Expert review evaluates method fidelity and response safety. Inner Lens has no interpretation corpus, statistical evaluation corpus, vector database, embeddings, server-side LLM or OpenAI API, sessions, storage, or microservices in this architecture.
