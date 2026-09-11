# CLAUDE.md

## What this is

An online multiple-choice exam app for ปวช. computer-technician students at วิทยาลัยเทคนิคนครสวรรค์, built for subjects sat on 2026-09-09: การใช้โปรแกรมคอมพิวเตอร์กราฟิก (Photoshop/Canva, 40 items), เครือข่ายคอมพิวเตอร์ (networking, 40 items), and การใช้เทคโนโลยีดิจิทัลเพื่ออาชีพ (digital literacy/AI basics, 60 items, added 2026-09-11). Separate project from `worksheet`, `fitness-app`, and `lesson-plan-generator` — no shared code.

Plain static site, no build step, no backend framework — but unlike the other projects, results need to reach the teacher from every student's device, so it optionally POSTs each result to a Google Sheet via a Google Apps Script web app (see `apps-script/README.md`). Without that configured, students just download their own result as a CSV instead — the exam itself always works with zero setup.

**Live at (fill in once deployed) — see repo `numchok2537/online-exam` on GitHub Pages.**

## Scope note — this is a deliberately cut-down MVP

The teacher's original ask (in Discord) was a full exam-platform spec: teacher-side exam builder/CMS, question banks by subject/unit/difficulty with Excel import/export, per-item analytics, strict multi-tab/tab-switch anti-cheat, admin user management, AI-assisted question generation. That's a multi-week build needing a real backend + database — explicitly scoped down (with the teacher's agreement) to what a static site can do well for the two exams due *today*:

**Built:** student login (name/class/number) → subject picker → instructions → timed exam (ก/ข/ค/ง choices, prev/next, flag-for-review, per-question status grid, jump-to-question) → auto-submit on timeout → immediate score + pass/fail → result synced to Google Sheet (if configured) or downloadable as CSV. `beforeunload` warns before an accidental refresh/close; the in-progress attempt also persists to `localStorage` so an accidental reload resumes the same session (same answers, same deadline) rather than losing anything. Tab-switch count is logged as a signal in the result payload — not enforced, just visible to the teacher.

**Not built (documented, not silently dropped):** teacher UI to create/edit exams (questions are static JSON files, edited by hand or regenerated), question bank browser/tagging/Excel import, per-item difficulty analytics, robust anti-cheat (blocking multiple tabs, detecting devtools, etc. — genuinely requires server-side session state), admin/role system.

## Structure

- `teacher.html` + `js/teacher.js` + `css/teacher.css` — live dashboard (polls every 6s) reading from the same Google Apps Script endpoint via its `doGet`: per-subject summary cards (average raw score, average converted score, average %, pass rate) plus a full results table sorted newest-first. Each subject also carries a `maxPoints` in `data/subjects.json` (both currently 20, i.e. the 40-item exams convert to a 20-point score — `convertedScore = score/total*maxPoints`, computed client-side at submit and shown on the student's own result screen too, not just the dashboard). Needs the same `CONFIG.SHEET_WEBHOOK_URL` as the student app — shows a setup-needed message if blank.
- `index.html` — all five screens (`login`, `subject`, `instructions`, `exam`, `results`) as `<section class="screen">`, toggled via `.active`. A `<dialog>` handles the submit confirmation.
- `data/subjects.json` — subject list: id, name, topic, path to its question file, time limit, pass percentage. Add a subject by adding an entry here plus a matching `data/<id>.json`.
- `data/graphic.json`, `data/network.json`, `data/digital.json` — question arrays: `{id, question, choices: [4 strings], answer: 0-3 index}`. Parsed from the teacher's Word exam files (which used two different layouts — see below) with one-off Python scripts, not committed to the repo.
- `js/config.js` — `CONFIG.SHEET_WEBHOOK_URL`, blank by default. Only file the teacher needs to touch to wire up the Google Sheet.
- `js/sheets.js` — `sendResultToSheet()` (fire-and-forget POST, `mode: "no-cors"` since Apps Script's CORS response isn't readable anyway), plus the CSV-download fallback.
- `js/app.js` — the whole state machine: session persistence (`localStorage`, resumable across refresh), timer, question rendering, status grid, scoring, submit flow.
- `apps-script/Code.gs` + `apps-script/README.md` — copy-paste Google Apps Script + step-by-step deployment instructions for the teacher's own Google account.

## Known gotcha when parsing exam Word docs

The two source `.docx` files used different paragraph layouts internally — one had each choice on its own line/paragraph, the other ran the question and all four choices together in a single paragraph (only separated by the `ก./ข./ค./ง.` markers themselves, no line breaks). A single parsing approach didn't cover both; the network-subject one needed a regex split on the four choice markers instead of line-based parsing. If more subjects get added later from teacher-authored Word files, check which layout it uses before reusing either parser script.

## Testing performed

No real browser available in the dev environment (same constraint as the other projects). Verified via jsdom-over-HTTP with `window.fetch` polyfilled (jsdom itself has no `fetch` implementation) driving the *actual* UI end-to-end: full 40/40 run on the graphic subject, and a deliberate mixed-answer run on the network subject (16/40 correct, 40%, correctly reported as "ไม่ผ่าน") — confirms scoring, navigation, and the results screen all compute correctly. Not yet verified in a real desktop/mobile browser — recommend the teacher open it before students start the actual exam.
