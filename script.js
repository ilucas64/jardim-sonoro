// ...existing code...
// Jardim Sonoro — script sem caule e sem animação de abertura/fechamento

let running = false;
let globalTempo = 96;
let density = 4;

const garden = document.getElementById('garden');
const startBtn = document.getElementById('startAudio');
const tempoInput = document.getElementById('tempo');
const tempoVal = document.getElementById('tempoVal');
const masterInput = document.getElementById('master');
const densityInput = document.getElementById('density');
const densityVal = document.getElementById('densityVal');
const clearBtn = document.getElementById('clear');
const paletteList = document.getElementById('paletteList');

const limiter = new Tone.Limiter(-1).toDestination();
const masterGain = new Tone.Gain(parseFloat(masterInput.value || 0.7)).connect(limiter);

// mapa cor -> instrumento + nota base
const COLOR_MAP = [
  { label: 'Vermelho (Piano)', color: '#ef4444', note: 'C4', instrument: 'piano' },
  { label: 'Laranja (Harpa)', color: '#f59e0b', note: 'D4', instrument: 'harp' },
  { label: 'Amarelo (Marimba)', color: '#eab308', note: 'E4', instrument: 'marimba' },
  { label: 'Verde (Guitarra)', color: '#22c55e', note: 'G4', instrument: 'guitar' },
  { label: 'Azul (Cordas)', color: '#3b82f6', note: 'A4', instrument: 'strings' },
  { label: 'Roxo (Flauta)', color: '#a855f7', note: 'C5', instrument: 'flute' },
  { label: 'Rosa (Piano)', color: '#ec4899', note: 'D5', instrument: 'piano' },
  { label: 'Ciano (Harpa)', color: '#06b6d4', note: 'E5', instrument: 'harp' },
  { label: 'Verde-água (Marimba)', color: '#10b981', note: 'G5', instrument: 'marimba' },
  { label: 'Índigo (Cordas)', color: '#6366f1', note: 'A5', instrument: 'strings' },
  { label: 'Violeta (Flauta)', color: '#8b5cf6', note: 'C6', instrument: 'flute' },
  { label: 'Dourado (Guitarra)', color: '#fbbf24', note: 'E5', instrument: 'guitar' }
];

let currentColorIndex = 0;

const samplers = {
  piano: null, harp: null, marimba: null, guitar: null, strings: null, flute: null
};

async function loadSamplers() {
  samplers.piano = new Tone.Sampler({
    urls: { C4:"C4.mp3", "D#4":"Ds4.mp3", "F#4":"Fs4.mp3", A4:"A4.mp3" },
    baseUrl: "https://tonejs.github.io/audio/salamander/",
    release: 1.2
  }).connect(masterGain);

  samplers.harp = new Tone.Sampler({
    urls: { C4:"harp_C4.mp3", E4:"harp_E4.mp3", G4:"harp_G4.mp3", C5:"harp_C5.mp3" },
    baseUrl: "https://tonejs.github.io/audio/berklee/",
    release: 2.0
  }).connect(masterGain);

  samplers.marimba = new Tone.Sampler({
    urls: { C4:"marimba_C4.mp3", E4:"marimba_E4.mp3", G4:"marimba_C4.mp3", C5:"marimba_C5.mp3" },
    baseUrl: "https://tonejs.github.io/audio/berklee/",
    release: 1.3
  }).connect(masterGain);

  samplers.guitar = new Tone.Sampler({
    urls: { C4:"guitar-acoustic_C4.mp3", E4:"guitar-acoustic_E4.mp3", G4:"guitar-acoustic_G4.mp3", C5:"guitar-acoustic_C5.mp3" },
    baseUrl: "https://tonejs.github.io/audio/berklee/",
    release: 1.6
  }).connect(masterGain);

  samplers.strings = new Tone.Sampler({
    urls: { C4:"strings_C4.mp3", E4:"strings_E4.mp3", G4:"strings_G4.mp3", C5:"strings_C5.mp3" },
    baseUrl: "https://tonejs.github.io/audio/berklee/",
    release: 3.0
  }).connect(masterGain);

  samplers.flute = new Tone.Sampler({
    urls: { A4:"flute_A4.mp3", C5:"flute_C5.mp3", E5:"flute_E5.mp3" },
    baseUrl: "https://tonejs.github.io/audio/berklee/",
    release: 1.6
  }).connect(masterGain);

  await Tone.loaded();
}

function renderPalette() {
  paletteList.innerHTML = '';
  COLOR_MAP.forEach((s, i) => {
    const chip = document.createElement('button');
    chip.className = 'color-chip';
    chip.style.background = s.color;
    chip.title = `${s.label} — ${s.note}`;
    chip.setAttribute('aria-label', s.label);
    chip.dataset.index = i;
    if (i === currentColorIndex) chip.classList.add('selected');
    chip.addEventListener('click', () => {
      currentColorIndex = i;
      paletteList.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
      chip.classList.add('selected');
    });
    paletteList.appendChild(chip);
  });
}

function genUID() {
  return Date.now().toString(36) + Math.floor(Math.random() * 9999).toString(36);
}

function shadeHex(hex, amt) {
  const c = hex.replace('#','');
  const num = parseInt(c,16);
  let r = (num >> 16) + amt;
  let g = ((num >> 8) & 0x00FF) + amt;
  let b = (num & 0x0000FF) + amt;
  r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
  return `rgb(${r},${g},${b})`;
}

function flowerSVG(color, uid) {
  const light = shadeHex(color, 36);
  const dark = shadeHex(color, -26);
  const petals = [];
  const count = 12;
  for (let k = 0; k < count; k++) {
    const rot = k * (360 / count);
    petals.push(
      `<ellipse class="petal" cx="32" cy="18" rx="7" ry="14" fill="url(#g${uid})" transform="rotate(${rot} 32 32) translate(0,-6)"/>`
    );
  }
  const center = `<circle class="center" cx="32" cy="32" r="8" fill="${light}" stroke="${dark}" stroke-width="1.2"/>`;

  return `
    <svg viewBox="0 0 64 64" aria-hidden="true" role="img">
      <defs>
        <radialGradient id="g${uid}" cx="30%" cy="25%">
          <stop offset="0%" stop-color="${light}" />
          <stop offset="70%" stop-color="${color}" />
          <stop offset="100%" stop-color="${dark}" />
        </radialGradient>
      </defs>
      ${petals.join('')}
      ${center}
    </svg>
  `;
}

const flowers = new Map();
let idCounter = 0;

function plantFlower(clientX, clientY) {
  const rect = garden.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 100;
  const y = ((clientY - rect.top) / rect.height) * 100;

  const sel = COLOR_MAP[currentColorIndex];
  const id = `f_${idCounter++}`;
  const uid = genUID();

  const el = document.createElement('div');
  el.className = 'flower'; // sem 'bloom' e sem caule
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.innerHTML = flowerSVG(sel.color, uid);
  el.title = `${sel.label} — ${sel.note}`;

  const data = { id, el, note: sel.note, instrument: sel.instrument, muted: false, uid };

  el.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (ev.shiftKey) { removeFlower(id); return; }
    if (ev.ctrlKey || ev.metaKey) {
      const sel2 = COLOR_MAP[currentColorIndex];
      data.note = sel2.note;
      data.instrument = sel2.instrument;
      data.uid = genUID();
      el.innerHTML = flowerSVG(sel2.color, data.uid); // apenas atualiza SVG
      el.title = `${sel2.label} — ${sel2.note}`;
      return;
    }
    data.muted = !data.muted;
    el.classList.toggle('muted', data.muted);
  });

  el.dataset.id = id;
  garden.appendChild(el);
  flowers.set(id, data);
}

function removeFlower(id) {
  const f = flowers.get(id);
  if (!f) return;
  if (f.el && f.el.parentNode) f.el.parentNode.removeChild(f.el);
  flowers.delete(id);
}

let loop = null;

function startMusic() {
  Tone.Transport.bpm.value = globalTempo;
  if (loop) {
    loop.dispose();
    loop = null;
  }

  loop = new Tone.Loop((time) => {
    flowers.forEach(f => {
      if (f.muted) return;
      const prob = Math.min(1, density / 8);
      if (Math.random() < prob) {
        const sampler = samplers[f.instrument] || samplers.piano;
        if (sampler && running) {
          const dur = 0.25 + Math.random() * 0.45;
          const vel = 0.7 + Math.random() * 0.25;
          try {
            sampler.triggerAttackRelease(f.note, dur, time, vel);
          } catch (e) {
            const synth = new Tone.Synth().connect(masterGain);
            synth.triggerAttackRelease(f.note, dur, time, vel);
          }
          f.el.classList.add('playing');
          setTimeout(() => f.el.classList.remove('playing'), 220);
        }
      }
    });
  }, "4n").start(0);

  Tone.Transport.start();
}

startBtn.addEventListener('click', async () => {
  if (running) return;
  await Tone.start();
  await loadSamplers();
  running = true;
  startBtn.disabled = true;
  masterGain.gain.value = parseFloat(masterInput.value || 0.7);
  renderPalette();
  startMusic();
});

garden.addEventListener('click', (ev) => {
  plantFlower(ev.clientX, ev.clientY);
});

garden.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    const rect = garden.getBoundingClientRect();
    plantFlower(rect.left + rect.width/2, rect.top + rect.height/2);
  }
});

tempoInput.addEventListener('input', () => {
  globalTempo = parseInt(tempoInput.value, 10);
  tempoVal.textContent = `${globalTempo} BPM`;
  Tone.Transport.bpm.value = globalTempo;
});

masterInput.addEventListener('input', () => {
  masterGain.gain.value = parseFloat(masterInput.value);
});

densityInput.addEventListener('input', () => {
  density = parseInt(densityInput.value, 10);
  densityVal.textContent = `${density}`;
});

clearBtn.addEventListener('click', () => {
  Array.from(flowers.keys()).forEach(removeFlower);
});

renderPalette();
// ...existing code...