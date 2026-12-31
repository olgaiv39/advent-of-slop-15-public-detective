export const frequencyHz = 0.01088;
export const periodSeconds = 1 / frequencyHz;
export const sonificationMultiplier = 16384;
export const sonificationHz = frequencyHz * sonificationMultiplier;
export const windowSeconds = 600;
export const spectrumSamples = 300;
export const spectrumBins = 140;
export const spectrumLimitHz = 0.020;
const daySeconds = 86400;

export const attenuation = (day: number) => Math.exp(-day / 2.4);
export const samples = (size: number, at: (fraction: number) => number) =>
  Array.from({length:size}, (_,i) => at(i / (size - 1)));

export function waveform(day: number) {
  const scale = attenuation(day);
  return samples(360, x => scale * sinusoid(day, x));
}

function sinusoid(day: number, fraction: number) {
  return Math.sin(2 * Math.PI * frequencyHz * (day * daySeconds + windowSeconds * fraction));
}

const hann = samples(spectrumSamples, x => 0.5 - 0.5 * Math.cos(2 * Math.PI * x));
// Window gain maps the magnitude of an on-bin unit sine to approximately one.
const reference = hann.reduce((sum, weight) => sum + weight, 0) / 2;
export const spectrumFrequencies = samples(spectrumBins, x => x * spectrumLimitHz);

export function fixedSpectrum(day: number, amplitude = attenuation(day)): number[] {
  const window = hann.map((weight, i) => amplitude * weight * sinusoid(day, i / (spectrumSamples - 1)));
  return spectrumFrequencies.map(frequency => {
    const step = 2 * Math.PI * frequency * windowSeconds / (spectrumSamples - 1);
    let real = 0;
    let imaginary = 0;
    window.forEach((value, i) => {
      real += value * Math.cos(step * i);
      imaginary += value * Math.sin(step * i);
    });
    return Math.hypot(real,imaginary) / reference;
  });
}

export function normalizedSpectrum(magnitudes: readonly number[]): number[] {
  const peak = Math.max(0, ...magnitudes);
  // Ignore roundoff-scale peaks relative to the fixed unit-amplitude reference.
  return magnitudes.map(value => peak > 32 * Number.EPSILON ? value / peak : 0);
}

export function palaceRotation(sliderDegrees: number): number {
  return 74 - sliderDegrees;
}
