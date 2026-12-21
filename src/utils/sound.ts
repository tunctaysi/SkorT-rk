let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    // Pink-ish warm crowd noise
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.9;
    }
  }
  return buffer;
}

/**
 * Plays a short double radar alert when a match enters "GOL POZİSYONU !"
 */
export function playDangerAlertSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  for (let i = 0; i < 2; i += 1) {
    const start = now + i * 0.19;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, start);
    osc.frequency.exponentialRampToValueAtTime(880, start + 0.11);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.16);
  }
}

/**
 * Synthesizes a realistic stadium crowd cheer / "YEAAAHH!" roar when a goal is scored.
 * Layers multiple formant-filtered noise bands shifting from /e/ to /æ/ to /a/ vowel energy
 * plus deep stadium rumble and vocal cheer harmonics.
 */
export function playGoalScoredSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const duration = 3.2;
  const now = ctx.currentTime;
  const noiseBuffer = createNoiseBuffer(ctx, duration);

  // Master compressor to make the crowd roar full and warm without clipping
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(4, now);
  compressor.attack.setValueAtTime(0.01, now);
  compressor.release.setValueAtTime(0.25, now);
  compressor.connect(ctx.destination);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.exponentialRampToValueAtTime(0.65, now + 0.16);
  masterGain.gain.setValueAtTime(0.68, now + 0.65);
  masterGain.gain.exponentialRampToValueAtTime(0.42, now + 1.85);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  masterGain.connect(compressor);

  // Layer 1: Low-mid stadium roar body
  const bodySrc = ctx.createBufferSource();
  bodySrc.buffer = noiseBuffer;
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = 'lowpass';
  bodyFilter.frequency.setValueAtTime(320, now);
  bodyFilter.frequency.exponentialRampToValueAtTime(980, now + 0.35);
  bodyFilter.frequency.exponentialRampToValueAtTime(520, now + duration);
  const bodyGain = ctx.createGain();
  bodyGain.gain.value = 0.72;
  bodySrc.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(masterGain);
  bodySrc.start(now);

  // Layer 2: Formant F1 ("Y-E-A-A-A-H" vowel sweep: 520Hz -> 820Hz -> 700Hz)
  const f1Src = ctx.createBufferSource();
  f1Src.buffer = noiseBuffer;
  const f1 = ctx.createBiquadFilter();
  f1.type = 'bandpass';
  f1.Q.value = 3.2;
  f1.frequency.setValueAtTime(480, now);
  f1.frequency.exponentialRampToValueAtTime(860, now + 0.32);
  f1.frequency.setValueAtTime(780, now + 1.1);
  f1.frequency.exponentialRampToValueAtTime(620, now + duration);
  const f1Gain = ctx.createGain();
  f1Gain.gain.value = 0.95;
  f1Src.connect(f1);
  f1.connect(f1Gain);
  f1Gain.connect(masterGain);
  f1Src.start(now);

  // Layer 3: Formant F2 ("E -> A -> H" bright shouting presence: 2100Hz -> 1480Hz -> 1250Hz)
  const f2Src = ctx.createBufferSource();
  f2Src.buffer = noiseBuffer;
  const f2 = ctx.createBiquadFilter();
  f2.type = 'bandpass';
  f2.Q.value = 3.8;
  f2.frequency.setValueAtTime(2200, now);
  f2.frequency.exponentialRampToValueAtTime(1520, now + 0.38);
  f2.frequency.exponentialRampToValueAtTime(1180, now + duration);
  const f2Gain = ctx.createGain();
  f2Gain.gain.value = 0.65;
  f2Src.connect(f2);
  f2.connect(f2Gain);
  f2Gain.connect(masterGain);
  f2Src.start(now);

  // Layer 4: High cheering sizzle (excited hands & upper vocal harmonics)
  const hiSrc = ctx.createBufferSource();
  hiSrc.buffer = noiseBuffer;
  const hiFilter = ctx.createBiquadFilter();
  hiFilter.type = 'bandpass';
  hiFilter.Q.value = 1.6;
  hiFilter.frequency.setValueAtTime(2800, now);
  hiFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.45);
  hiFilter.frequency.exponentialRampToValueAtTime(2100, now + duration);
  const hiGain = ctx.createGain();
  hiGain.gain.value = 0.28;
  hiSrc.connect(hiFilter);
  hiFilter.connect(hiGain);
  hiGain.connect(masterGain);
  hiSrc.start(now);

  // Layer 5: Multiple slightly detuned vocal crowd swells for realistic chorus shout
  const voices = [148, 176, 212, 248, 294];
  voices.forEach((baseFreq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
    const jitter = 1 + (i - 2) * 0.015;
    osc.frequency.setValueAtTime(baseFreq * 0.88 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18 * jitter, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96 * jitter, now + 1.9);

    const vFilter = ctx.createBiquadFilter();
    vFilter.type = 'bandpass';
    vFilter.Q.value = 4.2;
    vFilter.frequency.setValueAtTime(720 + i * 190, now);
    vFilter.frequency.exponentialRampToValueAtTime(980 + i * 150, now + 0.35);
    vFilter.frequency.exponentialRampToValueAtTime(640 + i * 120, now + 2.2);

    const vGain = ctx.createGain();
    vGain.gain.setValueAtTime(0.001, now);
    vGain.gain.exponentialRampToValueAtTime(0.045, now + 0.18 + i * 0.02);
    vGain.gain.exponentialRampToValueAtTime(0.001, now + 2.25);

    osc.connect(vFilter);
    vFilter.connect(vGain);
    vGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 2.3);
  });
}
