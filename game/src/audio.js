// Every sound in Gobble Dash is synthesised here with WebAudio: no audio files, no network.
// The context is created on the first real key or click (browsers forbid sound before a
// gesture), so screenshot mode stays silent and a plain page load makes no sound at all.
export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;
  let muted = false;

  // A little autumn folk tune in A minor, plucked on a triangle wave. One bar loops.
  const TUNE = [
    [440, 0.22], [523, 0.22], [659, 0.22], [523, 0.22],
    [587, 0.22], [659, 0.22], [587, 0.44], [0, 0.22],
    [440, 0.22], [523, 0.22], [659, 0.22], [880, 0.22],
    [659, 0.22], [587, 0.22], [523, 0.44], [0, 0.22],
  ];

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** Call from any real key or click so sound is allowed from then on. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    if (!context || muted) return;
    try {
      const start = context.currentTime + when;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), start);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + seconds + 0.05);
    } catch {
      // A sound that cannot play is never worth breaking the game over.
    }
  }

  function noise(seconds, volume, lowpass = 1200) {
    if (!context || muted) return;
    try {
      const start = context.currentTime;
      const length = Math.max(1, Math.floor(context.sampleRate * seconds));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = context.createGain();
      gain.gain.value = volume;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(start);
    } catch {
      // Ignore, as above.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    /** The turkey's gobble: three quick pitch wobbles. */
    gobble() {
      if (!ensure()) return;
      [0, 0.14, 0.28].forEach((delay, i) => {
        tone(300 - i * 30, 0.12, 'sawtooth', 0.16, delay, 180 - i * 20);
      });
    },
    jump() {
      if (!ensure()) return;
      tone(280, 0.16, 'sine', 0.18, 0, 620);
    },
    land() {
      noise(0.08, 0.1, 500);
    },
    corn() {
      if (!ensure()) return;
      tone(880, 0.09, 'triangle', 0.2);
      tone(1318, 0.12, 'triangle', 0.18, 0.07);
    },
    bell() {
      if (!ensure()) return;
      tone(1568, 0.5, 'sine', 0.22);
      tone(2093, 0.4, 'sine', 0.12, 0.02);
    },
    feather() {
      if (!ensure()) return;
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.14, 'triangle', 0.18, i * 0.07));
    },
    thud() {
      noise(0.16, 0.25, 300);
      tone(90, 0.18, 'sine', 0.25, 0, 50);
    },
    hurt() {
      if (!ensure()) return;
      tone(220, 0.25, 'square', 0.14, 0, 90);
    },
    hide() {
      noise(0.2, 0.08, 900);
    },
    spotted() {
      if (!ensure()) return;
      tone(110, 0.3, 'sawtooth', 0.16, 0, 220);
      tone(110, 0.3, 'sawtooth', 0.16, 0.35, 220);
    },
    /** A short descending sting when the farmer grabs the turkey. */
    caught() {
      if (!ensure()) return;
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.3, 'sawtooth', 0.16, i * 0.22));
      noise(0.4, 0.12, 400);
    },
    /** A rising fanfare when the turkey reaches the forest gate. */
    fanfare() {
      if (!ensure()) return;
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, 0.28, 'triangle', 0.2, i * 0.12));
      tone(1568, 0.6, 'triangle', 0.2, 0.6);
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const [freq, seconds] = TUNE[musicStep % TUNE.length];
        if (freq > 0) tone(freq, seconds, 'triangle', 0.07);
        musicStep += 1;
      }, 220);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
