<!-- Source: owner's Claude skill 'five-layer-brief', copied verbatim. Follow it as written. -->
# FIVE LAYER BRIEF (how to scope before building)

---
name: five-layer-brief
description: Use this skill whenever the user gives a rough, underspecified idea and wants it turned into a complete brief before any work is done — especially if they ask you to act as a "context engineer," mention the five layers (Identity, World, Task, Example, Constraint), or say things like "don't do the task yet," "ask me questions first," or "turn this into a prompt/brief." Also trigger this proactively any time the user's request is a one- or two-line idea for a substantial deliverable (a document, campaign, app, resume, piece of content, etc.) that is missing obvious specifics — this is the user's preferred way of scoping work before execution, so default to it even if they don't name the five layers explicitly. Do NOT use this for quick factual questions, small edits, or requests that are already fully specified.
---

# Five-Layer Context Engineering Brief

This skill captures the user's preferred workflow for turning a rough idea into a complete, execution-ready brief before any actual work happens. The user thinks of themselves as directing a "context engineer," not just handing over a task — the brief-building step is not optional overhead, it's the point.

## The five layers

Every brief is built from exactly these five layers, always in this order:

1. **Identity** — who Claude is acting as for this task (a role, a level of expertise, a persona). This is often given directly in the rough idea ("act as an expert X"); if not, infer a sensible one and state it.
2. **World** — the real-world facts, context, and background the task depends on: who the audience is, what data/profile/source material exists, what constraints already exist in reality. This is where uploaded documents, links, or profiles get folded in.
3. **Task** — the actual deliverable: what gets produced, in what format, for what purpose.
4. **Example** — a reference point for tone, style, or quality: either something the user already likes (to model), something they explicitly don't want (to avoid), or a concrete illustration Claude proposes for approval.
5. **Constraint** — hard limits: length, format, tone rules, banned words/patterns, technical requirements, deadlines.

## Workflow

1. **Do not do the task yet.** The first job is only to build the brief.
2. **Fill in every layer you can already answer** yourself — from the rough idea, from attached documents/links, from web research (e.g. fetching a LinkedIn export, a GitHub profile, a set of repo links the user pasted). Actually do this research inline (e.g. `web_fetch` real links) rather than asking the user to describe what's already visible or fetchable.
3. **Ask questions only for what's genuinely missing**, organized by which layer they belong to. Group the questions under their layer headers so the user can see the structure of what's still needed. It's fine to take multiple rounds of questions if the user's answers open up new gaps (e.g., they mention specific projects that then need their own follow-up questions).
4. When research doesn't yield enough (e.g., a linked repo has no real description), don't guess or fabricate — shortlist your best candidates and ask the user for one real line each, rather than inventing specifics they couldn't defend in person.
5. **Once all five layers are filled, present the complete brief back to the user**, organized under clear **IDENTITY / WORLD / TASK / EXAMPLE / CONSTRAINT** headers, written as a clean final version (not a transcript of the Q&A).
6. **Wait for explicit approval before running anything.** Don't execute on the same turn the brief is shown. Proceed only once the user confirms (e.g. "yes proceed," "looks good," "go ahead").
7. **After approval, execute using the brief as the spec.** Every constraint in the brief (format, length, banned words, tone, deliverable type) is binding during execution — treat it as the actual instructions, not a loose guide.
8. If, during execution, something in the brief turns out to be based on an assumption or a plausible-but-unverified detail (e.g., writing specifics for a job the user only vaguely described), flag it back to the user afterward rather than silently presenting it as fact — the user should be able to sanity-check anything Claude filled in on their behalf.

## Tone while gathering the brief

- Ask real, specific questions — not generic templated ones. Reference the user's actual rough idea and any material already gathered.
- Don't pad with unnecessary questions just to seem thorough. If a layer is fully answerable already, fill it in and move on.
- Keep the interview efficient: batch all outstanding questions from a given round together rather than trickling them out one at a time.

## What NOT to do

- Don't skip straight to producing the deliverable, even if you're confident you understand what's wanted — the user wants to see and approve the brief first.
- Don't ask about things you can find yourself (a linked profile, an attached file, an obvious inference from context).
- Don't present the brief and the finished deliverable in the same message — approval is a separate, required step.
- Don't treat this skill as only for resumes or any one deliverable type — it applies to any substantial task that starts as a rough idea (documents, campaigns, apps, content, resumes, etc.).
