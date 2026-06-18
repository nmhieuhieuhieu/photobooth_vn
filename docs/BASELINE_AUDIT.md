# Baseline Audit

Date: 2026-06-16

## Scope

This document records the actual baseline state of the fork before business-logic changes.

Repository audited:

- `origin`: `https://github.com/nmhieuhieuhieu/photobooth_vn`
- `upstream`: `https://github.com/tedy69/photobooth.git`
- Working branch used for audit: `develop`

## Environment

- OS: Windows
- Node.js: `v20.12.2`
- npm: `10.5.0`
- Working directory: `D:\photobooth-main`

## Setup Performed

1. Cloned the fork into the workspace.
2. Preserved the local analysis file `PHAN_TICH_CAI_TIEN_TEDY69_PHOTOBOOTH.md`.
3. Created the `develop` branch.
4. Installed dependencies with `npm install`.

## Git State

- Branch before audit: `main`
- Branch created for work: `develop`
- Working tree note: `PHAN_TICH_CAI_TIEN_TEDY69_PHOTOBOOTH.md` is currently untracked relative to the fork.

## Baseline Command Results

### `npm install`

Status: pass

Notable output:

- `561` packages installed.
- `6` vulnerabilities reported by `npm audit` (`1 moderate`, `4 high`, `1 critical`).
- `EBADENGINE` warning for `eslint-visitor-keys@5.0.1`, which requests Node `^20.19.0 || ^22.13.0 || >=24`.
- npm warns that `next@14.2.16` has a known security issue and recommends upgrading to a patched version.

### `npm run lint`

Status: pass with warnings

Observed warnings:

- Repeated `@next/next/no-img-element` warnings in:
  - `components/draggable-sticker.tsx`
  - `components/photo-booth-preview.tsx`
  - `components/photo-gallery.tsx`
  - `components/photo-strip.tsx`
  - `components/sticker-selector.tsx`

Result summary:

- Lint does not fail the build today.
- The project currently has lint warnings, but no blocking lint errors in this environment.

### `npm run type-check`

Status: pass

Result summary:

- `tsc --noEmit` completed successfully in this environment.

### `npm run build`

Status inside sandbox: fail due to environment permissions

- Error observed: `Error: spawn EPERM`
- Cause: Next.js worker process spawning was blocked by the sandbox, not by app code.

Status outside sandbox: pass

Important build output:

- Build compiled successfully.
- Next.js reported:
  - `Skipping validation of types`
  - `Skipping linting`

Interpretation:

- Production build currently succeeds because `next.config.mjs` disables build-time lint and TypeScript enforcement with:
  - `eslint.ignoreDuringBuilds = true`
  - `typescript.ignoreBuildErrors = true`

This means a successful build is not evidence that lint/type gates are actually enforced.

### `npm run dev`

Status: pass outside sandbox

Observed output:

- Next.js dev server started on `http://localhost:3000`
- Server log reported `Ready in 2.5s`
- HTTP probe to `http://localhost:3000` returned `200`

Supporting file:

- Dev log captured in `D:\photobooth-main\dev.log`

## Manual Smoke Test Status

Confirmed:

- App can be started locally.
- Local HTTP response from the dev server is healthy (`200`).

Not yet confirmed in this audit:

- Manual Chrome/Edge UI walkthrough
- Camera permission prompt behavior in a real browser
- Actual webcam capture flow
- Screenshot capture of the running app

Reason:

- This CLI session verified server startup and HTTP availability, but did not complete an interactive browser session.

## Browser Coverage

Actually exercised in this audit:

- Local HTTP probe against `http://localhost:3000`

Not yet manually exercised:

- Chrome
- Edge

## Baseline Risks Captured

1. Build success is currently misleading because lint and TypeScript checks are skipped during `next build`.
2. Dependency state is not fully reproducible yet because the repository did not initially include a lockfile.
3. There are known dependency warnings and security advisories at install time.
4. Manual camera behavior still needs browser-based verification before any "production-ready" claim.

## Deliverable Status For Task 01

Completed:

- Fork cloned locally
- `develop` branch created
- Dependencies installed
- `lint`, `type-check`, `build`, and `dev` executed
- Existing issues and caveats documented
- Baseline audit file created

Pending or partial:

- Screenshot of the app
- Manual browser smoke test in Chrome or Edge
- Camera permission flow evidence
