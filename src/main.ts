import './style.css';
import { cases, type CaseFile, type Evidence } from './cases';
import { accessed, sources, type SourceId } from './sources';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing application root');
const root = app;
const storageKey = 'the-public-files-progress-v1';
type RecordOfWork = { seen: number[]; solved: boolean; last: number };
type Progress = { lastCase?: string; work: Record<string, RecordOfWork> };
let progress = loadProgress();
let cleanup: (() => void) | undefined;

function loadProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<Progress>;
    return {
      lastCase: cases.some(file => file.id === data.lastCase) ? data.lastCase : undefined,
      work: Object.fromEntries(cases.flatMap(file => {
        const record = data.work?.[file.id];
        if (!record || !Array.isArray(record.seen)) return [];
        const seen = [...new Set(record.seen.filter(index => Number.isInteger(index) && index >= 0 && index < file.evidence.length))];
        return [[file.id, {seen, solved: record.solved === true, last: seen.includes(record.last) ? record.last : -1}]];
      })),
    };
  } catch {
    return {work:{}};
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    const status = document.querySelector('#local-status');
    if (status) status.textContent = 'Progress is available for this visit. This browser blocked local storage.';
  }
}

function work(file: CaseFile): RecordOfWork {
  return progress.work[file.id] ??= {seen: [], solved: false, last: -1};
}
const solvedCount = () => cases.filter(file => progress.work[file.id]?.solved).length;
const href = (file: CaseFile) => '#/case/' + file.id;
const image = (name: string) => './images/' + name;
const arrow = '<span class="arrow" aria-hidden="true">↗</span>';
const accent = (file: CaseFile) => ' theme-' + file.number;

function cover(file: CaseFile, eager = false) {
  return `<figure class="cover${accent(file)}"><img alt="" src="${image(file.image)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}><figcaption>${file.imageCredit}</figcaption></figure>`;
}

function chrome(page: string) {
  return `
    <a class="skip" href="#content">Skip to content</a>
    <header class="mastbar wrap">
      <a class="brand" href="#/" aria-label="The Public Files home"><span class="brand-mark" aria-hidden="true"></span>THE PUBLIC FILES</a>
      <nav aria-label="Archive"><a href="#/" ${page === 'home' ? 'aria-current="page"' : ''}>Case index</a><a href="#/sources" ${page === 'sources' ? 'aria-current="page"' : ''}>Sources</a></nav>
      <a class="archive-status" href="${solvedCount() === cases.length ? '#/complete' : '#/'}">${solvedCount()} / 5 <span>solved</span></a>
    </header>`;
}

function footer() {
  return `<footer class="wrap site-footer"><span>THE PUBLIC FILES</span><a href="#/sources">Sources &amp; methodology</a><span id="local-status" role="status"></span><button class="text-btn" type="button" data-reset>Reset progress</button></footer>
    <dialog id="reset-dialog"><form method="dialog"><h2>Reset archive progress?</h2><p>This clears evidence views and solved cases saved in this browser.</p><div class="button-row"><button value="cancel" class="button secondary" autofocus>Cancel</button><button value="reset" class="button">Reset progress</button></div></form></dialog>`;
}

function card(file: CaseFile) {
  const count = progress.work[file.id]?.seen.length ?? 0;
  const solved = progress.work[file.id]?.solved;
  return `<a class="case-card${accent(file)}" href="${href(file)}">${cover(file)}
    <div class="card-copy"><div class="eyebrow card-tag"><span>FILE ${file.number}</span><span>${solved ? 'SOLVED' : count ? count + '/' + file.evidence.length + ' INSPECTED' : file.subject}</span></div>
    <h3>${file.title} ${arrow}</h3><div class="card-place">${file.location} <span>·</span> ${file.period}</div></div></a>`;
}

function home() {
  const featured = cases[0]!;
  const recent = cases.find(file => file.id === progress.lastCase);
  const completed = solvedCount() === cases.length;
  return `${chrome('home')}<div id="content" class="wrap" tabindex="-1">
    <section class="front" aria-labelledby="front-title">
      <div class="front-text">
        <p class="eyebrow ink-red">An open-records investigation</p>
        <h1 id="front-title">The Public<br> Files<span>.</span></h1>
        <p class="subtitle">An archive of real mysteries hidden in public records.</p>
        <p class="intro">Follow a paper trail, test an explanation, and make the case from evidence you can inspect yourself.</p>
        <a class="button light" href="${completed ? '#/complete' : recent ? href(recent) : href(featured)}">${completed ? 'Read your closing report' : recent ? 'Resume investigation' : 'Begin investigating'} <span aria-hidden="true">→</span></a>
      </div>
      <a class="featured${accent(featured)}" href="${href(featured)}">
        ${cover(featured, true)}
        <div class="featured-label eyebrow"><span class="marker"></span> FEATURED FILE <span>001</span></div>
        <div class="featured-text"><p class="eyebrow">${featured.location} · ${featured.period}</p><h2>${featured.title}</h2><p>${featured.deck}</p><span class="featured-arrow" aria-hidden="true">↗</span></div>
      </a>
    </section>
    <section class="case-index" aria-labelledby="index-title">
      <div class="section-head"><div><p class="eyebrow ink-red">The archive</p><h2 id="index-title">Case index</h2></div><p>Five investigations · 4–8 minutes each</p></div>
      <div class="case-grid">${cases.map(card).join('')}</div>
    </section>
    <section class="method-strip"><div><p class="eyebrow ink-red">The record</p><h2>Follow the trail.</h2></div><p>Each file leads back to museum notices, archival photographs, collection records or scientific papers. Labels identify transcriptions, schematics and simulated data.</p><a class="button secondary" href="#/sources">Sources &amp; methodology ${arrow}</a></section>
  </div>${footer()}`;
}

function sourceLinks(ids: SourceId[]) {
  return `<ul class="source-links">${ids.map(id => `<li><a href="${sources[id].url}" target="_blank" rel="noopener noreferrer">${sources[id].institution} ${arrow}</a></li>`).join('')}</ul>`;
}

function bibliography(ids: SourceId[]) {
  return `<ul class="bibliography">${ids.map(id => {
    const source = sources[id];
    const rights = 'rights' in source ? `<p class="credit">${source.rights}</p>` : '';
    return `<li><span class="eyebrow">${id.toUpperCase()} · ${source.year}</span><h3><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.title} ${arrow}</a></h3><p><strong>${source.institution}.</strong> ${source.use}</p>${rights}</li>`;
  }).join('')}</ul>`;
}

function sourcesPage() {
  return `${chrome('sources')}<div id="content" class="wrap text-page" tabindex="-1">
    <p class="eyebrow ink-red">Research register · accessed ${accessed}</p>
    <h1>Sources &amp; methodology</h1>
    <p class="lede">The archive starts with a question and keeps the distinction between an observation, an inference and a remaining gap.</p>
    <div class="method-notes"><p>Institutional accounts are compared against contemporaneous records where possible. Parallel releases that repeat the same account are treated as related evidence. Conflicting dates stay attributed to their original source.</p><p>Diagrams and ledger displays are editorial reconstructions. The Greenland waveform, spectrum and audio are derived from published numbers and include deliberately illustrative amplitude and damping. The cover illustrations for files 001, 002, 003 and 005 are AI-assisted and carry no evidentiary weight.</p>
    <p>Original assets and reuse details appear under their cases. Linked archive images remain with their custodians when reuse terms are unclear. Local progress stays in this browser.</p></div>
    ${cases.map(file => `<section class="source-section"><h2><span class="eyebrow">${file.number}</span> ${file.title}</h2>${bibliography(file.refs)}</section>`).join('')}
  </div>${footer()}`;
}

function evidencePanel(item: Evidence, index: number, entry: RecordOfWork) {
  return `<details class="evidence" data-evidence="${index}" ${index === entry.last ? 'open' : ''}>
    <summary><span class="evidence-number">${String(index + 1).padStart(2,'0')}</span><span><span class="evidence-title">${item.title}</span><span class="evidence-kind">${item.kind}</span></span><span class="seen">${entry.seen.includes(index) ? 'Inspected' : ''}</span><span aria-hidden="true" class="disclosure">+</span></summary>
    <div class="evidence-content"><p>${item.text}</p>${item.tool ? `<div class="evidence-tool" data-tool="${item.tool}"></div>` : ''}${sourceLinks(item.refs)}</div>
  </details>`;
}

function casePage(file: CaseFile) {
  const entry = work(file);
  const index = cases.indexOf(file);
  const previous = cases[index - 1];
  const next = cases[index + 1];
  return `${chrome('case')}<article id="content" class="wrap dossier${accent(file)}" tabindex="-1">
    <a class="backlink" href="#/">← Case index</a>
    <header class="case-hero"><div><p class="eyebrow ink-red">File ${file.number} / ${file.subject}</p><h1>${file.title}</h1>
      <p class="case-meta">${file.location} <span>·</span> ${file.period}</p>
      <p class="lede">${file.opening}</p></div>${cover(file, true)}</header>
    <div class="investigation">
      <aside class="case-aside"><section class="question"><p class="eyebrow ink-red">The question</p><h2>${file.question}</h2></section>
        <p class="aside-context">${file.context}</p><button class="text-btn share-case" type="button">Copy case link</button><p class="small" role="status" id="share-status"></p></aside>
      <div class="case-body">
        <section aria-labelledby="evidence-heading"><div class="case-section-heading"><h2 id="evidence-heading">Evidence</h2><span class="eyebrow" id="seen-count" aria-live="polite">${entry.seen.length} / ${file.evidence.length} inspected</span></div>
          <div class="evidence-stack">${file.evidence.map((item, index) => evidencePanel(item,index,entry)).join('')}</div></section>
        <section class="verdict" aria-labelledby="verdict-heading"><p class="eyebrow ink-red">${entry.solved ? 'Case solved · revisit your verdict' : 'Your assessment'}</p><h2 id="verdict-heading">What does the evidence support?</h2>
          <form id="verdict-form"><fieldset><legend class="sr-only">Choose a hypothesis</legend>
          ${file.options.map((option, index) => `<label class="hypothesis"><input type="radio" name="hypothesis" required value="${index}"><span>${option.label}</span></label>`).join('')}
          </fieldset><button type="submit" class="button light">Submit verdict <span aria-hidden="true">→</span></button></form>
          <div id="verdict-result" aria-live="polite">${entry.solved ? resolution(file) : ''}</div>
        </section>
        <details class="case-bibliography"><summary>Case bibliography <span aria-hidden="true">+</span></summary>${bibliography(file.refs)}</details>
      </div>
    </div>
    <nav class="case-nav" aria-label="Case navigation">${previous ? `<a href="${href(previous)}"><span>← Previous file</span><strong>${previous.title}</strong></a>` : '<a href="#/"><span>← Back to</span><strong>Case index</strong></a>'}
    ${next ? `<a href="${href(next)}"><span>Next file →</span><strong>${next.title}</strong></a>` : '<a href="#/"><span>Back to →</span><strong>Case index</strong></a>'}</nav>
  </article>${footer()}`;
}

function resolution(file: CaseFile) {
  return `<section class="resolution"><h3>Documented finding</h3><p>${file.resolution}</p><h4>What remains open</h4><p>${file.uncertainty}</p>${sourceLinks(file.refs.slice(0,3))}</section>`;
}

function completion() {
  return `${chrome('complete')}<div class="wrap text-page completion" id="content" tabindex="-1"><p class="eyebrow ink-red">Closing report · 5 / 5</p>
    <h1>Archive complete.</h1><p class="lede">You reached a documented finding in every file. The evidence and your case notes remain available for another reading.</p>
    <ul class="closing-list">${cases.map(file => `<li><a href="${href(file)}"><span class="eyebrow">${file.number}</span> ${file.title} ${arrow}</a></li>`).join('')}</ul>
    <a class="button light" href="#/">Return to the index <span aria-hidden="true">→</span></a></div>${footer()}`;
}

function bindCase(file: CaseFile) {
  const entry = work(file);
  const listeners: (() => void)[] = [];
  let active = true;
  cleanup = () => {
    active = false;
    listeners.forEach(dispose => dispose());
  };
  root.querySelectorAll<HTMLDetailsElement>('[data-evidence]').forEach(panel => {
    let mounted = false;
    async function inspect() {
      if (!panel.open || !active) return;
      const index = Number(panel.dataset.evidence);
      entry.last = index;
      if (!entry.seen.includes(index)) entry.seen.push(index);
      const seen = panel.querySelector('.seen');
      const count = root.querySelector('#seen-count');
      if (seen) seen.textContent = 'Inspected';
      if (count) count.textContent = entry.seen.length + ' / ' + file.evidence.length + ' inspected';
      save();
      const host = panel.querySelector<HTMLElement>('[data-tool]');
      if (!host || mounted) return;
      mounted = true;
      const { mountTool } = await import('./tools');
      if (active) {
        const dispose = mountTool(host, file, panel);
        if (dispose) listeners.push(dispose);
      }
    }
    panel.addEventListener('toggle', inspect);
    if (panel.open) void inspect();
  });
  const result = root.querySelector<HTMLElement>('#verdict-result');
  root.querySelector<HTMLFormElement>('#verdict-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const index = Number(new FormData(form).get('hypothesis'));
    const option = file.options[index];
    if (!result || !option) return;
    if (index !== file.answer) {
      result.innerHTML = `<p class="feedback" data-correct="false"><strong>Reopen the file.</strong> ${option.feedback}</p>${entry.solved ? resolution(file) : ''}`;
      return;
    }
    entry.solved = true;
    save();
    const status = root.querySelector<HTMLAnchorElement>('.archive-status');
    if (status) {
      status.innerHTML = solvedCount() + ' / 5 <span>solved</span>';
      if (solvedCount() === cases.length) status.href = '#/complete';
    }
    result.innerHTML = `<p class="feedback" data-correct="true"><strong>Verdict supported.</strong> ${option.feedback}</p>${resolution(file)}
      ${solvedCount() === cases.length ? '<a href="#/complete" class="button light">Read the closing report →</a>' : ''}`;
    result.querySelector<HTMLElement>('.feedback')?.scrollIntoView({block:'nearest'});
  });
  root.querySelector('.share-case')?.addEventListener('click', async () => {
    const status = root.querySelector('#share-status');
    if (!status) return;
    try {
      await navigator.clipboard.writeText(location.href);
      status.textContent = 'Case link copied.';
    } catch {
      status.textContent = 'Copy this case’s direct link from your address bar.';
    }
  });
}

function render(focus = false) {
  cleanup?.();
  cleanup = undefined;
  const route = location.hash.slice(1) || '/';
  const file = cases.find(item => route === '/case/' + item.id);
  if (file) {
    progress.lastCase = file.id;
    save();
    root.innerHTML = casePage(file);
    bindCase(file);
  } else if (route === '/sources') {
    root.innerHTML = sourcesPage();
  } else if (route === '/complete' && solvedCount() === cases.length) {
    root.innerHTML = completion();
  } else {
    root.innerHTML = home();
  }
  document.title = file ? file.title + ' — The Public Files' : 'The Public Files — An archive of real mysteries';
  root.querySelector('.skip')?.addEventListener('click', event => {
    event.preventDefault();
    root.querySelector<HTMLElement>('#content')?.focus();
  });
  const dialog = root.querySelector<HTMLDialogElement>('#reset-dialog');
  root.querySelector('[data-reset]')?.addEventListener('click', () => dialog?.showModal());
  dialog?.addEventListener('close', () => {
    if (dialog.returnValue !== 'reset') return;
    progress = {work:{}};
    save();
    if (location.hash === '#/') render(true);
    else location.hash = '#/';
  });
  if (focus) {
    window.scrollTo(0, 0);
    root.querySelector<HTMLElement>('#content')?.focus({preventScroll:true});
  }
}

window.addEventListener('hashchange', () => render(true));
render();
