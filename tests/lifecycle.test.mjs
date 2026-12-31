import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSonification } from '../src/sonification.ts';
import { retryableModule, toolMount } from '../src/tool-loader.ts';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((ok,fail) => {resolve=ok;reject=fail;});
  return {promise,resolve,reject};
}

test('rejected module requests clear the shared promise and a subsequent attempt is shared', async () => {
  const block = deferred();
  const calls = [];
  const load = retryableModule(attempt => {
    calls.push(attempt);
    return attempt === 0 ? block.promise : Promise.resolve('module');
  });
  const first = load();
  assert.equal(first,load());
  block.reject(Error('offline'));
  await assert.rejects(first,/offline/);
  const retry = load();
  assert(retry !== first,'a rejected request must not be reused');
  assert.equal(retry,load());
  assert.equal(await retry,'module');
  assert.deepEqual(calls,[0,1]);
});

test('one tool mount retries initialization and a detached host never mounts or publishes an error', async () => {
  let visible = true;
  let mounts = 0;
  let errors = 0;
  let disposed = 0;
  const tool = toolMount(async () => 'module', () => visible, value => {
    assert.equal(value,'module');
    mounts += 1;
    if (mounts === 1) throw Error('Synchronous initialization failure');
    return () => {disposed += 1;};
  }, () => {errors += 1;});
  await tool.open();
  assert.equal(errors,1);
  await Promise.all([tool.open(),tool.open()]);
  assert.equal(mounts,2);
  visible = false;
  await tool.open();
  tool.close();
  tool.close();
  assert.equal(disposed,1);

  const first = deferred();
  const stale = toolMount(() => first.promise, () => true,
    () => { assert.fail('detached tool mounted'); }, () => { assert.fail('detached error became visible'); });
  const waiting = stale.open();
  stale.close();
  first.resolve();
  await waiting;

  const again = deferred();
  let resumed = 0;
  const reused = toolMount(() => again.promise, () => visible, () => { resumed += 1; }, assert.fail);
  visible = true;
  const opening = reused.open();
  visible = false;
  again.resolve();
  await opening;
  assert.equal(resumed,0);
  visible = true;
  await reused.open();
  assert.equal(resumed,1);
});

function audioContext(resume = Promise.resolve()) {
  const schedule = [];
  const tone = {
    frequency:{value:0}, start() { schedule.push(['begin']); },
    stop(time) { schedule.push(['stop',time]); },
    connect(node) { return node; }, disconnect() {schedule.push(['disconnect tone']);},
  };
  const gain = {
    gain:{
      setValueAtTime(...args) {schedule.push(['set',...args]);},
      linearRampToValueAtTime(...args) {schedule.push(['ramp',...args]);},
      setTargetAtTime(...args) {schedule.push(['target',...args]);},
    },
    connect() {}, disconnect() {schedule.push(['disconnect gain']);},
  };
  return {
    state:'suspended', currentTime:10, destination:{},
    async resume() {await resume; if (this.state !== 'closed') this.state = 'running';},
    async close() {this.state='closed';}, createOscillator() {return tone;}, createGain() {return gain;},
    tone,schedule,
  };
}

test('obsolete resume rejection and completion cannot affect the current oscillator', async () => {
  const held = deferred();
  const stale = audioContext(held.promise);
  const active = audioContext();
  const contexts = [stale,active];
  const states = [];
  const audio = createSonification(() => contexts.shift(), state => states.push(state));
  const pending = audio.toggle(4.5);
  assert.equal(states.at(-1),'starting');
  await audio.toggle(4.5);
  assert.equal(stale.state,'closed');
  await audio.toggle(4.5);
  held.reject(Error('obsolete resume rejection'));
  await pending;
  assert.equal(active.state,'running');
  assert.equal(states.at(-1),'playing');
  assert.equal(active.tone.frequency.value,178.25792);
  const [set,ramp,target,start,stop] = active.schedule;
  assert.deepEqual(set,['set',0,10]);
  assert.equal(ramp[0],'ramp');
  assert(Math.abs(ramp[1]-0.008434523176471066) < 1e-14);
  assert.equal(ramp[2],10.18);
  assert.deepEqual(target,['target',0,13,0.15]);
  assert.deepEqual(start,['begin']);
  assert.deepEqual(stop,['stop',13.8]);

  const finish = active.tone.onended;
  finish();
  assert.equal(active.state,'closed');
  assert.equal(states.at(-1),'off');
  assert(active.schedule.some(row => row[0] === 'disconnect tone'));
  assert(active.schedule.some(row => row[0] === 'disconnect gain'));
});

test('opt-in audio handles unavailable contexts, current rejection and interrupted startup', async () => {
  const states = [];
  const report = state => states.push(state);
  const unavailable = createSonification(() => {throw Error('disabled');},report);
  await unavailable.toggle(0);
  assert.deepEqual(states,['unavailable']);
  const denied = audioContext(Promise.reject(Error('denied')));
  await createSonification(() => denied,report).toggle(0);
  assert.equal(states.at(-1),'unavailable');
  assert.equal(denied.state,'closed');
  const held = deferred();
  const paused = audioContext(held.promise);
  const audio = createSonification(() => paused,report);
  const start = audio.toggle(0);
  audio.stop();
  held.resolve();
  await start;
  assert.equal(states.at(-1),'off');
  assert.equal(paused.schedule.length,0);
  assert.equal(paused.state,'closed');
});

test('closing a disclosure before the queued toggle prevents activation and rejection feedback', async () => {
  for (const denied of [false,true]) {
    const held = deferred();
    const context = audioContext(held.promise);
    const states = [];
    let visible = true;
    const audio = createSonification(() => context, state => states.push(state), () => visible);
    const pending = audio.toggle(0);
    visible = false;
    if (denied) held.reject(Error('resume denied in hidden panel'));
    else held.resolve();
    await pending;
    assert.equal(context.schedule.length,0);
    assert.equal(context.state,'closed');
    assert.deepEqual(states,['starting','off']);
  }
});
