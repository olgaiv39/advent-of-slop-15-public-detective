import { cases } from './cases.ts';
import { evidenceIndex, type Progress } from './investigation.ts';

export const progressKey = 'the-public-files-progress-v1';

type Bytes = string | null;
type Decoded = { kind: 'ready' | 'damaged' | 'future'; progress: Progress };
type Notice = 'ready' | 'damaged' | 'future' | 'unreadable' | 'unsaved' | 'conflict';
export type StoredProgressReview = Decoded & { raw: Bytes; revision: number };
type ProgressIO = { read: () => Bytes; write: (raw: string) => void };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function decodeProgress(raw: Bytes): Decoded {
  const progress: Progress = {work:{}};
  if (raw === null) return {kind:'ready', progress};

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {kind:'damaged', progress};
  }
  if (!object(data)) return {kind:'damaged', progress};
  if ('version' in data && data.version !== 1) return {kind:'future', progress};

  let damaged = Object.keys(data).some(key => !['lastCase','work','version'].includes(key));
  const lastCase = cases.find(file => file.id === data.lastCase);
  if (lastCase) progress.lastCase = lastCase.id;
  else if ('lastCase' in data) damaged = true;

  if (!('work' in data)) return {kind:damaged ? 'damaged' : 'ready', progress};
  if (!object(data.work)) return {kind:'damaged', progress};
  for (const [id, value] of Object.entries(data.work)) {
    const file = cases.find(file => file.id === id);
    if (!file || !object(value) || !Array.isArray(value.seen)) {
      damaged = true;
      continue;
    }
    const seen = [...new Set(value.seen.filter(index => evidenceIndex(file,index)))];
    const last = seen.find(index => index === value.last) ?? -1;
    if (seen.length !== value.seen.length ||
        (value.solved !== undefined && typeof value.solved !== 'boolean') ||
        (value.last !== undefined && value.last !== -1 && last !== value.last) ||
        Object.keys(value).some(key => !['seen','solved','last'].includes(key))) damaged = true;
    progress.work[id] = {seen, solved:value.solved === true, last};
  }
  return {kind:damaged ? 'damaged' : 'ready', progress};
}

export function createProgressStore(io: ProgressIO) {
  let progress: Progress = {work:{}};
  let trusted: Bytes | undefined;
  let notice: Notice = 'unreadable';
  let revision = 0;
  let blocked = true;

  function read(): StoredProgressReview | undefined {
    try {
      const raw = io.read();
      return {raw, revision, ...decodeProgress(raw)};
    } catch {
      return undefined;
    }
  }

  function adopt(review: StoredProgressReview) {
    progress = review.progress;
    trusted = review.raw;
    blocked = review.kind !== 'ready';
    notice = review.kind;
    revision += 1;
  }

  const initial = read();
  if (initial) adopt(initial);

  // The byte comparison and the write are synchronous but localStorage does not
  // provide an atomic compare-and-set across all browser processes or older tabs.
  function write(next: Progress, expected: Bytes) {
    try {
      if (io.read() !== expected) {
        changedElsewhere();
        return false;
      }
    } catch {
      notice = 'unreadable';
      return false;
    }
    try {
      const raw = JSON.stringify(next);
      if (raw !== expected) io.write(raw);
      trusted = raw;
      progress = next;
      blocked = false;
      notice = 'ready';
      revision += 1;
      return true;
    } catch {
      notice = 'unsaved';
      return false;
    }
  }

  function changedElsewhere() {
    blocked = true;
    notice = 'conflict';
    revision += 1;
  }

  function verifyReview(review: StoredProgressReview) {
    if (review.revision !== revision) return false;
    const current = read();
    if (!current) {
      notice = 'unreadable';
      return false;
    }
    if (current.raw !== review.raw) {
      changedElsewhere();
      return false;
    }
    return true;
  }

  return {
    get progress() { return progress; },
    get notice() { return notice; },
    get canRetry() { return !blocked && trusted !== undefined; },
    save() {
      if (blocked || trusted === undefined) return false;
      return write(progress, trusted);
    },
    observeExternalChange() { changedElsewhere(); },
    review() {
      const snapshot = read();
      if (!snapshot) notice = 'unreadable';
      return snapshot;
    },
    load(review: StoredProgressReview) {
      if (!canLoadReviewed(review) || !verifyReview(review)) return false;
      adopt(review);
      return true;
    },
    replace(review: StoredProgressReview, next = progress) {
      if (!verifyReview(review)) {
        if (review.revision === revision) revision += 1;
        return false;
      }
      // Preserve current work on a failed replacement and require renewed consent.
      const saved = write(next, review.raw);
      if (!saved) revision += 1;
      return saved;
    },
  };
}

export function canLoadReviewed(review: StoredProgressReview): boolean {
  return review.kind === 'ready' || (review.kind === 'damaged' &&
    (review.progress.lastCase !== undefined || Object.keys(review.progress.work).length > 0));
}
