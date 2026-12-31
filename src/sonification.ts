import { attenuation, sonificationHz } from './signal.ts';

type AudioState = 'off' | 'starting' | 'playing' | 'unavailable';
type Request = { context: AudioContext; tone?: OscillatorNode; volume?: GainNode };

export function createSonification(openContext: () => AudioContext, report: (state: AudioState) => void,
  canPlay = () => true) {
  let active: Request | undefined;

  function stop(state: AudioState = 'off') {
    const request = active;
    active = undefined;
    if (request?.tone) {
      request.tone.onended = null;
      // Cleanup also runs when a partially configured tone has never started.
      try { request.tone.stop(); } catch { /* No running oscillator. */ }
      request.tone.disconnect();
    }
    request?.volume?.disconnect();
    if (request && request.context.state !== 'closed') void request.context.close().catch(() => undefined);
    report(state);
  }

  return {
    stop: () => stop(),
    async toggle(day: number) {
      if (active) {
        stop();
        return;
      }
      if (!canPlay()) return;
      let request: Request;
      try {
        request = {context:openContext()};
      } catch {
        report('unavailable');
        return;
      }
      active = request;
      report('starting');
      try {
        const {context} = request;
        await context.resume();
        if (active !== request) return;
        // A disclosure can close before its queued toggle event reaches stop().
        if (!canPlay()) {
          stop();
          return;
        }
        const tone = request.tone = context.createOscillator();
        const volume = request.volume = context.createGain();
        const start = context.currentTime;
        tone.type = 'sine';
        tone.frequency.value = sonificationHz;
        volume.gain.setValueAtTime(0,start);
        volume.gain.linearRampToValueAtTime(0.055 * attenuation(day), start + 0.18);
        volume.gain.setTargetAtTime(0, start + 3, 0.15);
        tone.connect(volume).connect(context.destination);
        tone.onended = () => {
          if (active !== request) return;
          stop();
        };
        tone.start();
        tone.stop(start + 3.8);
        report('playing');
      } catch {
        if (active === request) stop(canPlay() ? 'unavailable' : 'off');
      }
    },
  };
}
