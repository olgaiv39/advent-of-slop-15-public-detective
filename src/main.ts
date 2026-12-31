import './style.css';
import toolEntry from 'virtual:tool-entry';
import { canCloseArchive, inspectEvidence, solvedCount, submitVerdict, workFor, type RecordOfWork } from './investigation.ts';
import { canLoadReviewed, createProgressStore, progressKey, type StoredProgressReview } from './progress.ts';
import { retryableModule, toolMount } from './tool-loader.ts';
import { cases, type CaseFile, type Evidence } from './cases';
import { accessed, sources, type SourceId } from './sources';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing application root');
const root = app;
const store = createProgressStore({
  read: () => localStorage.getItem(progressKey),
  write: value => localStorage.setItem(progressKey, value),
});
let cleanup: (() => void) | undefined;

const loadTools = retryableModule<typeof import('./tools.ts')>(attempt => {
  const url = new URL(toolEntry, location.href);
  if (attempt) url.searchParams.set('retry', String(attempt));
  return import(/* @vite-ignore */ url.href);
});

const complete = () => canCloseArchive(store.progress);
const href = (file: CaseFile) => '#/case/' + file.id;
const image = (name: string) => './images/' + name;
const arrow = '<span class="arrow" aria-hidden="true">↗</span>';
const accent = (file: CaseFile) => ' theme-' + file.number;

function cover(file: CaseFile, eager = false) {
  return `<figure class="cover${accent(file)}"><img alt="" src="${image(file.image)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}><figcaption>${file.imageCredit}</figcaption></figure>`;
}

function chrome(page: string) {
  return `
    <header class="mastbar wrap">
      <a class="brand" href="#/" aria-label="The Public Files home"><span class="brand-mark" aria-hidden="true"></span>THE PUBLIC FILES</a>
      <nav aria-label="Archive"><a href="#/" ${page === 'home' ? 'aria-current="page"' : ''}>Case index</a><a href="#/sources" ${page === 'sources' ? 'aria-current="page"' : ''}>Sources</a></nav>
      <a class="archive-status" href="${complete() ? '#/complete' : '#/'}">${solvedCount(store.progress)} / ${cases.length} <span>solved</span></a>
    </header>
    <aside class="wrap progress-notice" id="progress-notice" hidden>
      <p id="local-status" role="status"></p><div class="button-row">
      <button class="text-btn" type="button" data-retry-save>Retry saving</button>
      <button class="text-btn" type="button" data-review>Review stored progress</button>
      </div>
    </aside>`;
}

function footer() {
  return `<footer class="wrap site-footer"><span>THE PUBLIC FILES</span><a href="#/sources">Sources &amp; methodology</a><button class="text-btn" type="button" data-reset>Reset progress</button></footer>
    <dialog aria-labelledby="progress-heading" id="progress-dialog"><form method="dialog">
      <h2 id="progress-heading"></h2><p data-stored-summary></p>
      <div class="button-row"><button value="cancel" class="button secondary" autofocus>Keep current work</button>
      <button value="load" class="button secondary">Load stored progress</button>
      <button value="replace" class="button">Replace stored progress</button></div>
    </form></dialog>`;
}

function refreshStorageNotice() {
  const notice = root.querySelector<HTMLElement>('#progress-notice');
  if (!notice) return;
  const messages = {
    ready:'',
    damaged:'Some stored progress is damaged. Usable work is available for this visit. Review before writing to this browser.',
    future:'Stored progress belongs to an unsupported version. Your current work stays available for this visit.',
    unreadable:'Stored progress could not be read. Your current work stays available for this visit.',
    unsaved:'Your progress could not be saved. Your current work stays available for this visit.',
    conflict:'Stored progress changed in another page. Your current work is still here. Review the stored record to choose what to keep.',
  };
  notice.hidden = store.notice === 'ready';
  notice.querySelector('#local-status')!.textContent = messages[store.notice];
  notice.querySelector<HTMLButtonElement>('[data-retry-save]')!.hidden = !store.canRetry;
}

function bindStorageControls() {
  const dialog = root.querySelector<HTMLDialogElement>('#progress-dialog')!;
  const heading = dialog.querySelector('#progress-heading')!;
  const summary = dialog.querySelector('[data-stored-summary]')!;
  const load = dialog.querySelector<HTMLButtonElement>('[value=load]')!;
  const replace = dialog.querySelector<HTMLButtonElement>('[value=replace]')!;
  let reviewed: StoredProgressReview | undefined;
  let reset = false;

  function open(resetRequested: boolean) {
    reviewed = store.review();
    reset = resetRequested;
    heading.textContent = reset ? 'Reset archive progress?' : 'Review stored progress';
    summary.textContent = !reviewed ? 'The stored record is unavailable. Try opening this review again when storage is available.' :
      reviewed.raw === null ? 'No saved record is present in this browser.' :
      reviewed.kind === 'future' ? 'The stored record is from an unsupported version.' :
      `Stored progress has ${solvedCount(reviewed.progress)} solved cases and ${Object.values(reviewed.progress.work).reduce((total, entry) => total + (entry?.seen.length ?? 0), 0)} inspected evidence entries.` +
        (reviewed.kind === 'damaged' ? ' Some stored data is damaged.' : '');
    if (reviewed) summary.textContent += reset ?
      ' Resetting clears both the reviewed record and your current work.' :
      ' Loading replaces your current in-memory work with the stored view. Replacing writes your current work over the record described here.';
    load.hidden = reset || !reviewed || !canLoadReviewed(reviewed);
    replace.hidden = !reviewed;
    replace.textContent = reset ? 'Reset progress' : 'Replace stored progress';
    dialog.returnValue = '';
    dialog.showModal();
    refreshStorageNotice();
  }

  root.querySelector('[data-reset]')?.addEventListener('click', () => open(true));
  root.querySelector('[data-review]')?.addEventListener('click', () => open(false));
  root.querySelector('[data-retry-save]')?.addEventListener('click', () => {
    store.save();
    refreshStorageNotice();
  });
  dialog.addEventListener('close', () => {
    if (!reviewed) return;
    if (dialog.returnValue === 'load' && store.load(reviewed)) render(true, false);
    if (dialog.returnValue === 'replace' && store.replace(reviewed, reset ? {work:{}} : store.progress) && reset) {
      if (location.hash === '#/') render(true);
      else location.hash = '#/';
    }
    refreshStorageNotice();
  });
}

function card(file: CaseFile) {
  const count = store.progress.work[file.id]?.seen.length ?? 0;
  const solved = store.progress.work[file.id]?.solved;
  return `<a class="case-card${accent(file)}" href="${href(file)}">${cover(file)}
    <div class="card-copy"><div class="eyebrow card-tag"><span>FILE ${file.number}</span><span>${solved ? 'SOLVED' : count ? count + '/' + file.evidence.length + ' INSPECTED' : file.subject}</span></div>
    <h3>${file.title} ${arrow}</h3><div class="card-place">${file.location} <span>·</span> ${file.period}</div></div></a>`;
}

function home() {
  const featured = cases[0]!;
  const recent = cases.find(file => file.id === store.progress.lastCase);
  const completed = complete();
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
    <div class="method-notes"><p>Institutional accounts are compared against contemporaneous records where possible. Parallel releases that repeat the same account are treated as related evidence. Conflicting dates stay attributed to their original source.</p><p>Diagrams and ledger displays are editorial reconstructions. The Greenland tools separate a filtered EarthScope excerpt and published station factors from the model waveform, spectrum and audio. The cover illustrations for files 001, 002, 003 and 005 are AI-assisted and carry no evidentiary weight.</p>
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
  const entry = workFor(store.progress,file);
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
  const entry = workFor(store.progress,file);
  const listeners: (() => void)[] = [];
  let active = true;
  cleanup = () => {
    active = false;
    listeners.forEach(dispose => dispose());
  };
  root.querySelectorAll<HTMLDetailsElement>('[data-evidence]').forEach(panel => {
    const host = panel.querySelector<HTMLElement>('[data-tool]');
    const instrument = host && toolMount(loadTools, () => panel.open,
      ({mountTool}) => {
        host.replaceChildren();
        return mountTool(host, file, panel);
      }, () => {
        host.innerHTML = '<p class="tool-caption" role="status">This instrument could not load.</p><button class="button secondary" type="button" data-tool-retry>Retry instrument</button>';
        const retry = host.querySelector('button')!;
        retry.onclick = async () => {
          const hadFocus = document.activeElement === retry;
          retry.disabled = true;
          await instrument?.open();
          if (hadFocus && active && panel.open && document.activeElement === document.body) {
            (host.querySelector<HTMLButtonElement>('[data-tool-retry]') ??
              panel.querySelector('summary'))?.focus({preventScroll:true});
          }
        };
      });
    if (instrument) listeners.push(instrument.close);
    function inspect() {
      if (!panel.open || !active) return;
      if (inspectEvidence(file, entry, Number(panel.dataset.evidence))) {
        const seen = panel.querySelector('.seen');
        const count = root.querySelector('#seen-count');
        if (seen) seen.textContent = 'Inspected';
        if (count) count.textContent = entry.seen.length + ' / ' + file.evidence.length + ' inspected';
        store.save();
        refreshStorageNotice();
      }
      void instrument?.open();
    }
    panel.addEventListener('toggle', inspect);
    if (panel.open) inspect();
  });
  const result = root.querySelector<HTMLElement>('#verdict-result');
  root.querySelector<HTMLFormElement>('#verdict-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const verdict = submitVerdict(file, entry, new FormData(form).get('hypothesis'));
    if (!result || !verdict) return;
    if (!verdict.correct) {
      result.innerHTML = `<p class="feedback" data-correct="false"><strong>Reopen the file.</strong> ${verdict.feedback}</p>${entry.solved ? resolution(file) : ''}`;
      return;
    }
    if (verdict.newlySolved) store.save();
    refreshStorageNotice();
    const status = root.querySelector<HTMLAnchorElement>('.archive-status');
    if (status) {
      status.innerHTML = solvedCount(store.progress) + ' / ' + cases.length + ' <span>solved</span>';
      if (complete()) status.href = '#/complete';
    }
    result.innerHTML = `<p class="feedback" data-correct="true"><strong>Verdict supported.</strong> ${verdict.feedback}</p>${resolution(file)}
      ${complete() ? '<a href="#/complete" class="button light">Read the closing report →</a>' : ''}`;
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

function render(focus = false, remember = true) {
  cleanup?.();
  cleanup = undefined;
  const route = location.hash.slice(1) || '/';
  const file = cases.find(item => route === '/case/' + item.id);
  if (file) {
    if (remember && store.progress.lastCase !== file.id) {
      store.progress.lastCase = file.id;
      store.save();
    }
    root.innerHTML = casePage(file);
    bindCase(file);
  } else if (route === '/sources') {
    root.innerHTML = sourcesPage();
  } else if (route === '/complete' && complete()) {
    root.innerHTML = completion();
  } else {
    root.innerHTML = home();
  }
  document.title = file ? file.title + ' — The Public Files' : 'The Public Files — An archive of real mysteries';
  bindStorageControls();
  refreshStorageNotice();
  if (focus) {
    window.scrollTo(0, 0);
    root.querySelector<HTMLElement>('#content')?.focus({preventScroll:true});
  }
}

document.querySelector('.skip')?.addEventListener('click', event => {
  event.preventDefault();
  root.querySelector<HTMLElement>('#content')?.focus();
});
window.addEventListener('storage', event => {
  if (event.key !== progressKey && event.key !== null) return;
  try {
    if (event.storageArea !== localStorage) return;
  } catch {
    return;
  }
  store.observeExternalChange();
  refreshStorageNotice();
});
window.addEventListener('pagehide', () => { cleanup?.(); });
window.addEventListener('pageshow', event => { if (event.persisted) render(false, false); });
window.addEventListener('hashchange', () => render(true));
render();
