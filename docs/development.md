# Development

**CI profile** Interactive

Use Node from `.nvmrc` and pnpm from `package.json` (pnpm@11.5.2). Install dependencies with `pnpm install --frozen-lockfile`. Use `pnpm dev` for local work and `pnpm build` for the production bundle. The build already includes the TypeScript check.

## Checks

- Run `node --test tests/*.test.mjs` with the pinned Node version for case, storage, lifecycle and numerical contract checks.
- The runtime and build checks run through CI.

CI validates the compiled HTML, repository-relative entry assets, Advent badge and social preview. Browser checks use Playwright 1.58.2 and the hosted Ubuntu Chrome build (the runner version is logged) at the GitHub Pages repository subpath. Browser checks cover 1440 × 900 and 390 × 844.


To run the browser journey locally, install `playwright@1.58.2` with npm in a temporary directory, run its `playwright install chromium`, and set `NODE_PATH` to that directory’s `node_modules`. Build the site, copy `dist` into a directory named `advent-of-slop-15-public-detective` under the HTTP server root, and run `node scripts/ci-browser.cjs http://127.0.0.1:4173/advent-of-slop-15-public-detective/`. Set `VITE_SITE_URL` to the canonical Pages URL when building for release.

## Review and release

Open a pull request targeting main. Initial topic-branch pushes run the build and model checks. Full browser checks run on pull requests, manual CI, deployment builds and reruns of topic-branch CI. CI evidence is attached to the workflow run. Use the manual CI audit input when reviewing pnpm advisories.

The owner merges after review. Publish runs the shared validation, uploads the tested artifact and deploys from main. The dependent verification job checks the expected release SHA and critical asset hashes after a bounded propagation period. If live verification fails after deployment succeeded, inspect the Pages URL and release marker in the verification log before retrying Publish. Checkout and validation use read-only permissions. The production URL is [The Public Files](https://olgaiv39.github.io/advent-of-slop-15-public-detective/).

## Progress recovery

Progress still uses the original V1 key and case positions. Writes compare
the current bytes with the last trusted observation. A concurrent change
or deletion leaves the active page's progress in memory. Review the
current stored record before loading it or explicitly replacing it.
Malformed and unsupported records remain protected until a reviewed
replacement. Recovery summaries report stored progress for the current
browser and carry no authentication semantics.

Cross-tab storage events invalidate observed write authorization and
pending recovery consent. The read and write are separate localStorage
operations, so the guard cannot prevent an unobserved write in the
interval between them. The app does not automatically merge records.
V1 has no operation history that can distinguish a new monotonic edit
from a reset or recreation.

The tools bundle gets a relative, build-generated entry URL. Failed lazy
loads clear the shared promise. Retries use a fresh query string because
browsers can retain failed module fetches for the old URL. Investigation data,
dependencies and deployment settings continue to use their existing paths.
