# Topic branches Implementation Plan

**Goal:** Allow parallel topics without a text selection, show their hierarchy, and submit follow-up questions with Enter.

**Architecture:** Keep exact text anchors strict. Add explicit topic branches that create blank DSH Sessions with the main topic and user question, without inheriting sibling transcripts. Preserve existing branch records and navigation. The Skill state tool gains a matching topic operation; its snapshots can be imported into the overview as read-only trees, without inventing DSH Session identities.

**Tech Stack:** Existing JavaScript Client, Node state store, React, localStorage.

1. Extend `lib/store.mjs` and the Skill state command with topic branches and full node snapshots. Update Skill routing and tree presentation rules.
2. Add Client topic controls with explicit root/current parent, main topic title, return location, and topic-only context. Keep text selection rejection unchanged.
3. Share an IME-safe Enter handler between new-topic and selected-text question inputs.
4. Add read-only import of a state-tool snapshot into the overview. Keep imported IDs separate from DSH Session IDs.
5. Build Client, check syntax, and run focused regression checks for the changed state/context and input handling. Do not restart an active DSH generation.

Manual acceptance: create two parallel topics without selecting text; create nested topic; return; verify tree grouping; reject malformed imports; verify Enter submission and IME composition; refresh persistence. These remain pending until actually exercised.

Completed: Client build and syntax checks; 17 existing store/probe regressions; isolated state checks for parallel topic parents, context isolation, pause/resume and nested exact anchors; Enter helper checks for normal submission, IME, Shift and disabled inputs. Temporary test data was created and removed under D:/tmp. No new DSH model request was submitted. Desktop uses the existing local package link; restart/reload remains necessary to pick up this Client version. Historical imports are read-only, not a bidirectional storage bridge or automatic semantic routing of normal composer messages.
