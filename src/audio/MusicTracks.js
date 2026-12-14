// ==========================================
// MUSIC TRACK NAMES
// ==========================================

export const MUSIC_TRACKS = Object.freeze({
  MENU: "menu",
  GAMEPLAY: "gameplay",
});

// ==========================================
// NOTE UTILITIES
// ==========================================

function createNote(midi, options = {}) {
  return {
    midi,

    waveform: "triangle",

    volume: 0.1,

    length: 1,

    attack: 0.008,

    release: 0.04,

    ...options,
  };
}

function createNoise(options = {}) {
  return {
    instrument: "noise",

    frequency: 2500,

    filterType: "highpass",

    volume: 0.025,

    length: 0.25,

    ...options,
  };
}

function createKick(options = {}) {
  return {
    frequency: 110,

    endFrequency: 40,

    waveform: "sine",

    volume: 0.09,

    length: 0.65,

    attack: 0.002,

    release: 0.05,

    ...options,
  };
}

function createEmptySteps(count) {
  return Array.from({ length: count }, () => []);
}

function addNote(steps, index, note) {
  if (index < 0 || index >= steps.length || !note) {
    return;
  }

  steps[index].push(note);
}

// ==========================================
// CHORD DEFINITIONS
// ==========================================

const CHORDS = Object.freeze({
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
});

// ==========================================
// MAIN MENU CONFIGURATION
// ==========================================

const MENU_CONFIG = Object.freeze({
  BPM: 112,

  SUBDIVISION: 4,

  BARS: 16,

  STEPS_PER_BAR: 16,

  MELODY_VOLUME: 0.105,

  BASS_VOLUME: 0.11,

  HARMONY_VOLUME: 0.025,

  KICK_VOLUME: 0.075,

  SNARE_VOLUME: 0.025,

  HI_HAT_VOLUME: 0.012,
});

// ==========================================
// MENU CHORD PROGRESSION
// ==========================================

const MENU_PROGRESSION = [
  // Section A
  "C",
  "G",
  "Am",
  "F",

  // Section A variation
  "C",
  "G",
  "Am",
  "F",

  // Section B
  "Dm",
  "Am",
  "F",
  "G",

  // Final section
  "C",
  "Em",
  "F",
  "G",
];

// ==========================================
// MENU MELODY
// ==========================================

// Each entry contains:
// [step position, MIDI note, note length]

const MENU_MELODY = [
  // Bar 1 — C
  [
    [0, 72, 2],
    [3, 76, 1],
    [4, 79, 3],
    [8, 76, 2],
    [12, 74, 2],
  ],

  // Bar 2 — G
  [
    [0, 71, 2],
    [4, 74, 2],
    [7, 79, 1],
    [8, 77, 2],
    [12, 74, 3],
  ],

  // Bar 3 — Am
  [
    [0, 72, 2],
    [3, 76, 1],
    [4, 81, 3],
    [8, 79, 2],
    [12, 76, 2],
  ],

  // Bar 4 — F
  [
    [0, 77, 3],
    [4, 76, 2],
    [8, 72, 3],
    [12, 69, 2],
  ],

  // Bar 5 — C
  [
    [0, 72, 2],
    [2, 74, 1],
    [4, 76, 2],
    [8, 79, 3],
    [12, 84, 2],
  ],

  // Bar 6 — G
  [
    [0, 83, 2],
    [4, 79, 2],
    [8, 77, 2],
    [12, 74, 3],
  ],

  // Bar 7 — Am
  [
    [0, 76, 2],
    [4, 81, 3],
    [8, 84, 2],
    [12, 79, 2],
  ],

  // Bar 8 — F
  [
    [0, 77, 3],
    [4, 72, 2],
    [8, 69, 2],
    [12, 72, 3],
  ],

  // Bar 9 — Dm
  [
    [0, 74, 2],
    [4, 77, 2],
    [8, 81, 3],
    [12, 77, 2],
  ],

  // Bar 10 — Am
  [
    [0, 76, 2],
    [4, 72, 2],
    [8, 69, 3],
    [12, 72, 2],
  ],

  // Bar 11 — F
  [
    [0, 77, 2],
    [4, 81, 2],
    [8, 84, 3],
    [12, 81, 2],
  ],

  // Bar 12 — G
  [
    [0, 79, 2],
    [4, 77, 2],
    [8, 74, 2],
    [12, 71, 3],
  ],

  // Bar 13 — C
  [
    [0, 72, 2],
    [3, 76, 1],
    [4, 79, 2],
    [8, 84, 3],
    [12, 79, 2],
  ],

  // Bar 14 — Em
  [
    [0, 76, 2],
    [4, 79, 2],
    [8, 83, 3],
    [12, 79, 2],
  ],

  // Bar 15 — F
  [
    [0, 81, 2],
    [4, 77, 2],
    [8, 76, 2],
    [12, 72, 3],
  ],

  // Bar 16 — G
  [
    [0, 74, 2],
    [4, 77, 2],
    [8, 79, 2],
    [12, 71, 2],
  ],
];

// ==========================================
// MENU MELODY LAYER
// ==========================================

function addMenuMelody(steps) {
  MENU_MELODY.forEach((bar, barIndex) => {
    const offset = barIndex * MENU_CONFIG.STEPS_PER_BAR;

    for (const [position, midi, length] of bar) {
      addNote(
        steps,

        offset + position,

        createNote(midi, {
          waveform: "triangle",

          volume: MENU_CONFIG.MELODY_VOLUME,

          length: length * 0.9,

          attack: 0.012,

          release: 0.065,
        }),
      );
    }
  });
}

// ==========================================
// MENU BASS LAYER
// ==========================================

function addMenuBass(steps) {
  MENU_PROGRESSION.forEach((chordName, barIndex) => {
    const chord = CHORDS[chordName];

    const offset = barIndex * MENU_CONFIG.STEPS_PER_BAR;

    const pattern = [
      [0, chord.root, 3.2],
      [4, chord.fifth, 1.8],
      [8, chord.root + 12, 2.8],
      [12, chord.fifth, 1.8],
    ];

    for (const [position, midi, length] of pattern) {
      addNote(
        steps,

        offset + position,

        createNote(midi, {
          waveform: "sine",

          volume: MENU_CONFIG.BASS_VOLUME,

          length,

          attack: 0.015,

          release: 0.07,
        }),
      );
    }
  });
}

// ==========================================
// MENU HARMONY LAYER
// ==========================================

function addMenuHarmony(steps) {
  MENU_PROGRESSION.forEach((chordName, barIndex) => {
    const chord = CHORDS[chordName];

    const offset = barIndex * MENU_CONFIG.STEPS_PER_BAR;

    const arpeggio = [
      chord.notes[0],
      chord.notes[1],
      chord.notes[2],
      chord.notes[1],
    ];

    for (let index = 0; index < 8; index++) {
      const midi = arpeggio[index % arpeggio.length];

      addNote(
        steps,

        offset + index * 2,

        createNote(midi, {
          waveform: "triangle",

          volume: MENU_CONFIG.HARMONY_VOLUME,

          length: 1.45,

          attack: 0.018,

          release: 0.06,
        }),
      );
    }
  });
}

// ==========================================
// MENU PERCUSSION LAYER
// ==========================================

function addMenuPercussion(steps) {
  for (let barIndex = 0; barIndex < MENU_CONFIG.BARS; barIndex++) {
    const offset = barIndex * MENU_CONFIG.STEPS_PER_BAR;

    // Kick on beats 1 and 3.
    for (const position of [0, 8]) {
      addNote(
        steps,

        offset + position,

        createKick({
          volume: MENU_CONFIG.KICK_VOLUME,
        }),
      );
    }

    // Soft snare on beats 2 and 4.
    for (const position of [4, 12]) {
      addNote(
        steps,

        offset + position,

        createNoise({
          frequency: 1800,

          filterType: "bandpass",

          volume: MENU_CONFIG.SNARE_VOLUME,

          length: 0.55,
        }),
      );
    }

    // Quiet off-beat hi-hats.
    for (const position of [2, 6, 10, 14]) {
      addNote(
        steps,

        offset + position,

        createNoise({
          frequency: 6500,

          filterType: "highpass",

          volume: MENU_CONFIG.HI_HAT_VOLUME,

          length: 0.22,
        }),
      );
    }

    // Small variation at the end of each section.
    if ((barIndex + 1) % 4 === 0) {
      addNote(
        steps,

        offset + 15,

        createNoise({
          frequency: 4200,

          volume: 0.015,

          length: 0.3,
        }),
      );
    }
  }
}

// ==========================================
// CREATE MAIN MENU TRACK
// ==========================================

export function createMenuTrack() {
  const totalSteps = MENU_CONFIG.BARS * MENU_CONFIG.STEPS_PER_BAR;

  const steps = createEmptySteps(totalSteps);

  addMenuMelody(steps);

  addMenuBass(steps);

  addMenuHarmony(steps);

  addMenuPercussion(steps);

  return {
    name: "Arcade Horizons",

    bpm: MENU_CONFIG.BPM,

    subdivision: MENU_CONFIG.SUBDIVISION,

    loop: true,

    steps,
  };
}

// ==========================================
// TRACK REGISTRATION
// ==========================================

export function registerMusicTracks(musicManager) {
  if (!musicManager) {
    return false;
  }

  const registered = musicManager.registerTrack(
    MUSIC_TRACKS.MENU,

    createMenuTrack(),
  );

  if (registered) {
    console.log("[MusicTracks] Main menu soundtrack registered.");
  }

  return registered;
}
