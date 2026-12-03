const CUE_SECONDS = { scout: 0.34, guardian: 0.22, striker: 0.42 };
const CUE_SEEDS = { scout: 0x51a7, guardian: 0x7a11, striker: 0x5a71 };

export function synthesizeWeaponCue(role, sampleRate = 48000) {
  if (!Object.hasOwn(CUE_SECONDS, role)) throw new Error('Unknown weapon cue role');
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) {
    throw new Error('Weapon cue sample rate must be between 8kHz and 192kHz');
  }
  const seconds = CUE_SECONDS[role];
  const samples = new Float32Array(Math.round(seconds * sampleRate));
  let seed = CUE_SEEDS[role] >>> 0;
  const random = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) / 0xffffffff) * 2 - 1;
  };
  let peak = 0;

  for (let index = 0; index < samples.length; index++) {
    const time = index / sampleRate;
    const progress = time / seconds;
    let sample = 0;
    if (role === 'scout') {
      const envelope = Math.pow(Math.sin(Math.PI * progress), 1.35);
      const frequency = 520 + 720 * progress;
      sample = (
        Math.sin(2 * Math.PI * frequency * time) * 0.62 +
        Math.sin(2 * Math.PI * frequency * 1.51 * time) * 0.16
      ) * envelope;
    } else if (role === 'guardian') {
      const envelope = Math.exp(-time * 29);
      const body = Math.sin(2 * Math.PI * (104 - 28 * progress) * time);
      sample = (random() * 0.48 + body * 0.42) * envelope;
    } else {
      const envelope = Math.pow(Math.sin(Math.PI * progress), 1.05);
      const frequency = 640 - 430 * progress;
      const transient = random() * 0.22 * Math.exp(-time * 17);
      sample = (
        Math.sin(2 * Math.PI * frequency * time) * 0.56 + transient
      ) * envelope;
    }
    samples[index] = sample;
    peak = Math.max(peak, Math.abs(sample));
  }

  const scale = peak > 0.62 ? 0.62 / peak : 1;
  if (scale !== 1) {
    for (let index = 0; index < samples.length; index++) samples[index] *= scale;
  }
  return samples;
}

/**
 * Optional local-practice SFX only. No samples or music are loaded. The three
 * cues are deterministic synthesized buffers; playback requires an explicit
 * user opt-in and is suspended/stopped when the page is hidden.
 */
export function createWeaponAudio() {
  let context = null;
  let masterGain = null;
  let effectsGain = null;
  let enabled = false;
  const activeSources = [];

  function stopActive() {
    for (const source of activeSources.splice(0)) {
      try { source.stop(); } catch { /* already ended */ }
    }
  }

  function ensureContext() {
    if (context) return true;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return false;
    context = new AudioContextConstructor();
    masterGain = context.createGain();
    masterGain.gain.value = 0.32;
    effectsGain = context.createGain();
    effectsGain.gain.value = 0.82;
    effectsGain.connect(masterGain);
    masterGain.connect(context.destination);
    return true;
  }

  function setEnabled(next) {
    if (!next) {
      enabled = false;
      stopActive();
      if (context?.state === 'running') void context.suspend().catch(() => {});
      return false;
    }
    if (!ensureContext()) return false;
    enabled = true;
    if (context.state === 'suspended') void context.resume().catch(() => {});
    return true;
  }

  function play(role) {
    if (!enabled || !context || !effectsGain) return false;
    if (context.state !== 'running') {
      if (context.state === 'suspended') void context.resume().catch(() => {});
      return false;
    }
    const samples = synthesizeWeaponCue(role, context.sampleRate);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    const cueGain = context.createGain();
    source.buffer = buffer;
    cueGain.gain.value = 0.9;
    source.connect(cueGain);
    cueGain.connect(effectsGain);

    if (activeSources.length >= 4) {
      const oldest = activeSources.shift();
      try { oldest.stop(); } catch { /* already ended */ }
    }
    activeSources.push(source);
    source.onended = () => {
      const index = activeSources.indexOf(source);
      if (index >= 0) activeSources.splice(index, 1);
      source.disconnect();
      cueGain.disconnect();
    };
    source.start();
    return true;
  }

  function handleVisibility() {
    if (!context || !enabled) return;
    if (document.visibilityState === 'hidden') {
      stopActive();
      if (context.state === 'running') void context.suspend().catch(() => {});
    } else if (context.state === 'suspended') {
      void context.resume().catch(() => {});
    }
  }

  function dispose() {
    enabled = false;
    stopActive();
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('pagehide', dispose);
    if (context && context.state !== 'closed') void context.close().catch(() => {});
    context = null;
  }

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', dispose, { once: true });
  return {
    isEnabled: () => enabled,
    setEnabled,
    play,
    dispose
  };
}
