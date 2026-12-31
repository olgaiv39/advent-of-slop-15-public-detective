# Evidence, research methods and asset credits

[The Public Files](../README.md)

## Sources and asset credits

The [research register](https://olgaiv39.github.io/advent-of-slop-15-public-detective/#/sources) and [local source data](../src/sources.ts) contain institutional links, access information, evidence uses and image credits. The source basis includes the Silesian Museum, Poland’s Ministry of Culture, the National Digital Archives, the Polish Press Agency, the Warsaw map service, the original *Science* paper, the Royal Observatory of Belgium reproducibility package, SKD, Historic England, TfL and the British Museum.

The local reference images are:

- [Comparative Königshütte lithograph](https://commons.wikimedia.org/wiki/File:K%C3%B6nigsh%C3%BCtte_Lithographie.jpg) by Ernst Wilhelm Knippel. Public domain. The copy pictured has no established relationship to the impression returned in 2023.
- [Modern palace photograph](https://commons.wikimedia.org/wiki/File:Pa%C5%82ac_Lubomirskich_w_Warszawie.jpg) by Raf24, resized, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Vermeer before conservation](https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_Girl_Reading_a_Letter_at_an_Open_Window_-_WGA24614.jpg) via Web Gallery of Art and [after conservation](https://commons.wikimedia.org/wiki/File:Vermeer_-_Girl_reading_a_letter_at_a_window,_Dresden,_2021_Cupid_restoration.jpg), Wolfgang Kreische / SKD, resized. Commons marks these faithful reproductions of public-domain art as PD-Art. See the Commons records for jurisdiction-specific notes.
- [Aldwych in 1940](https://commons.wikimedia.org/wiki/File:The_London_Underground_As_Air_Raid_Shelter,_London,_England,_1940_D1675.jpg), Ministry of Information Photo Division / Imperial War Museums D 1675. Expired Crown copyright.
- The four contact-sheet covers depict editorial subjects. OpenAI image generation made the illustrations, and the archive labels them separately from the evidence.

## Research methodology

The cases compare independent records where available. Related institutional announcements count as related accounts. Publication dates, dates attributed to artifacts and the dates of the events are kept distinct. The apparent disagreement over the Knippel date remains visible, and the returned impression remains unsuffixed. The palace timeline follows the dated PAP interval and reports the archive album’s shorter description. The Greenland tools distinguish original instrument samples from the mathematical reconstruction. The [EarthScope MiniSEED hour](https://service.iris.edu/fdsnws/dataselect/1/query?net=II&sta=BFO&loc=10&cha=LHZ&starttime=2023-09-16T13:00:00&endtime=2023-09-16T14:00:00) was detrended, tapered, filtered at 10–12 mHz, and trimmed to 13:20–13:30 UTC. The displayed series is peak-normalized and sampled every two seconds. Its amplitude is relative to that excerpt. The model uses a separate sinusoid and illustrative decay function. Geographic and paint-layer graphics are labelled schematics. Sources that cannot confidently be republished are linked to their custodians.

### Signal console scale and sampling

The EarthScope view still uses the original 301 displayed values at
2-second spacing. They represent filtered counts divided by the peak
of the retained excerpt. They carry no displacement or velocity units.
The original one-hour BFO record began at 13:00:00.069538 UTC and
sampled at 1 Hz. The reproducible recipe is a linear detrend, symmetric
Hann taper on the outer 5% at each end, 4th-order 10–12 mHz Butterworth
bandpass in second-order sections applied forwards and backwards,
and a crop at indices 1200 through 1800 inclusive. Normalize by the
peak absolute value before retaining every second sample.
[Waveform request](https://service.iris.edu/fdsnws/dataselect/1/query?net=II&sta=BFO&loc=10&cha=LHZ&starttime=2023-09-16T13:00:00&endtime=2023-09-16T14:00:00)

The synthetic waveform is sampled at 360 display points across a
600-second inclusive window. The spectrum separately evaluates 300
equally spaced samples of the same model across that interval. Both
use the illustrative envelope exp(−day/2.4) at the selected window
start. The spectrum applies a symmetric Hann window and directly
evaluates 140 frequencies from 0 to 20 mHz, including endpoints. This
is a discrete frequency scan. Its grid is about 0.144 mHz apart and
the 600-second record has a nominal resolution of about 1.67 mHz
before the window's additional broadening. Leakage and grid rounding
can shift the largest sampled bin away from the marked 10.88 mHz.

Fixed scale divides by half the sum of the Hann weights. Its reference
is approximately the magnitude of an on-bin unit-amplitude sine wave.
The normalized view divides by the current peak and removes the
differences in amplitude between days. At roundoff-scale peaks it
returns zeros instead of displaying amplified numerical noise.

The 10.88 mHz reference corresponds to about 91.91 seconds. The
frequency multiplier 16,384 maps it to 178.25792 Hz for an opt-in
synthesized tone. The filtered counts, published station factors,
synthetic spectrum and decay, standing-wave sketch and sonification
have distinct scopes. The teaching console illustrates selected
relationships from the published study.
