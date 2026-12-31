import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cases } from '../src/cases.ts';
import { canCloseArchive, inspectEvidence, submitVerdict, workFor } from '../src/investigation.ts';
import { canLoadReviewed, createProgressStore, decodeProgress } from '../src/progress.ts';

const id = 'inventory-1192';
const otherId = 'the-palace';
const saved = JSON.stringify({lastCase:id,work:{[id]:{seen:[2],solved:true,last:2}}});
function fixture(start = null) {
  let bytes = start;
  let unreadable = false;
  let unwritable = false;
  let writes = 0;
  return {
    io:{
      read() { if (unreadable) throw Error('read blocked'); return bytes; },
      write(next) { if (unwritable) throw Error('write blocked'); bytes = next; writes += 1; },
    },
    get bytes() { return bytes; },
    get writes() { return writes; },
    readFailure(value) { unreadable = value; },
    writeFailure(value) { unwritable = value; },
    external(next) { bytes = next; },
  };
}

test('historical empty, partial and finished V1 records retain inspected, last and solved state', () => {
  for (const raw of [null,'{}','{"work":{}}']) assert.equal(decodeProgress(raw).kind,'ready');
  assert.deepEqual(decodeProgress(saved),{kind:'ready',progress:JSON.parse(saved)});
  const full = {lastCase:id,work:Object.fromEntries(cases.map(file => [file.id,{seen:[0,1,2,3],last:3,solved:true}]))};
  const replay = decodeProgress(JSON.stringify(full));
  assert.deepEqual(replay.progress,full);
  assert(canCloseArchive(replay.progress));
});

test('damaged known cases are isolated, unknown formats and their original bytes are protected', () => {
  const damaged = JSON.stringify({lastCase:'unknown',work:{
    [id]:{seen:[2,2,1,-1,6,'1'],solved:true,last:2},
    [otherId]:{seen:[1],solved:'true',last:0},
    'hidden-painting':{seen:'bad',solved:true},
    unrecognized:{seen:[0],solved:true,last:0},
  }});
  const result = decodeProgress(damaged);
  assert.deepEqual(result,{kind:'damaged',progress:{work:{
    [id]:{seen:[2,1],solved:true,last:2}, [otherId]:{seen:[1],solved:false,last:-1},
  }}});
  for (const raw of ['bad JSON','null','[]','{"work":null}',damaged,'{"version":2,"work":{}}','{"futureField":true}']) {
    const memory = fixture(raw);
    const store = createProgressStore(memory.io);
    assert.equal(store.save(),false);
    assert.equal(memory.bytes,raw);
  }
  assert.equal(decodeProgress('{"version":2,"work":{}}').kind,'future');
});

test('a failed startup read never grants write authority and explicit load or replacement revalidates', () => {
  const memory = fixture(saved);
  memory.readFailure(true);
  const store = createProgressStore(memory.io);
  const file = cases[1];
  inspectEvidence(file,workFor(store.progress,file),0);
  assert.equal(store.notice,'unreadable');
  memory.readFailure(false);
  assert.equal(store.save(),false);
  assert.equal(memory.bytes,saved);
  const review = store.review();
  assert(canLoadReviewed(review));
  assert(store.load(review));
  assert.deepEqual(store.progress,JSON.parse(saved));
  assert.equal(store.replace(review),false,'consent cannot be reused');
  assert.equal(memory.writes,0);
});

test('read and write failures retain current edits and allow retry against the unchanged snapshot', () => {
  const memory = fixture(saved);
  const store = createProgressStore(memory.io);
  inspectEvidence(cases[0],workFor(store.progress,cases[0]),0);
  memory.readFailure(true);
  assert.equal(store.save(),false);
  assert.equal(store.notice,'unreadable');
  memory.readFailure(false);
  memory.writeFailure(true);
  assert.equal(store.save(),false);
  assert.equal(store.notice,'unsaved');
  assert(store.canRetry);
  assert.equal(memory.bytes,saved);
  memory.writeFailure(false);
  assert(store.save());
  assert.deepEqual(JSON.parse(memory.bytes).work[id].seen,[2,0]);
});

test('external updates, deletion and observed ABA each invalidate a stale writer and consent', () => {
  const memory = fixture(saved);
  const first = createProgressStore(memory.io);
  const second = createProgressStore(memory.io);
  const file = cases[1];
  assert(submitVerdict(file,workFor(second.progress,file),'2').correct);
  assert(second.save());
  const newer = memory.bytes;
  inspectEvidence(cases[0],workFor(first.progress,cases[0]),1);
  assert.equal(first.save(),false,'fresh read must catch an update before the event');
  assert.equal(first.notice,'conflict');
  assert.equal(memory.bytes,newer);

  const updateReview = first.review();
  memory.external(null);
  assert.equal(first.replace(updateReview),false,'consent was for the newer record, not deletion');
  assert.equal(second.save(),false);
  assert.equal(memory.bytes,null);
  assert.equal(first.notice,'conflict');
  const deletionReview = first.review();
  memory.external(newer);
  first.observeExternalChange();
  memory.external(null);
  first.observeExternalChange();
  assert.equal(first.replace(deletionReview),false,'observed delete/recreate invalidates unchanged bytes');
  assert(first.replace(first.review()), 'only renewed confirmation may replace');
  assert.deepEqual(JSON.parse(memory.bytes).work[id].seen,[2,1]);
});

test('failed replacement and reset require new consent and preserve the current work', () => {
  const memory = fixture(saved);
  const store = createProgressStore(memory.io);
  let review = store.review();
  memory.writeFailure(true);
  assert.equal(store.replace(review,{work:{}}),false);
  assert.deepEqual(store.progress,JSON.parse(saved));
  memory.writeFailure(false);
  assert.equal(store.replace(review,{work:{}}),false);
  review = store.review();
  assert(store.replace(review,{work:{}}));
  assert.equal(memory.bytes,'{"work":{}}');
  assert.deepEqual(store.progress,{work:{}});
});

test('a read failure during confirmed replacement revokes that confirmation', () => {
  const memory = fixture(saved);
  const store = createProgressStore(memory.io);
  const review = store.review();
  memory.readFailure(true);
  assert.equal(store.replace(review,{work:{}}),false);
  assert.equal(store.notice,'unreadable');
  memory.readFailure(false);
  assert.equal(store.replace(review,{work:{}}),false);
  assert.equal(memory.bytes,saved);
  assert(store.replace(store.review(),{work:{}}));
});
