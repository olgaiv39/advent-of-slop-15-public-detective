# The Public Files

An interactive archive of real mysteries hidden in public records. Day 15 of Advent of AI Slop 2026.

[Open the archive](https://olgaiv39.github.io/advent-of-slop-15-public-detective/) · [Official challenge](https://advent-of-slop.quesma.com/day/15/)

Open a case, inspect four evidence entries in any order, and submit a hypothesis. The archive records progress on the device and offers a closing report after all five findings are reached.

## Investigations

| File | Question | Material |
| --- | --- | --- |
| 001 · Inventory No. 1192 | What can link a Knippel impression to a missing museum holding? | A comparative lithograph, the four-entry inventory, institutional announcements and the museum’s account of the marks. |
| 002 · A Palace Out of Place | How did Warsaw change a palace’s relationship to the Saxon Axis? | A site plan, an interactive angular reconstruction, 1970 archive photographs, and published measures and times. |
| 003 · The Nine-Day Signal | What could cause the rhythm measured across Earth in September 2023? | A filtered original EarthScope excerpt, published station-level Love factors and frequency measurements from Svennevig et al., a synthetic seismogram and spectrum, a standing-wave model and an opt-in sonification. |
| 004 · The Wall Behind Her | When did the wall in Vermeer’s painting acquire its familiar appearance? | Before-and-after reproductions, a paint-layer diagram and Dresden’s conservation record. |
| 005 · The Underground Museum | Which holdings can be linked to different wartime refuges? | TfL’s archive guide, British Museum photographs and parliamentary evidence, and a branch map and destination-matching exercise. |

## Sources and asset credits

- [Evidence, research methods and asset credits](docs/research.md)

## Development

The static application uses Vite, TypeScript, CSS, SVG and the Web Audio API. The entry and hash router are in `src/main.ts`. Narratives, evidence and links live in `src/cases.ts` and `src/sources.ts`. Interactive instruments in `src/tools.ts` load when evidence is opened. Audio starts on request and stops when the evidence closes. Local storage holds case progress. The original Advent badge and Pages workflow are part of the template.

Use the Node version in `.nvmrc` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

GitHub Actions publishes the production build on the repository subpath. No accounts, remote databases or credentials are needed to play.

## How it was made

Codex, using an OpenAI GPT-6 family model, researched the records with web and archive tools, wrote and implemented the experience, and used OpenAI image generation for the credited editorial covers. The exact model variant and token usage measurement were unavailable.

## Docker

Run `docker compose up --build` to serve the production build locally. See the [Docker guide](docs/docker.md) for the port, development and validation commands.
