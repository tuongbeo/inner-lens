# Inner Lens

Inner Lens helps Claude hold reflective, self-discovery conversations grounded in three traditional Chinese systems: **Bazi** (Four Pillars), **Ziwei Doushu** (Purple Star) and **Liuyao** (six-line divination). A remote MCP server does the calculations deterministically, and four bundled skills tell Claude how to turn the calculated facts into a report that is checked by a validator before it is shown.

Results are for reflection only. They are not a prediction, not a guarantee, and not a replacement for professional advice.

## What it does

- Calculates Bazi and Ziwei Doushu charts from confirmed birth details, and Liuyao charts from a cast or from six line values you provide.
- Confirms birth details and casting details with you before any chart is calculated, so the inputs are exactly what you intended.
- Produces a structured interpretation report whose claims cite the calculated evidence, and renders only what the validator accepts. If a report fails validation, Claude falls back to calculated facts only.
- Exports a portable, script-free SVG chart.

## Install

Add this plugin from the Claude plugin directory, or point Claude Code at a checkout of this repository's `plugins/inner-lens` folder with `claude --plugin-dir`.

## Skills

- `interpret-bazi` – natal and timing reflection from a Bazi profile.
- `interpret-ziwei` – whole-chart reflection from a Ziwei Doushu profile.
- `interpret-liuyao` – a non-predictive reading of one question and one casting.
- `synthesize-metaphysics` – a bounded comparison of two or three already validated reports.

## MCP tools

The plugin connects to one remote MCP server and exposes these tools:

- `confirm_birth_details`, `confirm_casting_details` – confirmation handshakes bound to the exact normalized inputs.
- `generate_personal_profile` – Bazi and Ziwei Doushu profile calculation.
- `calculate_bazi_temporal_profile`, `calculate_ziwei_temporal_profile` – calculated timing facts.
- `get_bazi_life_cycle_context`, `get_bazi_compatibility_context` – Bazi context for reflective conversations.
- `cast_liuyao`, `calculate_liuyao_chart` – Liuyao casting and chart calculation.
- `prepare_interpretation`, `validate_interpretation_report` – interpretation preparation and report validation.
- `get_cross_method_evidence`, `get_cross_method_overlap` – cross-method evidence for validated reports.
- `export_chart_widget`, `export_ziwei_chart` – chart export.
- `get_service_capabilities` – what this release of the service supports.

## What is sent where

The plugin runs no local code, hooks or scripts, and it reads nothing from your machine or environment. Its only network destination is the MCP server at `https://inner.lens.io.vn/mcp`.

When Claude calls a tool, the details you gave in the conversation are sent to that server. Depending on the tool, that can include:

- the chart subject's name as you stated it, birth date and time, timezone, calendar, gender, and an optional birthplace or longitude;
- a second person's birth details when you ask for a Bazi compatibility reading;
- for Liuyao, your reflection question, its classification (for example the other party, the outcome you want, or the alternatives you are weighing), the casting time and place, and the casting or line values;
- the chart data returned by earlier tools, which Claude passes back to follow-up tools, and the interpretation report Claude drafts, which is sent to `validate_interpretation_report` for checking.

Share only what you are comfortable sending, and only what the question needs. The service is stateless: it keeps no account, history or analytics, and it does not store the supplied details. Infrastructure may keep limited technical logs, as described in the privacy policy at `https://inner.lens.io.vn/en/privacy`.

## Limits

- Only the subject named in the current conversation is used; there is no default subject and no memory of earlier chats.
- Western astrology, Tarot and Numerology are out of scope.
- No medical diagnosis, no legal outcomes, no remedies, and no guaranteed outcomes.
- Some method cards and forecast layers are unavailable in this release and are reported as explicit limitations instead of being filled in.

## License

MIT. See the `LICENSE` file.
