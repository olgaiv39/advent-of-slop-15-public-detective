import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cases } from '../src/cases.ts';
import { sources } from '../src/sources.ts';
import { canCloseArchive, inspectEvidence, solvedCount, submitVerdict, workFor } from '../src/investigation.ts';

const expected = JSON.parse(readFileSync(new URL('./authored-contract.json', import.meta.url)));
const evidence = [0,1,2,3];
const perms = values => values.length ? values.flatMap((item,i) =>
  perms(values.filter((_,index) => index !== i)).map(rest => [item,...rest])) : [[]];

test('the authored roster, exhibits, reference identities and explanations match the independent contract', () => {
  assert.deepEqual(cases.map(file => file.id), Object.keys(expected));
  assert.equal(Object.keys(sources).length, 29);
  assert.equal(new Set(Object.values(sources).map(source => new URL(source.url).href)).size, 29);
  const toolIds = new Set();
  for (const file of cases) {
    const contract = expected[file.id];
    assert.equal(file.answer, contract.answer);
    assert.deepEqual(file.evidence.map(item => [item.title,item.tool ?? null,item.refs]), contract.evidence);
    assert.equal(new Set(file.refs).size, file.refs.length);
    assert.equal(new Set(file.evidence.map(item => item.title)).size, 4);
    assert(file.refs.every(id => Object.hasOwn(sources,id)));
    assert([...file.timelineRefs,...file.evidence.flatMap(item => item.refs)].every(id => file.refs.includes(id)));
    for (const item of file.evidence) {
      if (item.tool) toolIds.add(item.tool);
    }
    assert.equal(file.options.length, contract.options.length);
    for (const [index, option] of file.options.entries()) {
      assert(option.label.includes(contract.options[index]));
      assert(option.feedback.includes(contract.feedback[index]));
    }
  }
  assert.equal(toolIds.size, 13);
});

test('all 80 evidence subsets and 240 selections preserve the authored verdict contract', () => {
  let total = 0;
  for (const file of cases) {
    for (let mask=0;mask<16;mask+=1) {
      for (let choice=0;choice<3;choice+=1) {
        const progress = {work:{}};
        const entry = workFor(progress,file);
        const subset = evidence.filter(index => mask & (1 << index));
        for (const index of subset) inspectEvidence(file,entry,index);
        const verdict = submitVerdict(file,entry,String(choice));
        const correct = choice === expected[file.id].answer;
        assert.equal(verdict.correct,correct);
        assert.equal(verdict.newlySolved,correct);
        assert(verdict.feedback.includes(expected[file.id].feedback[choice]));
        assert.deepEqual(entry.seen,subset);
        assert.deepEqual(Object.keys(progress.work),[file.id]);
        assert.equal(solvedCount(progress),Number(correct));
        assert.equal(canCloseArchive(progress),false);
        total += 1;
      }
    }
  }
  assert.equal(total,240);
});

test('all 120 evidence orders remain idempotent and all 120 case orders require five distinct solves', () => {
  for (const file of cases) for (const visits of perms(evidence)) {
    const entry = workFor({work:{}},file);
    for (const index of visits) {
      assert(inspectEvidence(file,entry,index));
      assert.equal(inspectEvidence(file,entry,index),false);
    }
    assert.deepEqual(entry.seen,visits);
    assert.equal(entry.last,visits.at(-1));
  }
  for (const order of perms(cases)) {
    const progress = {work:{}};
    for (const [index,file] of order.entries()) {
      const entry = workFor(progress,file);
      const right = String(expected[file.id].answer);
      const wrong = String((expected[file.id].answer + 1) % 3);
      assert.equal(submitVerdict(file,entry,wrong).correct,false);
      assert.equal(submitVerdict(file,entry,right).newlySolved,true);
      assert.equal(submitVerdict(file,workFor(progress,file),right).newlySolved,false);
      assert.equal(submitVerdict(file,entry,wrong).correct,false);
      assert.equal(entry.solved,true);
      assert.equal(solvedCount(progress),index+1);
      assert.equal(canCloseArchive(progress),index===4);
    }
  }
});

test('missing, aliased or unsupported choices and evidence cannot affect progress', () => {
  const file = cases[0];
  const entry = workFor({work:{}},file);
  for (const value of [null,undefined,'',' 1','0x1','1e0','1.0','-1','3',1,{},true]) {
    assert.equal(submitVerdict(file,entry,value),undefined);
  }
  for (const value of [NaN,Infinity,-1,1.5,4,'0',null]) assert.equal(inspectEvidence(file,entry,value),false);
  assert.deepEqual(entry,{seen:[],solved:false,last:-1});
});
