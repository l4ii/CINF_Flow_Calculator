# Ponytail Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove proven duplicate parsing and filesystem code without changing calculation or packaging behavior.

**Architecture:** Keep the existing module boundaries. Replace repeated local numeric parsers in the pseudo-homogeneous flow module with one private helper, use Node's native recursive removal for frontend build cleanup, and remove one unused Chinese sidebar constant while retaining the rendered line constants.

**Tech Stack:** Python 3, Node.js filesystem API, TypeScript/React, npm scripts.

---

### Task 1: Consolidate pseudo-flow numeric parsing

**Files:**
- Modify: `backend/pseudo_homogeneous_flow.py`

- [ ] **Step 1: Add one module-private parser**

Add `_finite_number(parameters, key, default=None)` beside the existing module helpers. It must reject booleans, non-numeric values, and non-finite numbers exactly as the duplicated local `_num` implementations do; invalid values return `default`.

- [ ] **Step 2: Replace local parser copies**

Remove the six nested `_num` definitions and call `_finite_number(parameters, ...)` at their existing call sites. Preserve every existing alias fallback and default value.

- [ ] **Step 3: Run the backend syntax check**

Run `python -m py_compile backend/pseudo_homogeneous_flow.py` and expect exit code 0.

### Task 2: Use native frontend build cleanup

**Files:**
- Modify: `scripts/build-frontend.js`

- [ ] **Step 1: Delete the hand-written recursive remover**

Remove `removeDir` and replace both cleanup branches with `fs.rmSync(target, { recursive: true, force: true })` after their existing existence checks.

- [ ] **Step 2: Preserve build behavior**

Keep the existing working directory, Vite command, generated build id, and `index.html` assertion unchanged.

### Task 3: Remove the unused sidebar constant

**Files:**
- Modify: `frontend/src/constants/appCopy.ts`
- Modify: `frontend/src/components/Sidebar.tsx`

- [ ] **Step 1: Remove the assembled Chinese sidebar tagline**

Delete `APP_TAGLINE_SIDEBAR_ZH` and its import. Keep `APP_TAGLINE_SIDEBAR_ZH_LINE1` and `APP_TAGLINE_SIDEBAR_ZH_LINE2`, because the component renders those two lines directly.

### Task 4: Verify the cleanup

**Files:**
- Test: `frontend` TypeScript project, root Node tests, frontend production build

- [ ] **Step 1: Type-check**

Run `npm exec --prefix frontend -- tsc --noEmit`; expect exit code 0.

- [ ] **Step 2: Run existing tests**

Run `npm test`; expect all existing tests to pass.

- [ ] **Step 3: Build the frontend**

Run `npm run build:frontend`; expect Vite to finish and create `frontend/dist/index.html`.
