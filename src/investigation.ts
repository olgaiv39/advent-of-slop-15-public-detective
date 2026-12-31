import { cases, type CaseFile } from './cases.ts';

export type EvidenceIndex = number;
export type RecordOfWork = { seen: EvidenceIndex[]; solved: boolean; last: EvidenceIndex | -1 };
export type Progress = { lastCase?: CaseFile['id']; work: Partial<Record<CaseFile['id'], RecordOfWork>> };

export function evidenceIndex(file: CaseFile, value: unknown): value is EvidenceIndex {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < file.evidence.length;
}

export function workFor(progress: Progress, file: CaseFile): RecordOfWork {
  return progress.work[file.id] ??= {seen: [], solved: false, last: -1};
}

export function inspectEvidence(file: CaseFile, entry: RecordOfWork, index: unknown): boolean {
  if (!evidenceIndex(file, index)) return false;
  const alreadySeen = entry.seen.includes(index);
  const changed = !alreadySeen || entry.last !== index;
  if (!alreadySeen) entry.seen.push(index);
  entry.last = index;
  return changed;
}

export function submitVerdict(file: CaseFile, entry: RecordOfWork, choice: unknown) {
  const index = file.options.findIndex((_, index) => String(index) === choice);
  const option = file.options[index];
  if (!option) return;
  const correct = index === file.answer;
  const newlySolved = correct && !entry.solved;
  if (newlySolved) entry.solved = true;
  return {correct, newlySolved, feedback: option.feedback};
}

export function solvedCount(progress: Progress): number {
  return cases.filter(file => progress.work[file.id]?.solved === true).length;
}

export function canCloseArchive(progress: Progress): boolean {
  return solvedCount(progress) === cases.length;
}
