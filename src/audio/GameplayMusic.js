// ==========================================
// GAMEPLAY MUSIC CONFIGURATION
// ==========================================

const CONFIG = Object.freeze({
  BPM: 144,

  SUBDIVISION: 4,

  BARS: 32,

  STEPS_PER_BAR: 16,

  MELODY_VOLUME: 0.095,

  BASS_VOLUME: 0.12,

  ARPEGGIO_VOLUME: 0.025,

  CHORD_VOLUME: 0.018,

  KICK_VOLUME: 0.09,

  SNARE_VOLUME: 0.035,

  HI_HAT_VOLUME: 0.014,
});

// ==========================================
// CHORD DEFINITIONS
// ==========================================

const CHORDS = Object.freeze({
  Am: {
    root: 45,
    fifth: 52,
    notes: [57, 60, 64],
  },

  F: {
    root: 41,
    fifth: 48,
    notes: [57, 60, 65],
  },

  C: {
    root: 36,
    fifth: 43,
    notes: [60, 64, 67],
  },

  G: {
    root: 43,
    fifth: 50,
    notes: [59, 62, 67],
  },

  Dm: {
    root: 38,
    fifth: 45,
    notes: [57, 62, 65],
  },

  Em: {
    root: 40,
    fifth: 47,
    notes: [59, 64, 67],
  },

  E: {
    root: 40,
    fifth: 47,
    notes: [56, 59, 64],
  },
});

// ==========================================
// CHORD PROGRESSION
// ==========================================

const PROGRESSION = [
  // Section A — Main theme
  "Am",
  "F",
  "C",
  "G",
  "Am",
  "F",
  "C",
  "G",

  // Section B — Development
  "Dm",
  "Am",
  "F",
  "G",
  "Dm",
  "Am",
  "F",
  "E",

  // Section C — Main theme variation
  "Am",
  "F",
  "C",
  "G",
  "Am",
  "F",
  "C",
  "G",

  // Section D — Final section
  "F",
  "G",
  "Em",
  "Am",
  "Dm",
  "F",
  "E",
  "E",
];

// ==========================================
// MELODY PATTERNS
// ==========================================

// Format:
// [step position, MIDI note, note length]

const MELODY = [
  // Bar 1 — Am
  [
    [0, 69, 1.5],
    [2, 72, 1.5],
    [4, 76, 2.5],
    [8, 76, 1.5],
    [10, 79, 1.5],
    [12, 76, 2.5],
  ],

  // Bar 2 — F
  [
    [0, 77, 2.5],
    [4, 76, 1.5],
    [6, 72, 1.5],
    [8, 69, 2.5],
    [12, 72, 2.5],
  ],

  // Bar 3 — C
  [
    [0, 72, 1.5],
    [2, 76, 1.5],
    [4, 79, 2.5],
    [8, 84, 2.5],
    [12, 79, 2.5],
  ],

  // Bar 4 — G
  [
    [0, 79, 1.5],
    [2, 77, 1.5],
    [4, 74, 2.5],
    [8, 71, 2.5],
    [12, 74, 1.5],
    [14, 76, 1.5],
  ],

  // Bar 5 — Am
  [
    [0, 81, 2.5],
    [4, 79, 1.5],
    [6, 76, 1.5],
    [8, 72, 2.5],
    [12, 76, 2.5],
  ],

  // Bar 6 — F
  [
    [0, 77, 1.5],
    [2, 81, 1.5],
    [4, 84, 2.5],
    [8, 81, 2.5],
    [12, 77, 2.5],
  ],

  // Bar 7 — C
  [
    [0, 76, 1.5],
    [2, 79, 1.5],
    [4, 84, 2.5],
    [8, 83, 1.5],
    [10, 79, 1.5],
    [12, 76, 2.5],
  ],

  // Bar 8 — G
  [
    [0, 74, 2.5],
    [4, 79, 2.5],
    [8, 77, 1.5],
    [10, 74, 1.5],
    [12, 71, 2.5],
  ],

  // Bar 9 — Dm
  [
    [0, 74, 2.5],
    [4, 77, 1.5],
    [6, 81, 1.5],
    [8, 84, 2.5],
    [12, 81, 2.5],
  ],

  // Bar 10 — Am
  [
    [0, 76, 2.5],
    [4, 72, 1.5],
    [6, 69, 1.5],
    [8, 72, 2.5],
    [12, 76, 2.5],
  ],

  // Bar 11 — F
  [
    [0, 77, 2.5],
    [4, 81, 2.5],
    [8, 84, 2.5],
    [12, 81, 2.5],
  ],

  // Bar 12 — G
  [
    [0, 79, 2.5],
    [4, 74, 2.5],
    [8, 77, 1.5],
    [10, 79, 1.5],
    [12, 83, 2.5],
  ],

  // Bar 13 — Dm
  [
    [0, 86, 2.5],
    [4, 84, 1.5],
    [6, 81, 1.5],
    [8, 77, 2.5],
    [12, 74, 2.5],
  ],

  // Bar 14 — Am
  [
    [0, 81, 2.5],
    [4, 79, 2.5],
    [8, 76, 2.5],
    [12, 72, 2.5],
  ],

  // Bar 15 — F
  [
    [0, 77, 1.5],
    [2, 81, 1.5],
    [4, 84, 2.5],
    [8, 81, 1.5],
    [10, 77, 1.5],
    [12, 76, 2.5],
  ],

  // Bar 16 — E
  [
    [0, 76, 2.5],
    [4, 80, 2.5],
    [8, 83, 2.5],
    [12, 80, 2.5],
  ],
];

// ==========================================
// FINAL SECTION MELODY
// ==========================================

const FINAL_MELODY = [
  // F
  [
    [0, 77, 2],
    [4, 81, 2],
    [8, 84, 3],
    [12, 81, 2],
  ],

  // G
  [
    [0, 79, 2],
    [4, 83, 2],
    [8, 86, 3],
    [12, 83, 2],
  ],

  // Em
  [
    [0, 76, 2],
    [4, 79, 2],
    [8, 83, 3],
    [12, 79, 2],
  ],

  // Am
  [
    [0, 81, 2],
    [4, 84, 2],
    [8, 88, 3],
    [12, 84, 2],
  ],

  // Dm
  [
    [0, 86, 2],
    [4, 81, 2],
    [8, 77, 2],
    [12, 74, 2],
  ],

  // F
  [
    [0, 77, 2],
    [4, 81, 2],
    [8, 84, 2],
    [12, 81, 2],
  ],

  // E
  [
    [0, 83, 2],
    [4, 80, 2],
    [8, 76, 2],
    [12, 80, 2],
  ],

  // E — transition back to Am
  [
    [0, 76, 2],
    [4, 83, 2],
    [8, 80, 2],
    [12, 76, 1.5],
    [14, 80, 1.5],
  ],
];

// ==========================================
// NOTE UTILITIES
// ==========================================

function createNote(midi, options = {}) {
  return {
    midi,

    waveform: "triangle",

    volume: 0.1,

    length: 1,

    attack: 0.005,

    release: 0.035,

    ...options,
  };
}

function createNoise(options = {}) {
  return {
    instrument: "noise",

    frequency: 3500,

    filterType: "highpass",

    volume: 0.025,

    length: 0.25,

    ...options,
  };
}

function createKick(options = {}) {
  return {
    frequency: 130,

    endFrequency: 38,

    waveform: "sine",

    volume: CONFIG.KICK_VOLUME,

    length: 0.85,

    attack: 0.002,

    release: 0.05,

    ...options,
  };
}

function createSteps() {
  return Array.from(
    {
      length: CONFIG.BARS * CONFIG.STEPS_PER_BAR,
    },
    () => [],
  );
}

function addNote(steps, index, note) {
  if (index < 0 || index >= steps.length || !note) {
    return;
  }

  steps[index].push(note);
}

// ==========================================
// MELODY LAYER
// ==========================================

function getBarMelody(barIndex) {
  if (barIndex < 16) {
    return MELODY[barIndex];
  }

  if (barIndex < 24) {
    return MELODY[barIndex - 16];
  }

  return FINAL_MELODY[barIndex - 24];
}

function addMelody(steps) {
  for (let barIndex = 0; barIndex < CONFIG.BARS; barIndex++) {
    const offset = barIndex * CONFIG.STEPS_PER_BAR;

    const melody = getBarMelody(barIndex);

    const variation = barIndex >= 16 && barIndex < 24;

    for (const [position, midi, length] of melody) {
      addNote(
        steps,

        offset + position,

        createNote(midi, {
          waveform: variation ? "triangle" : "square",

          volume: variation
            ? CONFIG.MELODY_VOLUME
            : CONFIG.MELODY_VOLUME * 0.65,

          length: length * 0.9,

          attack: 0.006,

          release: 0.045,
        }),
      );
    }
  }
}

// ==========================================
// BASS LAYER
// ==========================================

function addBass(steps) {
  PROGRESSION.forEach((chordName, barIndex) => {
    const chord = CHORDS[chordName];

    const offset = barIndex * CONFIG.STEPS_PER_BAR;

    const pattern = [
      chord.root,
      chord.root,
      chord.fifth,
      chord.root + 12,

      chord.root,
      chord.fifth,
      chord.root + 12,
      chord.fifth,
    ];

    pattern.forEach((midi, index) => {
      addNote(
        steps,

        offset + index * 2,

        createNote(midi, {
          waveform: "sine",

          volume:
            index % 4 === 0 ? CONFIG.BASS_VOLUME : CONFIG.BASS_VOLUME * 0.8,

          length: 1.55,

          attack: 0.008,

          release: 0.045,
        }),
      );
    });
  });
}

// ==========================================
// ARPEGGIO LAYER
// ==========================================

function addArpeggio(steps) {
  PROGRESSION.forEach((chordName, barIndex) => {
    const chord = CHORDS[chordName];

    const offset = barIndex * CONFIG.STEPS_PER_BAR;

    const pattern = [
      chord.notes[0],
      chord.notes[1],
      chord.notes[2],
      chord.notes[1],
    ];

    for (let index = 0; index < 16; index++) {
      const midi = pattern[index % pattern.length];

      addNote(
        steps,

        offset + index,

        createNote(midi, {
          waveform: "triangle",

          volume: CONFIG.ARPEGGIO_VOLUME,

          length: 0.65,

          attack: 0.004,

          release: 0.025,
        }),
      );
    }
  });
}

// ==========================================
// CHORD LAYER
// ==========================================

function addChords(steps) {
  PROGRESSION.forEach((chordName, barIndex) => {
    const chord = CHORDS[chordName];

    const offset = barIndex * CONFIG.STEPS_PER_BAR;

    for (const position of [0, 8]) {
      for (const midi of chord.notes) {
        addNote(
          steps,

          offset + position,

          createNote(midi, {
            waveform: "sine",

            volume: CONFIG.CHORD_VOLUME,

            length: 6.5,

            attack: 0.06,

            release: 0.12,
          }),
        );
      }
    }
  });
}

// ==========================================
// PERCUSSION LAYER
// ==========================================

function addPercussion(steps) {
  for (let barIndex = 0; barIndex < CONFIG.BARS; barIndex++) {
    const offset = barIndex * CONFIG.STEPS_PER_BAR;

    // Four-on-the-floor kick.
    for (const position of [0, 4, 8, 12]) {
      addNote(
        steps,

        offset + position,

        createKick(),
      );
    }

    // Snare on beats 2 and 4.
    for (const position of [4, 12]) {
      addNote(
        steps,

        offset + position,

        createNoise({
          frequency: 2200,

          filterType: "bandpass",

          volume: CONFIG.SNARE_VOLUME,

          length: 0.7,
        }),
      );
    }

    // Off-beat hi-hats.
    for (const position of [2, 6, 10, 14]) {
      addNote(
        steps,

        offset + position,

        createNoise({
          frequency: 7000,

          filterType: "highpass",

          volume: CONFIG.HI_HAT_VOLUME,

          length: 0.25,
        }),
      );
    }

    // Short percussion fill every four bars.
    if ((barIndex + 1) % 4 === 0) {
      for (const position of [13, 15]) {
        addNote(
          steps,

          offset + position,

          createNoise({
            frequency: 4500,

            filterType: "highpass",

            volume: 0.018,

            length: 0.3,
          }),
        );
      }
    }
  }
}

// ==========================================
// CREATE GAMEPLAY TRACK
// ==========================================

export function createGameplayTrack() {
  const steps = createSteps();

  addMelody(steps);

  addBass(steps);

  addArpeggio(steps);

  addChords(steps);

  addPercussion(steps);

  return {
    name: "Neon Rush",

    bpm: CONFIG.BPM,

    subdivision: CONFIG.SUBDIVISION,

    loop: true,

    steps,
  };
}
