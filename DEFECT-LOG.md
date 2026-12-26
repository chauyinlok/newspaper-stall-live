# Defect and design-change log

Initial build: Mint development, GitHub Pages interfaces, Supabase teacher login/data,
students paste text from their own AI tools; no AI API.

1. Gmail blocked the starter ZIP because it contained `.js` files.
   Fix: transfer code packages through Google Drive; never rename files to evade channel rules.
2. First commit failed because Git identity was not configured on Mint.
   Fix: repo-local name and GitHub noreply email.
3. Student group claim failed: Supabase could not find `digest()`.
   Fix: PostgreSQL built-in `sha256(convert_to(...))`.
4. Teacher stage selection reverted under polling.
   First fix preserved the unsubmitted selection; later superseded by manual refresh.
5. Pending submissions were buried at the bottom of the teacher page.
   Fix: moderation queue directly under teacher controls with pending count.
6. Projector/student views lacked workshop teaching content and standard AI prompts.
   Fix: stage briefs, reveal content, copyable prompts, large projector newspaper wall,
   student view showing only its own newspaper at the top.
7. Approved-work visibility and labels needed correction.
   Fix: student sees only its own approved work; projector sees all approved work for
   the current stage; cards use Chinese question labels.
8. AI-draft checking and fixed choices needed tap buttons.
   Fix: six 可信／不可信 buttons; media identity, editor verdict and voting as buttons.
9. Phone served cached old JavaScript after deployment.
   Fix: versioned `app.js` and `styles.css` references on every update.
10. Expired 12-hour session left student/projector views at a dead end.
    Fix: clear stale local claim/code and return to join screen.
11. Polling re-render destroyed student typing focus and teacher selections.
    Fix: remove timed polling from every surface; manual teacher collection,
    student stage/approval check and projector update.

## Completion test still required

- Create a fresh 5-group and a fresh 10-group session.
- Join as student, submit every stage, moderate as teacher, display on projector.
- Verify typing focus for at least 30 seconds in observation and AI stages.
- Verify AI-check, media identity, editor verdict and voting buttons.
- Verify own-group-only approved work on student view and all approved work on projector.
- Export JSON/CSV, anonymise, then delete the test session.

## Content revision, 2026-12-25

- News-value flash: six scenarios, each a five-option choice among
  影響力、時效性、接近性、衝突性、人情趣味； answer key visible only to teacher/projector.
- AI draft: reference video added; standard prompt changed to the Mong Kok stall and 超哥.
- All other 陳伯 references changed to 超哥.
- Closed stage: student device shows all groups' approved work grouped by stage,
  expandable by newspaper for reading.

## GPT-6.3 review patch R02, 2026-12-25

- Wired reference-video link and teacher/projector-only news-value answer reveal.
- Added visible app/content version, join code and numbered stage on all surfaces.
- Added student session-switch prompt when a new join code differs from stored claim.
- Adopted collective newspaper voting; candidates are approved headlines only, shown with headline text, results hidden until voting is locked/closed.
- Added read-only own-newspaper folder for cross-stage references.
- Separated stage brief from submission form so lobby/vote/closed and locked stages still show instructions.
- Synchronised closed stage with closed status.
- Added teacher progress matrix and current-stage submission count.
- Export now fetches a fresh snapshot and records session type, versions, snapshot/export times, group submission/voting units.
- AI critique now composes a complete prompt from the group's headline/rewrite and uses structured evidence-based evaluation fields.
- News flash adds hardest-scenario and reasoning fields; AI check distinguishes supported/unverified/contradicted.
- Required-field validation before submission; BUILD-GUIDE updated from polling to manual refresh.

## R03 corrections, 2026-12-25

- Moved the reference video from AI draft to documentary observation and embedded it above the three observation questions, with a YouTube fallback link.
- Projector now shows collective vote counts during the voting stage after manual refresh; student results remain hidden until voting is locked/closed.
- Approved roleplay editor decisions appear as a tilted red stamp on newspaper group cards.
- Approved reflection text appears under each newspaper name as Final Verdict.
