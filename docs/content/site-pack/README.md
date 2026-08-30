# Inner Lens — Website Content Pack

Bộ nội dung website song ngữ Việt/Anh, tổ chức theo nguyên tắc **mỗi page = một file Markdown**.

## Information architecture

| Order | File | Route đề xuất | Mục tiêu |
|---|---|---|---|
| 1 | `01-home.md` | `/` + `/en` | Product positioning, capability overview, primary CTA |
| 2 | `02-about.md` | `/about` + `/en/about` | Product philosophy, boundaries, architecture at a user-facing level |
| 3 | `03-bazi.md` | `/bazi` + `/en/bazi` | Explain Bazi capability and supported reflective workflows |
| 4 | `04-ziwei.md` | `/ziwei` + `/en/ziwei` | Explain Ziwei capability and 12-palace chart workflow |
| 5 | `05-liuyao.md` | `/liuyao` + `/en/liuyao` | Explain new casts, existing six-line casts, and current limitations |
| 6 | `06-how-it-works.md` | `/how-it-works` + `/en/how-it-works` | Explain ChatGPT → confirmation → MCP → structured result flow |
| 7 | `07-methodology-safety.md` | `/methodology` + `/en/methodology` | Methodology, evidence boundaries, time normalization, safety |
| 8 | `08-privacy.md` | `/privacy` + `/en/privacy` | Privacy Policy |
| 9 | `09-terms.md` | `/terms` + `/en/terms` | Terms of Use |
| 10 | `10-support.md` | `/support` + `/en/support` | Troubleshooting, privacy-safe bug reports, contact |

## Content principles

1. **Structured data before interpretation.**
2. **Reflection, not prediction or certainty.**
3. **Deterministic calculations where supported; traditional interpretation is clearly labeled.**
4. **Stateless service:** no Inner Lens account, saved profile, history, analytics database, or model training.
5. **Current-conversation boundary:** the service is designed to use details and Inner Lens outputs from the active conversation only.
6. **No high-stakes decisions:** never position Inner Lens as medical, legal, financial, safety, employment, credit, insurance, education, housing, or other consequential decision support.
7. **Independent product:** do not imply that OpenAI or ChatGPT created, sponsors, certifies, or endorses Inner Lens.
8. **No deterministic relationship/fate score.**
9. **Liuyao scope must be explicit:** current calculation does not claim Na Jia, Six Relations, Six Spirits, month/day strength, or void-branch analysis unless those capabilities are later implemented and verified.

## Localization convention

Mỗi file chứa:

- YAML front matter chung;
- `# VI` cho nội dung tiếng Việt;
- `# EN` cho nội dung tiếng Anh.

Khi implement website, nên render mỗi locale thành route riêng thay vì hiển thị đồng thời cả hai ngôn ngữ trên cùng một page.

## Navigation đề xuất

Primary navigation:

`Phương pháp / Methods` → Bát Tự · Tử Vi · Lục Hào  
`Cách hoạt động / How it works`  
`Về Inner Lens / About`

Footer:

`Methodology & Safety` · `Privacy` · `Terms` · `Support`

## Publish note

Tên pháp nhân/chủ thể vận hành và governing law chưa được cung cấp trong brief. Hai nội dung này **không được tự giả định**, vì vậy bản Terms không gán một pháp nhân hoặc jurisdiction cụ thể. Nếu cần hiển thị legal operator name trong public submission, bổ sung sau khi xác nhận thông tin pháp lý.
