// Procedural Web Audio API sound effects for Pumpkin Chunkin (zero external audio files)
const SoundFX = (() => {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;
  let songGain = null;
  let activeSongOscs = [];
  let cozyGain = null;
  let cozyDesired = false;
  let cozyRunning = false;
  let cozyTimer = null;
  let cozyBarIndex = 0;
  let cozyNextBarTime = 0;
  let cozyNodes = [];

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (!songGain && ctx) {
      songGain = ctx.createGain();
      songGain.gain.value = muted ? 0 : 1;
      songGain.connect(ctx.destination);
    }
    if (!noiseBuffer && ctx) {
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 1.0;
      noiseBuffer = ctx.createBuffer(1, len, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return ctx;
  }

  function stopSongs() {
    for (const osc of activeSongOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    activeSongOscs = [];
  }

  function unlock() {
    ensureContext();
  }

  function toggleMute() {
    muted = !muted;
    if (songGain) {
      songGain.gain.value = muted ? 0 : 1;
    }
    if (muted) {
      stopSongs();
      haltCozyAudio(0);
    } else {
      ensureContext();
      if (cozyDesired) {
        startCozyMusic();
      }
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.16, delay = 0) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playNoise(duration, filterFreq, filterType = "bandpass", Q = 1.2, volume = 0.15, delay = 0, freqEnd = null) {
    const c = ensureContext();
    if (!c || !noiseBuffer) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    if (freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
    }
    filter.Q.setValueAtTime(Q, t);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t);
    src.stop(t + duration + 0.03);
  }

  function playRoll() {
    playTone(135, 72, 0.14, "triangle", 0.2);
    playNoise(0.22, 420, "lowpass", 0.8, 0.09, 0.02, 220);
  }

  function playRamp() {
    playTone(210, 560, 0.2, "triangle", 0.18);
    playTone(320, 740, 0.18, "sine", 0.12, 0.04);
    playNoise(0.16, 700, "bandpass", 1.1, 0.08, 0, 1400);
  }

  function playTrashcan() {
    // Metallic clang + short rattle
    playTone(290, 220, 0.36, "square", 0.11);
    playTone(437, 360, 0.34, "triangle", 0.14);
    playTone(792, 680, 0.28, "sine", 0.1);
    playTone(1120, 960, 0.18, "sine", 0.07);
    playNoise(0.16, 2200, "highpass", 1.5, 0.09, 0.03);
    playTone(310, 250, 0.12, "triangle", 0.08, 0.14);
    playTone(460, 410, 0.1, "sine", 0.06, 0.2);
  }

  function playTrashcanRim() {
    playTone(540, 480, 0.12, "triangle", 0.11);
    playTone(890, 790, 0.1, "sine", 0.07);
  }

  function playTreeSmash() {
    // Wood thud + crunchy pumpkin splat
    playTone(110, 42, 0.22, "sine", 0.28);
    playNoise(0.28, 920, "bandpass", 0.9, 0.22, 0, 260);
    playNoise(0.14, 2400, "highpass", 0.8, 0.1, 0.02);
  }

  function playYardTreeBounce() {
    // Hollow wood knock + quick deflecting boing
    playTone(185, 92, 0.11, "triangle", 0.22);
    playTone(250, 390, 0.13, "sine", 0.12, 0.02);
    playNoise(0.08, 720, "bandpass", 1.4, 0.12);
  }

  function playCreekSplash() {
    playNoise(0.38, 1200, "bandpass", 0.7, 0.22, 0, 380);
    playTone(360, 620, 0.09, "sine", 0.09, 0.08);
    playTone(460, 780, 0.09, "sine", 0.09, 0.16);
    playTone(560, 920, 0.1, "sine", 0.08, 0.24);
  }

  function playRottenSplit() {
    playTone(280, 95, 0.26, "sawtooth", 0.09);
    playTone(210, 70, 0.24, "triangle", 0.12, 0.03);
    playNoise(0.22, 560, "bandpass", 2.0, 0.14, 0.01, 180);
  }

  function playTurkey() {
    // Comical quick gobble-gobble warble
    const base = [620, 760, 580, 790, 600, 730];
    base.forEach((f, i) => {
      playTone(f, f * 0.82, 0.065, "sawtooth", 0.065, i * 0.055);
    });
  }

  function playDeer() {
    // Soft startled bleat + quick hoof bounds
    playTone(520, 390, 0.14, "triangle", 0.12);
    playTone(150, 80, 0.08, "sine", 0.12, 0.06);
    playTone(140, 75, 0.08, "sine", 0.1, 0.15);
  }

  function playFlashHit() {
    // Bonk + playful descending whistle
    playTone(190, 95, 0.12, "square", 0.12);
    playTone(680, 250, 0.28, "sine", 0.13, 0.06);
  }

  function playFlashDodge() {
    playTone(340, 640, 0.13, "sine", 0.11);
  }

  function playMarshmallow(combo = 1) {
    const step = Math.min(combo - 1, 10);
    const freq = 340 * Math.pow(1.06, step);
    playTone(freq, freq * 1.42, 0.09, "sine", 0.14);
    playTone(freq * 1.5, freq * 1.9, 0.07, "triangle", 0.06, 0.03);
  }

  function playRoundEnd() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      playTone(n, n, 0.24, "triangle", 0.12, i * 0.09);
    });
  }

  function playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.5, 0.62];
    const durs = [0.16, 0.16, 0.16, 0.2, 0.14, 0.42];
    notes.forEach((n, i) => {
      playTone(n, n, durs[i], "triangle", 0.14, delays[i]);
    });
  }

  function playMelody(notes, waveType = "triangle", volume = 0.11, tempoNoteSec = 0.19) {
    const c = ensureContext();
    if (!c || !songGain) return;
    stopSongs();
    let t = c.currentTime + 0.03;
    for (const [freq, beats] of notes) {
      const dur = beats * tempoNoteSec;
      if (freq > 0) {
        // Layered marching-band brass tone (triangle fundamental + soft square harmonic)
        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        const gain = c.createGain();
        const filter = c.createBiquadFilter();
        osc1.type = waveType;
        osc2.type = "square";
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq, t);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1950, t);

        const mix2 = c.createGain();
        mix2.gain.value = 0.22;

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.016);
        gain.gain.setValueAtTime(volume * 0.85, t + Math.max(0.02, dur * 0.72));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.94);

        osc1.connect(filter);
        osc2.connect(mix2);
        mix2.connect(filter);
        filter.connect(gain);
        gain.connect(songGain);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + dur);
        osc2.stop(t + dur);
        activeSongOscs.push(osc1, osc2);
      }
      t += dur;
    }
  }

  // Note frequency helper
  const N = {
    R: 0,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playMultiTrack(tracks, bpm) {
    const c = ensureContext();
    if (!c || !songGain) return;
    stopSongs();
    const secPerBeat = 60 / bpm;
    const t0 = c.currentTime + 0.03;

    const presets = {
      brass: { wave1: "triangle", wave2: "sawtooth", mix2: 0.28, cutoff: 2200 },
      horn: { wave1: "triangle", wave2: "sawtooth", mix2: 0.18, cutoff: 1450 },
      tuba: { wave1: "triangle", wave2: "sine", mix2: 0.45, cutoff: 680 }
    };

    for (const track of tracks) {
      const preset = presets[track.voice] || presets.brass;
      const vol = track.volume !== undefined ? track.volume : 0.11;
      for (const [startBeat, durBeats, midi] of track.notes) {
        const freq = midiToFreq(midi);
        const startT = t0 + startBeat * secPerBeat;
        const dur = Math.max(0.04, durBeats * secPerBeat);

        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        const mix2 = c.createGain();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();

        osc1.type = preset.wave1;
        osc2.type = preset.wave2;
        osc1.frequency.setValueAtTime(freq, startT);
        osc2.frequency.setValueAtTime(freq, startT);
        mix2.gain.value = preset.mix2;
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(preset.cutoff, startT);

        gain.gain.setValueAtTime(0.0001, startT);
        gain.gain.linearRampToValueAtTime(vol, startT + 0.014);
        gain.gain.setValueAtTime(vol * 0.86, startT + Math.max(0.02, dur * 0.72));
        gain.gain.exponentialRampToValueAtTime(0.0001, startT + dur * 0.92);

        osc1.connect(filter);
        osc2.connect(mix2);
        mix2.connect(filter);
        filter.connect(gain);
        gain.connect(songGain);

        osc1.start(startT);
        osc2.start(startT);
        osc1.stop(startT + dur * 0.96);
        osc2.stop(startT + dur * 0.96);
        activeSongOscs.push(osc1, osc2);
      }
    }
  }

  function playBoomerSooner() {
    // Real OU "Boomer Sooner" MIDI (first 8 bars up to the repeat at 140 BPM, pickup shifted to beat 0)
    playMultiTrack([
      {
        voice: "brass",
        volume: 0.13,
        notes: [
          [0.0, 0.75, 62], [0.75, 0.25, 63], [1.0, 1.0, 65], [2.0, 2.0, 74],
          [4.0, 0.75, 72], [4.75, 0.25, 74], [5.0, 1.0, 70], [6.0, 2.0, 65],
          [8.0, 0.75, 67], [8.75, 0.25, 65], [9.0, 1.0, 65], [10.0, 2.0, 69],
          [12.0, 0.75, 67], [12.75, 0.25, 65], [13.0, 1.0, 65], [14.0, 2.0, 70]
        ]
      },
      {
        voice: "horn",
        volume: 0.065,
        notes: [
          [1.0, 1.0, 53], [2.0, 1.0, 62], [3.0, 1.0, 65], [4.0, 1.0, 63],
          [5.0, 0.5, 62], [5.5, 0.5, 65], [6.0, 0.5, 62], [6.5, 0.5, 58],
          [7.0, 2.0, 53], [9.5, 0.5, 53], [10.0, 0.5, 57], [10.5, 0.5, 60],
          [11.0, 1.0, 65], [12.0, 1.0, 63], [13.5, 0.5, 62], [14.0, 0.5, 65],
          [14.5, 0.5, 62], [15.0, 1.0, 58]
        ]
      },
      {
        voice: "tuba",
        volume: 0.11,
        notes: [
          [1.0, 0.5, 46], [2.0, 0.5, 41], [3.0, 0.5, 46], [4.0, 0.5, 41],
          [5.0, 0.5, 46], [6.0, 0.5, 50], [7.0, 0.5, 46], [8.0, 0.5, 41],
          [9.0, 0.5, 48], [10.0, 0.5, 41], [11.0, 0.5, 48], [12.0, 0.5, 41],
          [13.0, 0.5, 46], [14.0, 0.5, 41], [15.0, 0.5, 46]
        ]
      }
    ], 140);
  }

  function playFloridaFightSong() {
    // Quick gator chomp snap, then UF "The Orange and Blue" upbeat fanfare motif
    playNoise(0.08, 1300, "bandpass", 1.5, 0.24, 0, 280);
    playTone(170, 58, 0.12, "square", 0.14);
    const seq = [
      [N.R, 0.8],
      [N.C5, 1.0], [N.D5, 0.5], [N.E5, 0.5], [N.F5, 1.5],
      [N.E5, 0.5], [N.D5, 0.5], [N.C5, 0.5], [N.A4, 1.0], [N.C5, 1.0],
      [N.D5, 1.0], [N.C5, 0.5], [N.Bb4, 0.5], [N.A4, 1.0], [N.G4, 1.0],
      [N.F4, 1.0], [N.A4, 0.5], [N.C5, 0.5], [N.F5, 2.0]
    ];
    playMelody(seq, "triangle", 0.13, 0.18);
  }

  function playVandyFightSong() {
    // Upbeat swinging Vanderbilt "Dynamite" marching-band motif in Bb/G
    const seq = [
      [N.G4, 0.5], [N.A4, 0.5], [N.B4, 1.0], [N.D5, 1.0],
      [N.E5, 0.75], [N.D5, 0.25], [N.B4, 1.0], [N.G4, 1.0],
      [N.A4, 0.5], [N.B4, 0.5], [N.C5, 1.0], [N.E5, 1.0],
      [N.D5, 0.75], [N.C5, 0.25], [N.B4, 1.5], [N.R, 0.5],
      [N.D5, 0.5], [N.E5, 0.5], [N.G5, 1.0], [N.E5, 0.5], [N.D5, 0.5],
      [N.B4, 0.5], [N.D5, 0.5], [N.G5, 2.0]
    ];
    playMelody(seq, "triangle", 0.13, 0.17);
  }

  function playEasterEggHit() {
    // Celebratory brass chord stab for huge bonuses
    playTone(523.25, 523.25, 0.34, "triangle", 0.16, 0);
    playTone(659.25, 659.25, 0.34, "triangle", 0.14, 0.04);
    playTone(783.99, 783.99, 0.38, "triangle", 0.14, 0.08);
    playTone(1046.5, 1046.5, 0.48, "sine", 0.13, 0.12);
  }

  function playCardinals() {
    // Flurry of cardinal chirps + wing-flutter burst, then triumphant U of L fanfare
    const chirps = [
      { f0: 1950, f1: 2650, d: 0.075, t: 0.0 },
      { f0: 2100, f1: 2820, d: 0.07, t: 0.09 },
      { f0: 1850, f1: 2550, d: 0.08, t: 0.19 },
      { f0: 2250, f1: 3000, d: 0.07, t: 0.28 }
    ];
    for (const ch of chirps) {
      playTone(ch.f0, ch.f1, ch.d, "sine", 0.09, ch.t);
    }
    playNoise(0.28, 1100, "bandpass", 1.2, 0.12, 0.02, 620);
    playNoise(0.22, 1300, "bandpass", 1.1, 0.09, 0.18, 700);
    const seq = [
      [N.R, 1.4],
      [N.C5, 0.75], [N.C5, 0.25], [N.D5, 1.0], [N.E5, 1.0],
      [N.G5, 1.0], [N.E5, 0.5], [N.D5, 0.5], [N.C5, 1.0], [N.R, 0.4],
      [N.E5, 0.5], [N.F5, 0.5], [N.G5, 1.0], [N.A5, 1.0], [N.G5, 2.0]
    ];
    playMelody(seq, "triangle", 0.13, 0.165);
  }

  // ==================== COZY HOT CHOCOLATE BONUS MUSIC ====================
  // 16-bar 3/4 cozy waltz in F Major (~27.7s loop at 104 BPM)
  const COZY_BPM = 104;
  const COZY_BARS = [
    { bass: 41, chord: [53, 57, 60, 64], melody: [[0, 1.0, 69], [1.0, 1.0, 72], [2.0, 1.0, 76]] }, // Fmaj7
    { bass: 45, chord: [55, 57, 60, 64], melody: [[0, 1.5, 79], [1.5, 0.5, 76], [2.0, 1.0, 72]] }, // Am7
    { bass: 46, chord: [53, 57, 58, 62], melody: [[0, 2.0, 74], [2.0, 1.0, 72]] },                 // Bbmaj7
    { bass: 48, chord: [52, 55, 58, 62], melody: [[0, 1.0, 70], [1.0, 1.0, 69], [2.0, 1.0, 67]] }, // C9
    { bass: 50, chord: [53, 57, 60, 62], melody: [[0, 1.5, 69], [1.5, 0.5, 65], [2.0, 1.0, 69]] }, // Dm7
    { bass: 45, chord: [55, 57, 60, 64], melody: [[0, 2.0, 72], [2.0, 1.0, 76]] },                 // Am7
    { bass: 43, chord: [53, 55, 58, 62], melody: [[0, 1.5, 74], [1.5, 0.5, 72], [2.0, 1.0, 70]] }, // Gm7
    { bass: 48, chord: [52, 55, 58, 62], melody: [[0, 1.0, 69], [1.0, 2.0, 67]] },                 // C9
    { bass: 46, chord: [53, 57, 58, 62], melody: [[0, 1.5, 77], [1.5, 0.5, 74], [2.0, 1.0, 72]] }, // Bbmaj7
    { bass: 46, chord: [53, 55, 58, 61], melody: [[0, 2.0, 73], [2.0, 1.0, 70]] },                 // Bbm6
    { bass: 41, chord: [53, 57, 60, 64], melody: [[0, 2.0, 72], [2.0, 1.0, 69]] },                 // Fmaj7
    { bass: 50, chord: [53, 57, 60, 62], melody: [[0, 1.0, 65], [1.0, 1.0, 69], [2.0, 1.0, 72]] }, // Dm7
    { bass: 43, chord: [53, 55, 58, 62], melody: [[0, 1.5, 74], [1.5, 0.5, 72], [2.0, 1.0, 70]] }, // Gm7
    { bass: 48, chord: [52, 55, 58, 62], melody: [[0, 1.0, 76], [1.0, 1.0, 74], [2.0, 1.0, 72]] }, // C9
    { bass: 41, chord: [53, 57, 60, 64], melody: [[0, 2.0, 69], [2.0, 1.0, 65]] },                 // Fmaj7
    { bass: 48, chord: [53, 55, 58, 62], melody: [[0, 2.0, 67]] }                                  // C9sus4
  ];

  function scheduleCozyBass(c, dest, midi, startT, dur) {
    const osc = c.createOscillator();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(midiToFreq(midi), startT);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(340, startT);
    gain.gain.setValueAtTime(0.0001, startT);
    gain.gain.linearRampToValueAtTime(0.075, startT + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    const stopT = startT + dur + 0.04;
    osc.start(startT);
    osc.stop(stopT);
    cozyNodes.push({ node: osc, stopTime: stopT });
  }

  function scheduleCozyChord(c, dest, notes, startT, dur, vol, rollStep) {
    notes.forEach((midi, idx) => {
      const noteStart = startT + idx * rollStep;
      const osc = c.createOscillator();
      const filter = c.createBiquadFilter();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(midiToFreq(midi), noteStart);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(950, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.linearRampToValueAtTime(vol, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      const stopT = noteStart + dur + 0.04;
      osc.start(noteStart);
      osc.stop(stopT);
      cozyNodes.push({ node: osc, stopTime: stopT });
    });
  }

  function scheduleCozyMelody(c, dest, midi, startT, dur) {
    const freq = midiToFreq(midi);
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, startT);
    filter.connect(dest);

    // Warm celesta fundamental
    const osc1 = c.createOscillator();
    const g1 = c.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, startT);
    g1.gain.setValueAtTime(0.0001, startT);
    g1.gain.linearRampToValueAtTime(0.055, startT + 0.014);
    g1.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    osc1.connect(g1);
    g1.connect(filter);
    const stop1 = startT + dur + 0.04;
    osc1.start(startT);
    osc1.stop(stop1);
    cozyNodes.push({ node: osc1, stopTime: stop1 });

    // Gentle octave-up music-box shimmer
    const shimmerDur = Math.max(0.08, dur * 0.65);
    const osc2 = c.createOscillator();
    const g2 = c.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, startT);
    g2.gain.setValueAtTime(0.0001, startT);
    g2.gain.linearRampToValueAtTime(0.012, startT + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, startT + shimmerDur);
    osc2.connect(g2);
    g2.connect(filter);
    const stop2 = startT + shimmerDur + 0.04;
    osc2.start(startT);
    osc2.stop(stop2);
    cozyNodes.push({ node: osc2, stopTime: stop2 });
  }

  function scheduleCozyBrush(c, dest, startT) {
    if (!noiseBuffer) return;
    const dur = 0.045;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2600, startT);
    filter.Q.setValueAtTime(1.6, startT);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, startT);
    gain.gain.linearRampToValueAtTime(0.009, startT + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    const stopT = startT + dur + 0.02;
    src.start(startT);
    src.stop(stopT);
    cozyNodes.push({ node: src, stopTime: stopT });
  }

  function scheduleCozyBars() {
    if (!cozyRunning || !cozyGain || muted || !ctx) return;
    const now = ctx.currentTime;
    cozyNodes = cozyNodes.filter((entry) => entry.stopTime > now);
    if (cozyNextBarTime < now) {
      cozyNextBarTime = now + 0.03;
    }

    const secPerBeat = 60 / COZY_BPM;
    const barDur = secPerBeat * 3;
    const dest = cozyGain;

    while (cozyNextBarTime < now + 0.75) {
      const bar = COZY_BARS[cozyBarIndex];
      const t0 = cozyNextBarTime;

      scheduleCozyBass(ctx, dest, bar.bass, t0, secPerBeat * 2.2);
      scheduleCozyChord(ctx, dest, bar.chord, t0, secPerBeat * 1.8, 0.022, 0.018);
      scheduleCozyChord(ctx, dest, bar.chord, t0 + secPerBeat, secPerBeat * 0.75, 0.012, 0.0);
      scheduleCozyChord(ctx, dest, bar.chord, t0 + secPerBeat * 2, secPerBeat * 0.75, 0.012, 0.0);
      scheduleCozyBrush(ctx, dest, t0 + secPerBeat);
      scheduleCozyBrush(ctx, dest, t0 + secPerBeat * 2);

      for (const [beatOffset, durBeats, midi] of bar.melody) {
        scheduleCozyMelody(ctx, dest, midi, t0 + beatOffset * secPerBeat, durBeats * secPerBeat * 1.1);
      }

      cozyBarIndex = (cozyBarIndex + 1) % COZY_BARS.length;
      cozyNextBarTime += barDur;
    }
  }

  function stopCozyNodesNow(nodes, gainNode) {
    for (const entry of nodes) {
      try {
        entry.node.stop();
        entry.node.disconnect();
      } catch {
        // already stopped
      }
    }
    if (gainNode) {
      try {
        gainNode.disconnect();
      } catch {
        // already disconnected
      }
    }
  }

  function haltCozyAudio(fadeSec = 0) {
    if (cozyTimer) {
      clearInterval(cozyTimer);
      cozyTimer = null;
    }
    cozyRunning = false;
    const prevGain = cozyGain;
    const prevNodes = cozyNodes;
    cozyGain = null;
    cozyNodes = [];

    if (prevGain && ctx && fadeSec > 0) {
      const t = ctx.currentTime;
      try {
        prevGain.gain.cancelScheduledValues(t);
        prevGain.gain.setValueAtTime(Math.max(0.0001, prevGain.gain.value), t);
        prevGain.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
      } catch {
        // ignore ramp edge cases
      }
      setTimeout(() => stopCozyNodesNow(prevNodes, prevGain), Math.ceil((fadeSec + 0.06) * 1000));
    } else {
      stopCozyNodesNow(prevNodes, prevGain);
    }
  }

  function startCozyMusic() {
    cozyDesired = true;
    const c = ensureContext();
    if (!c || muted || cozyRunning) return;
    cozyGain = c.createGain();
    const t = c.currentTime;
    cozyGain.gain.setValueAtTime(0.0001, t);
    cozyGain.gain.linearRampToValueAtTime(1.0, t + 0.45);
    cozyGain.connect(c.destination);

    cozyBarIndex = 0;
    cozyNextBarTime = t + 0.05;
    cozyRunning = true;
    scheduleCozyBars();
    cozyTimer = setInterval(scheduleCozyBars, 200);
  }

  function stopCozyMusic(fadeSec = 0.5) {
    cozyDesired = false;
    haltCozyAudio(fadeSec);
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    stopSongs,
    playRoll,
    playRamp,
    playTrashcan,
    playTrashcanRim,
    playTreeSmash,
    playYardTreeBounce,
    playCreekSplash,
    playRottenSplit,
    playTurkey,
    playDeer,
    playFlashHit,
    playFlashDodge,
    playMarshmallow,
    playRoundEnd,
    playVictory,
    playBoomerSooner,
    playFloridaFightSong,
    playVandyFightSong,
    playCardinals,
    playEasterEggHit,
    startCozyMusic,
    stopCozyMusic
  };
})();
