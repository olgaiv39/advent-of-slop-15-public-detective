import type { CaseFile } from './cases';
import { sources } from './sources';
import { bfoRecordedSeries } from './bfo';

type Update = (value: number) => string;
const caption = (text: string) => `<p class="tool-caption">${text}</p>`;
const icon = '<span aria-hidden="true">↗</span>';

function range(host: HTMLElement, name: string, initial: number, min: number, max: number, update: Update, step = 1) {
  const view = document.createElement('label');
  view.className = 'range';
  view.innerHTML = `<span>${name}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${initial}"><output></output>`;
  host.append(view);
  const input = view.querySelector('input')!;
  const output = view.querySelector('output')!;
  const change = () => {
    output.value = update(input.valueAsNumber);
    input.setAttribute('aria-valuetext',output.value);
  };
  input.addEventListener('input', change);
  change();
  return { set(value: number) { input.value = String(value); change(); } };
}

function choices(host: HTMLElement, label: string, descriptions: string[], update: (index: number) => void) {
  const group = document.createElement('div');
  group.className = 'button-row pickers';
  group.setAttribute('role','group');
  group.setAttribute('aria-label', label);
  const buttons = descriptions.map((description, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = description;
    button.setAttribute('aria-pressed',String(index === 0));
    button.onclick = () => {
      buttons.forEach((item, position) => item.setAttribute('aria-pressed', String(position === index)));
      update(index);
    };
    group.append(button);
    return button;
  });
  host.append(group);
}

function timeline(host: HTMLElement, file: CaseFile) {
  const panel = document.createElement('div');
  panel.className = 'timeline-note';
  panel.setAttribute('aria-live','polite');
  const show = (index: number) => {
    const [date, title, description] = file.timeline[index]!;
    panel.innerHTML = `<p class="eyebrow">${date}</p><h4>${title}</h4><p>${description}</p>`;
  };
  choices(host,'Timeline entries', file.timeline.map(moment => moment[0]), show);
  host.append(panel);
  show(0);
}

function ledger(host: HTMLElement) {
  const findings = ['Listed as a wartime loss.', 'Annotated as recovered after the war.', 'Annotated as recovered after the war.', 'Listed as a wartime loss.'];
  host.innerHTML = `<div class="ledger"><p class="eyebrow">The prewar ledger · editorial transcription</p><p class="ledger-heading">Królewska Huta <span>1192</span></p><div data-picker></div><p class="ledger-result" aria-live="polite"></p></div>`;
  const result = host.querySelector('.ledger-result')!;
  const show = (index: number) => {
    result.textContent = '1192/' + (index + 1) + ' · ' + findings[index];
  };
  choices(host.querySelector<HTMLElement>('[data-picker]')!, 'Inventory impressions', ['1192/1','1192/2','1192/3','1192/4'], show);
  show(0);
  host.insertAdjacentHTML('beforeend',caption('Numbers reproduced as text from published reports. The ledger’s original paper and handwriting are not reproduced here.'));
}

function zoom(host: HTMLElement, label: string, content: string, note: string) {
  host.innerHTML = `<div class="inspection" tabindex="0" role="region" aria-label="${label}"><div class="inspection-art">${content}</div></div>`;
  const art = host.querySelector<HTMLElement>('.inspection-art')!;
  range(host,'Magnification',100,100,250, value => {
    art.style.width = value + '%';
    return (value / 100).toFixed(1) + '×';
  },10);
  host.insertAdjacentHTML('beforeend',caption(note));
}

function stamp(host: HTMLElement) {
  host.innerHTML = `<p class="tool-caption">A comparison print by Knippel provides visual context. Its accession suffix has no verified connection to this case.</p>
    <div data-print></div><div class="classification"><p class="eyebrow">Classify the clues</p><div data-picker></div><p data-explain aria-live="polite"></p></div>`;
  zoom(host.querySelector<HTMLElement>('[data-print]')!, 'Zoomable comparative lithograph', '<img src="./images/knippel.jpg" alt="Lithographic view of smoke rising above the Königshütte industrial landscape">','Königshütte, Ernst Wilhelm Knippel · comparative public-domain reproduction via Wikimedia Commons.');
  const explanations = [
    'Export clearance. A stamp of this kind records permission to cross a border. It does not by itself establish museum ownership.',
    'Provenance. A museum mark, a handwritten number and a matching prewar register can connect a sheet to an accession record.',
    'Descriptive clue. An identical image helps identify the design. Multiple impressions can share that image.',
  ];
  const out = host.querySelector('[data-explain]')!;
  const show = (index: number) => {out.textContent = explanations[index]!;};
  choices(host.querySelector<HTMLElement>('[data-picker]')!,'Classify kinds of evidence',['Export stamp','Mark + inventory','Matching image'],show);
  show(0);
}

function dates(host: HTMLElement) {
  host.innerHTML = `<div class="date-pair"><div><p class="eyebrow">Silesian Museum</p><strong>c. 1890</strong><p>Approximate date</p></div><div><p class="eyebrow">Polish culture ministry</p><strong>1840–1850</strong><p>Published date range</p></div></div>` + caption('Both descriptions accompany the same restitution announcement. The source accounts offer no reconciliation.');
}

function palace(host: HTMLElement) {
  host.innerHTML = `<svg class="plate" viewBox="0 0 640 280" role="img" aria-label="Schematic plan showing the original frontage, movable main block and present Saxon Axis">
    <defs><pattern id="survey-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#afa997" opacity=".38"/></pattern></defs>
    <rect width="640" height="280" fill="#e1dccd"/><rect width="640" height="280" fill="url(#survey-grid)"/>
    <path d="M380 45 600 45 625 210 430 226 380 175z" fill="#a2a788" opacity=".55"/>
    <path d="M232 135H620" stroke="#78503b" stroke-dasharray="8 5" stroke-width="2"/>
    <text x="427" y="126">SAXON AXIS</text><text x="450" y="83">Saxon Garden</text><text x="45" y="214">Iron Gate Square</text>
    <g transform="translate(238 135) rotate(74)"><rect x="-24" y="-75" width="48" height="150" fill="none" stroke="#556454" stroke-dasharray="5 5" stroke-width="3"/></g>
    <g id="palace-model"><rect x="-24" y="-75" width="48" height="150" fill="#363831" stroke="#1b1c19" stroke-width="2"/>
      <path d="M24 -40H35V40H24" fill="#a65345"/><path d="M36 0h45m-12-8 12 8-12 8" stroke="#963f36" stroke-width="3" fill="none"/>
      <path d="M-14 -64H12M-14 -48H12M-14 -32H12M-14 -16H12M-14 0H12M-14 16H12M-14 32H12M-14 48H12M-14 64H12" stroke="#d3ccba" opacity=".4"/>
    </g><circle cx="238" cy="135" r="4" fill="#e1dccd"/>
    <text x="32" y="38">SCHEMATIC PLAN</text><text x="32" y="62">Not to scale</text>
  </svg>`;
  const building = host.querySelector('#palace-model')!;
  const position = range(host,'Rotation from original frontage',0,0,74,value => {
    building.setAttribute('transform',`translate(238 135) rotate(${74 - value})`);
    return value + '°';
  });
  choices(host,'Recorded orientations',['Before · 0°','After · 74°'],index => position.set(index === 0 ? 0 : 74));
  host.insertAdjacentHTML('beforeend',caption('The red line indicates the main façade. This schematic uses a fixed center solely to compare orientations. The marked center is not a surveyed pivot.'));
}

function photo(host: HTMLElement, file: CaseFile) {
  if (file.number === '002') {
    zoom(host,'Zoomable photograph of the modern palace','<img src="./images/palace-present.jpg" alt="Modern front view of Lubomirski Palace from the square">','Present-day reference photograph (2014), Raf24 / Wikimedia Commons, CC BY-SA 3.0, resized.');
    host.insertAdjacentHTML('beforeend',`<p class="tool-caption">Compare the 2014 view with <a href="${sources.nac.url}" target="_blank" rel="noopener noreferrer">the 1970 archive contact sheet ${icon}</a> and <a href="${sources.pap.url}" target="_blank" rel="noopener noreferrer">Urbanek’s August photograph ${icon}</a>.</p>`);
  } else {
    zoom(host,'Zoomable photograph of the Aldwych shelter','<img src="./images/aldwych-1940.jpg" alt="People sheltering on the platforms and tracks at Aldwych station in 1940">','Aldwych air-raid shelter, 1940. Ministry of Information Photo Division / IWM D 1675, public domain.');
    host.insertAdjacentHTML('beforeend',`<p class="tool-caption">Compare the shelter photograph with <a href="${sources.itp.url}" target="_blank" rel="noopener noreferrer">the British Museum’s two storage photographs on page 31 ${icon}</a>.</p>`);
  }
}

const frequencyHz = 0.01088;
const daySeconds = 86400;
const chartWidth = 640;
const chartLeft = 55;
const chartRight = 620;
const chartMiddle = 100;
const trace = (points: number[], dimensions: [number, number, number, number]) => {
  const [left, top, width, height] = dimensions;
  return points.map((point,index) => (index ? 'L' : 'M') + (left + index * width / (points.length - 1)).toFixed(1) + ' ' + (top + point * height).toFixed(1)).join('');
};
const samples = (size: number, callback: (proportion: number, index: number) => number) => Array.from({length:size}, (_,i) => callback(i / (size - 1), i));
const signalAt = (seconds: number) => Math.sin(2 * Math.PI * frequencyHz * seconds);
const attenuation = (day: number) => Math.exp(-day / 2.4);

function chart(name: string, vertical: string, ticks: string[]) {
  return `<svg class="plate scientific" viewBox="0 0 ${chartWidth} 195" role="img" aria-label="${name}">
  <rect width="${chartWidth}" height="195" fill="#252924"/>
  <path d="M55 46H620M55 73H620M55 100H620M55 127H620M55 154H620M55 46V154" stroke="#626753" stroke-width="1"/>
  <text x="55" y="25">${vertical}</text>
  ${ticks.map((tick,index) => `<text x="${chartLeft + index * (chartRight - chartLeft)/(ticks.length - 1)}" y="179" text-anchor="${index === 0 ? 'start' : index === ticks.length - 1 ? 'end' : 'middle'}">${tick}</text>`).join('')}
  <path class="plot" fill="none" stroke="#d1dcaa" stroke-width="2"/>
  </svg>`;
}

function signal(host: HTMLElement, panel: HTMLDetailsElement) {
  host.innerHTML = `<div class="signal-console"><p class="eyebrow" data-signal-label>Model waveform · synthetic data</p>
    <div data-switch></div><div data-chart></div><div data-window></div>
    <div class="audio-controls"><button type="button" class="button secondary" data-audio>Play sonification</button><span data-audio-note role="status">Audio off · 178 Hz transposition</span></div></div>`;
  const display = host.querySelector('[data-chart]')!;
  const label = host.querySelector('[data-signal-label]')!;
  const windowControl = host.querySelector<HTMLElement>('[data-window]')!;
  let day = 0;
  let mode = 0;
  function show() {
    label.textContent = ['Model waveform · synthetic data','Model spectrum · synthetic data','Model envelope · synthetic data','EarthScope II.BFO.10.LHZ · recorded data'][mode]!;
    windowControl.hidden = mode === 3;
    if (mode === 0) {
      display.innerHTML = chart('Synthetic ten-minute seismic waveform', 'Relative amplitude', ['0 s','150 s','300 s','450 s','600 s']);
      const points = samples(360, x => -signalAt(day * daySeconds + 600 * x) * attenuation(day));
      display.querySelector('.plot')?.setAttribute('d',trace(points,[55,chartMiddle,565,51]));
    } else if (mode === 1) {
      display.innerHTML = chart('Magnitude spectrum of the synthetic waveform', 'Relative magnitude', ['0 mHz','5','10','15','20 mHz']);
      const window = samples(300,(x) => signalAt(day * daySeconds + 600 * x) * (0.5 - 0.5 * Math.cos(2 * Math.PI * x)));
      const points = samples(140, fraction => {
        let real = 0;
        let imaginary = 0;
        window.forEach((amplitude,index) => {
          const phase = 2 * Math.PI * 0.020 * fraction * 600 * index / (window.length - 1);
          real += amplitude * Math.cos(phase);
          imaginary += amplitude * Math.sin(phase);
        });
        return -Math.hypot(real,imaginary) / 75;
      });
      display.querySelector('.plot')?.setAttribute('d',trace(points,[55,154,565,105]));
      display.querySelector('svg')?.insertAdjacentHTML('beforeend','<path d="M362.36 45V155" stroke="#d38c77" stroke-dasharray="4 4"/><text x="373" y="42">10.88 mHz</text>');
    } else if (mode === 2) {
      display.innerHTML = chart('Illustrative nine-day amplitude envelope', 'Relative amplitude envelope', ['Day 0','Day 3','Day 6','Day 9']);
      const x = 55 + day / 9 * 565;
      display.querySelector('.plot')?.setAttribute('d',trace(samples(90,x => -attenuation(x*9)),[55,154,565,105]));
      display.querySelector('svg')?.insertAdjacentHTML('beforeend',`<path d="M${x} 45V155" stroke="#d38c77" stroke-dasharray="4 4"/>`);
    } else {
      display.innerHTML = chart('Recorded II.BFO vertical component from 13:20 to 13:30 UTC, filtered','Normalized filtered counts',['13:20 UTC','13:22:30','13:25','13:27:30','13:30']);
      display.querySelector('.plot')?.setAttribute('d',trace(bfoRecordedSeries.map(value => -value),[55,chartMiddle,565,51]));
      display.insertAdjacentHTML('beforeend',caption('16 September 2023. The 1 Hz record was detrended, tapered, filtered at 10–12 mHz, normalized to the excerpt peak and plotted every 2 seconds. It shows a selected band of ground motion, not calibrated displacement.'));
    }
  }
  choices(host.querySelector<HTMLElement>('[data-switch]')!, 'Signal views', ['Model waveform','Model spectrum','Nine-day envelope','Recorded excerpt'], index => {mode = index;show();});
  range(windowControl, 'Model window starts',0,0,9,value => {
    day = value;show();return 'Day ' + value.toFixed(1);
  },0.5);
  host.insertAdjacentHTML('beforeend',caption('The model uses the published frequency of 10.88 mHz (about 92 seconds). Its envelope uses illustrative exponential decay. The audio shifts the model’s frequency into hearing range by a factor of 16,384.'));
  const control = host.querySelector<HTMLButtonElement>('[data-audio]')!;
  const audioNote = host.querySelector('[data-audio-note]')!;
  let context: AudioContext | undefined;
  let oscillator: OscillatorNode | undefined;
  function stop() {
    oscillator?.stop();
    oscillator = undefined;
    if (context && context.state !== 'closed') void context.close();
    context = undefined;
    control.textContent = 'Play sonification';
    audioNote.textContent = 'Audio off · 178 Hz transposition';
  }
  control.onclick = async () => {
    if (context) {stop();return;}
    try {
      const current = new AudioContext();
      context = current;
      await current.resume();
      if (context !== current) return;
      const tone = current.createOscillator();
      tone.type = 'sine';
      tone.frequency.value = frequencyHz * 16384;
      const volume = current.createGain();
      volume.gain.setValueAtTime(0,current.currentTime);
      volume.gain.linearRampToValueAtTime(0.055 * attenuation(day), current.currentTime + 0.18);
      volume.gain.setTargetAtTime(0, current.currentTime + 3, 0.15);
      tone.connect(volume).connect(current.destination);
      oscillator = tone;
      tone.onended = () => {
        if (context !== current) return;
        oscillator = undefined;
        stop();
      };
      tone.start();
      tone.stop(current.currentTime + 3.8);
      control.textContent = 'Stop sonification';
      audioNote.textContent = 'Playing a synthesized transposition';
    } catch {
      stop();
      audioNote.textContent = 'Audio unavailable in this browser.';
    }
  };
  const closed = () => {if (!panel.open) stop();};
  panel.addEventListener('toggle', closed);
  return () => {panel.removeEventListener('toggle',closed);stop();};
}

const stationFactors = [
  ['II.ALE', -0.49], ['II.BFO', -0.32], ['II.BORG', -0.38],
  ['IC.HIA', 0.28], ['IU.HRV', 0.79], ['IU.KONO', 0.35],
] as const;

function stations(host: HTMLElement) {
  const scale = 210;
  host.innerHTML = `<svg class="plate scientific" viewBox="0 0 640 264" role="img" aria-label="Bar chart of published Love factors for six seismic stations">
    <rect width="640" height="264" fill="#252924"/>
    <text x="114" y="26">Rayleigh tendency</text><text x="398" y="26">Love tendency</text>
    <path d="M340 38V231" stroke="#afa997"/>
    ${stationFactors.map(([name,value],index) => {
      const row = 57 + 30 * index;
      const x = 340 + Math.min(0,value) * scale;
      return `<text x="23" y="${row+5}">${name}</text><rect x="${x}" y="${row-8}" width="${Math.abs(value)*scale}" height="15" fill="${value<0 ? '#b5c8a9' : '#ce8d7a'}"/><text x="${value < 0 ? x-50 : x+value*scale+10}" y="${row+5}">${value.toFixed(2)}</text>`;
    }).join('')}
    <text x="128" y="249">−1</text><text x="335" y="249">0</text><text x="550" y="249">1</text></svg>`;
  host.insertAdjacentHTML('beforeend',caption('Six station values from the published Figure 5A data. The Love factor is a dimensionless measure of relative surface-wave contribution. This is a derived station measurement, separate from the synthetic waveform.'));
}

function fjord(host: HTMLElement) {
  host.innerHTML = `<svg class="plate scientific" viewBox="0 0 640 275" role="img" aria-label="Educational fjord cross-section showing water levels at each end of a standing wave">
    <rect width="640" height="275" fill="#252924"/><path d="M0 55h85l56 69 45 107h280l49-108 50-69h75v221H0z" fill="#796953"/>
    <path d="M147 139 187 228h279l40-89z" fill="#405957"/><path d="M147 139Q327 139 506 139" id="fjord-water" fill="none" stroke="#bce0c7" stroke-width="4"/>
    <path d="M327 113V201" stroke="#dfc7a6" stroke-dasharray="5 5"/><text x="338" y="193">NODE</text><text x="115" y="95">West side</text><text x="462" y="95">East side</text>
    <text x="32" y="240">STANDING WAVE MODEL</text><text x="32" y="258">Vertical relief exaggerated</text></svg>`;
  const surface = host.querySelector('#fjord-water')!;
  range(host,'Phase of the oscillation',0,0,360,phase => {
    const tilt = 32 * Math.cos(phase * Math.PI / 180);
    const points = samples(40,x => -Math.cos(Math.PI*x)*tilt);
    surface.setAttribute('d',trace(points,[147,139,359,1]));
    return phase + '° · ' + (phase === 90 || phase === 270 ? 'level' : tilt > 0 ? 'west side high' : 'east side high');
  },1);
  host.insertAdjacentHTML('beforeend',caption('Illustration of the lowest transverse mode, with unequal water levels at the edges and a node near the middle. Geometry and amplitudes are schematic.'));
}

function layers(host: HTMLElement) {
  const stack = [
    ['Original color','Vermeer’s paint formed the picture on an earlier preparation layer.','#a36a4a'],
    ['Clear layer','A transparent layer remained above the original paint.','#cfad72'],
    ['Accumulated dirt','Material accumulated between applications and is evidence of elapsed time.','#514a3b'],
    ['Second clear layer','A second transparent layer is recorded in Dresden’s account.','#b79c62'],
    ['Later wall paint','The upper opaque paint hid the earlier image.','#c5c0aa'],
  ];
  host.innerHTML = `<div class="strata" aria-hidden="true">${stack.slice().reverse().map(([name,,color]) => `<span style="--layer:${color}">${name}</span>`).join('')}</div><div data-pick></div><p data-layer aria-live="polite"></p>`;
  const out = host.querySelector('[data-layer]')!;
  const bands = [...host.querySelectorAll('.strata span')].reverse();
  const show = (index: number) => {
    bands.forEach((band,position) => band.classList.toggle('selected',position === index));
    out.textContent = stack[index]![1]!;
  };
  choices(host.querySelector<HTMLElement>('[data-pick]')!,'Paint layers from lower to upper', stack.map(item => item[0]!),show);
  show(0);
  host.insertAdjacentHTML('beforeend',caption('Explanatory layer diagram. Thickness and color are illustrative. Preparatory strata below the original color are omitted.'));
}

function art(host: HTMLElement) {
  host.innerHTML = `<div class="inspection art-scroll" tabindex="0" role="region" aria-label="Zoomable before and after images"><div class="art-stack"><img src="./images/vermeer-before.jpg" alt="Girl Reading a Letter before restoration"><img class="art-after" src="./images/vermeer-after.jpg" loading="lazy" alt="Girl Reading a Letter after restoration"><span class="art-divider" aria-hidden="true"></span></div></div>
  <div class="compare-labels"><span>Restored state</span><span>Before treatment</span></div>`;
  const stack = host.querySelector<HTMLElement>('.art-stack')!;
  range(host,'Restored image revealed',0,0,100,value => {stack.style.setProperty('--reveal',value + '%');return value + '%';});
  range(host,'Magnification',100,100,220,value => {stack.style.width=value+'%';return (value/100).toFixed(1)+'×';},10);
  host.insertAdjacentHTML('beforeend',caption('Johannes Vermeer, c. 1657–1659. Before via Web Gallery of Art. After Wolfgang Kreische / SKD, via Commons. The slider aligns two reproductions at the canvas edges.'));
}

function tube(host: HTMLElement) {
  host.innerHTML = `<svg class="plate" viewBox="0 0 640 255" role="img" aria-label="Schematic map of the Piccadilly line at Holborn and its one-stop branch to Aldwych">
    <rect width="640" height="255" fill="#e1dccd"/><path d="M42 100H594" stroke="#676b80" stroke-width="7"/>
    <path id="tube-branch" d="M320 100v95" stroke="#963f36" stroke-width="7"/>
    <circle cx="130" cy="100" r="8" fill="#e1dccd" stroke="#394152" stroke-width="3"/><circle cx="320" cy="100" r="10" fill="#e1dccd" stroke="#394152" stroke-width="3"/><circle cx="515" cy="100" r="8" fill="#e1dccd" stroke="#394152" stroke-width="3"/><circle cx="320" cy="195" r="10" fill="#e1dccd" stroke="#963f36" stroke-width="3"/>
    <text x="74" y="78">Covent Garden</text><text x="288" y="78">Holborn</text><text x="461" y="78">Russell Square</text><text x="342" y="204">Aldwych</text><text x="42" y="42">PICCADILLY LINE</text></svg><div data-pick></div><p data-tube aria-live="polite"></p>`;
  const out = host.querySelector('[data-tube]')!;
  const line = host.querySelector('#tube-branch')!;
  const states = ['Passenger branch from Holborn to Aldwych.','Service suspended. A disused platform and running tunnel held museum material. The station also sheltered Londoners.','Passenger service resumed in 1946. The branch closed permanently in 1994.'];
  const show = (index: number) => {
    line.setAttribute('stroke-dasharray',index === 1 ? '8 6' : 'none');
    out.textContent = states[index]!;
  };
  choices(host.querySelector<HTMLElement>('[data-pick]')!,'Aldwych branch status',['Before suspension','During wartime','After reopening'],show);
  show(0);
  host.insertAdjacentHTML('beforeend',caption('Editorial railway schematic from TfL’s archive guide. Station order is preserved and distances are omitted.'));
}

function storage(host: HTMLElement) {
  const objects = [
    ['Some Parthenon sculptures','aldwych','The museum’s evidence and transport records connect some of the sculptures with Aldwych.'],
    ['Cased photographic glass plates','aldwych','The British Museum’s photograph caption explicitly identifies glass plates in the Aldwych tunnel.'],
    ['Holdings described in the newsletter’s account of a purpose-built refuge','wales','The newsletter places that refuge in Wales and distinguishes it from the London depot.'],
  ];
  host.innerHTML = `<form class="storage"><h4>Match the records to their destinations</h4>${objects.map(([name],index) => `<label><span>${name}</span><select name="storage-${index}" required><option value="">Choose a destination</option><option value="aldwych">Aldwych, London</option><option value="wales">Purpose-built tunnel, Wales</option></select></label>`).join('')}
    <button class="button secondary" type="submit">Check destinations</button><div class="match-result" aria-live="polite"></div></form>`;
  const form = host.querySelector('form')!;
  const out = host.querySelector('.match-result')!;
  form.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(form);
    out.innerHTML = objects.map(([,answer,feedback],index) => `<p><strong>${data.get('storage-'+index) === answer ? 'Supported.' : 'Review entry ' + (index+1) + '.'}</strong> ${feedback}</p>`).join('');
  };
}

export function mountTool(host: HTMLElement, file: CaseFile, panel: HTMLDetailsElement) {
  switch (host.dataset.tool) {
    case 'timeline': return timeline(host,file);
    case 'ledger': return ledger(host);
    case 'stamp': return stamp(host);
    case 'dates': return dates(host);
    case 'palace': return palace(host);
    case 'photo': return photo(host,file);
    case 'signal': return signal(host,panel);
    case 'fjord': return fjord(host);
    case 'stations': return stations(host);
    case 'layers': return layers(host);
    case 'art': return art(host);
    case 'tube': return tube(host);
    case 'storage': return storage(host);
  }
}
