import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { bfoRecordedSeries } from '../src/bfo.ts';
import { attenuation, fixedSpectrum, frequencyHz, normalizedSpectrum, palaceRotation,
  periodSeconds, sonificationHz, spectrumFrequencies, spectrumSamples, waveform, windowSeconds } from '../src/signal.ts';

const near = (a,b,tolerance) => assert.ok(Math.abs(a-b) <= tolerance, `${a} vs ${b} (±${tolerance})`);
const peak = values => Math.max(...values);

test('authored units, trace sample count and fixed-axis geometry agree with reference values', () => {
  near(frequencyHz * 1000,10.88,1e-12);
  near(periodSeconds,91.91176470588235,1e-10);
  near(sonificationHz,178.25792,1e-9);
  assert.equal(windowSeconds,600);
  assert.equal(spectrumSamples,300);
  const points = waveform(0);
  assert.equal(points.length,360);
  assert.equal(points[0],0);
  near(points[1],0.11400405557356723,1e-13);
  assert.deepEqual([0,37,74].map(palaceRotation),[74,37,0]);
});

test('the fixed spectrum tracks attenuation and the normalized spectrum preserves frequency structure', () => {
  const recordedAttenuations = [[0,1],[4.5,0.15335496684492847],[9,0.023517745856009107]];
  assert.equal(spectrumFrequencies.length,140);
  assert.equal(spectrumFrequencies[0],0);
  assert.equal(spectrumFrequencies.at(-1),0.020);
  for (const [day,envelope] of recordedAttenuations) {
    near(attenuation(day),envelope,1e-14);
    const values = fixedSpectrum(day);
    const unit = fixedSpectrum(day,1);
    const maximum = peak(values);
    // Compare each day with an independent unit-amplitude reference and bound
    // the small off-bin/window phase loss observed in the Phase 23 oracle.
    near(maximum,envelope,0.001 * envelope);
    near(maximum / peak(unit),envelope,1e-14);
    const normalized = normalizedSpectrum(values);
    assert.equal(peak(normalized),1);
    const index = values.indexOf(maximum);
    assert.equal(normalized.indexOf(1),index);
    assert(normalized.every((value,i) => Math.abs(value * maximum - values[i]) <= 3e-16));
    near(spectrumFrequencies[index],0.01088,0.020 / (2 * 139));
  }
  const quarter = fixedSpectrum(4.5,0.25), one = fixedSpectrum(4.5,1);
  near(peak(quarter),peak(one)/4,1e-14);
  assert.deepEqual(normalizedSpectrum([0,1e-18,1e-22]),[0,0,0]);
  assert(fixedSpectrum(0,0).every(value => value === 0));
});

test('all 301 five-decimal EarthScope display values retain the independent baseline hash', () => {
  assert.equal(bfoRecordedSeries.length,301);
  const text = bfoRecordedSeries.map(value => value.toFixed(5)).join(',');
  assert.equal(createHash('sha256').update(text).digest('hex'),'40f626230605590a9683fe77d844cce2a5620beb33308b7a27e3c41cdc51bd1c');
});
