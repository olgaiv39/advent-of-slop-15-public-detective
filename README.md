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

The [research register](https://olgaiv39.github.io/advent-of-slop-15-public-detective/#/sources) and [local source data](src/sources.ts) contain institutional links, access information, evidence uses and image credits. The source basis includes the Silesian Museum, Poland’s Ministry of Culture, the National Digital Archives, the Polish Press Agency, the Warsaw map service, the original *Science* paper, the Royal Observatory of Belgium reproducibility package, SKD, Historic England, TfL and the British Museum.

The local reference images are:

- [Comparative Königshütte lithograph](https://commons.wikimedia.org/wiki/File:K%C3%B6nigsh%C3%BCtte_Lithographie.jpg) by Ernst Wilhelm Knippel. Public domain. The copy pictured has no established relationship to the impression returned in 2023.
- [Modern palace photograph](https://commons.wikimedia.org/wiki/File:Pa%C5%82ac_Lubomirskich_w_Warszawie.jpg) by Raf24, resized, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Vermeer before conservation](https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_Girl_Reading_a_Letter_at_an_Open_Window_-_WGA24614.jpg) via Web Gallery of Art and [after conservation](https://commons.wikimedia.org/wiki/File:Vermeer_-_Girl_reading_a_letter_at_a_window,_Dresden,_2021_Cupid_restoration.jpg), Wolfgang Kreische / SKD, resized. Commons marks these faithful reproductions of public-domain art as PD-Art. See the Commons records for jurisdiction-specific notes.
- [Aldwych in 1940](https://commons.wikimedia.org/wiki/File:The_London_Underground_As_Air_Raid_Shelter,_London,_England,_1940_D1675.jpg), Ministry of Information Photo Division / Imperial War Museums D 1675. Expired Crown copyright.
- The four contact-sheet covers depict editorial subjects. OpenAI image generation made the illustrations, and the archive labels them separately from the evidence.

## Research methodology

The cases compare independent records where available. Related institutional announcements count as related accounts. Publication dates, dates attributed to artifacts and the dates of the events are kept distinct. The apparent disagreement over the Knippel date remains visible, and the returned impression remains unsuffixed. The palace timeline follows the dated PAP interval and reports the archive album’s shorter description. The Greenland tools distinguish original instrument samples from the mathematical reconstruction. The [EarthScope MiniSEED hour](https://service.iris.edu/fdsnws/dataselect/1/query?net=II&sta=BFO&loc=10&cha=LHZ&starttime=2023-09-16T13:00:00&endtime=2023-09-16T14:00:00) was detrended, tapered, filtered at 10–12 mHz, and trimmed to 13:20–13:30 UTC. The displayed series is peak-normalized and sampled every two seconds. Its amplitude is relative to that excerpt. The model uses a separate sinusoid and illustrative decay function. Geographic and paint-layer graphics are labelled schematics. Sources that cannot confidently be republished are linked to their custodians.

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
