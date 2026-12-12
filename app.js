'use strict';

const KEY = 'alethhealth-v1';

const defaults = () => ({
  version: 1,
  missions: [
    ['agua', 'Beber un vaso de agua', 5, 8],
    ['dientes', 'Cepillarme los dientes', 10, 2],
    ['aseo', 'Aseo o ducha', 15, 1],
    ['comida', 'Resolver una comida equilibrada', 20, 3],
    ['aire', 'Un rato al aire libre, incluso sentada', 15, 1],
    ['movimiento', 'Movimiento adaptado a mis límites', 15, 1],
    ['pausa', 'Descansar y respetar mis límites', 15, 2],
    ['cafe', 'Cumplir mi objetivo de reducir café', 10, 1],
    ['preparar', 'Facilitar un cuidado de mañana', 10, 1]
  ].map(([id, name, xp, limit]) => ({ id, name, xp, limit })),
  rewards: [
    { id: 'manicura', name: 'Una manicura', cost: 250 },
    { id: 'cabello', name: 'Un cuidado especial para el pelo', cost: 180 },
    { id: 'spa', name: 'Una visita al spa', cost: 800 }
  ],
  events: [],
  weights: [],
  milestones: [75, 70, 65],
  initial: null,
  awarded: [],
  specials: [],
  energy: 'normal'
});

let state;
try {
  state = JSON.parse(localStorage.getItem(KEY)) || defaults();
} catch {
  state = defaults();
}

let tab = 'Hoy';

const $ = s => document.querySelector(s);

const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

function day() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function id() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    alert('No se pudo guardar. Exporta una copia antes de cerrar.');
  }
  render();
}

function toast(t) {
  $('#toast').textContent = t;
  $('#toast').hidden = false;
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    $('#toast').hidden = true;
  }, 3500);
}

function xp() {
  return state.events.reduce((s, e) => s + (e.xp || 0), 0);
}

function gems() {
  return state.events.reduce((s, e) => s + (e.gems || 0), 0);
}

function todayCount(mid) {
  return state.events.filter(e =>
    e.type === 'mission' &&
    e.mission === mid &&
    e.date === day()
  ).length;
}

function event(type, name, points = 0, extra = {}) {
  state.events.push({
    id: id(),
    date: day(),
    at: new Date().toISOString(),
    type,
    name,
    xp: points,
    gems: points,
    ...extra
  });
  save();
}

const levels = [
  'Semilla', 'Brote', 'Capullo', 'Flor',
  'Jardín', 'Arboleda', 'Santuario'
];

function render() {
  const total = xp();
  const n = Math.min(6, Math.floor(total / 300));

  $('#stats').innerHTML = `
    <span class="pill">${total} XP</span>
    <span class="pill">❖ ${gems()} gemas</span>
  `;

  $('#level').textContent =
    `Nivel ${n + 1} · ${levels[n]}` +
    (n < 6
      ? ` · ${300 - total % 300} XP al siguiente nivel`
      : '');

  $('#progress').value =
    n === 6 ? 100 : (total % 300) / 3;

  $('#nav').innerHTML = [
    'Hoy', 'Especiales', 'Recompensas', 'Historial', 'Ajustes'
  ].map(t => `
    <button aria-selected="${t === tab}" data-tab="${t}">
      ${t}
    </button>
  `).join('');

  if (tab === 'Hoy') {
    $('#view').innerHTML = `
      <div class="row">
        <h2>Mis cuidados de hoy</h2>
        <select id="energy" aria-label="Mi energía">
          <option value="normal">A mi ritmo</option>
          <option value="low">Día de poca energía</option>
        </select>
      </div>
      <p class="muted">
        Elige lo que te ayude. No tienes que completarlo todo.
      </p>
      ${state.energy === 'low' ? `
        <div class="card">
          Hoy basta con lo básico. Puedes cambiar cualquier
          misión por una versión más pequeña o descansar.
        </div>
      ` : ''}
      ${state.missions.map(m => `
        <article class="card row">
          <div>
            <strong>${esc(m.name)}</strong>
            <small class="muted">
              ${m.xp} XP · ${todayCount(m.id)}/${m.limit} hoy
            </small>
          </div>
          <button
            class="${todayCount(m.id) >= m.limit ? 'done' : 'primary'}"
            data-do="${m.id}"
            ${todayCount(m.id) >= m.limit ? 'disabled' : ''}>
            ${todayCount(m.id) >= m.limit ? 'Hecho ✓' : 'Hecho'}
          </button>
        </article>
      `).join('')}
      <details class="card">
        <summary>Movimiento y ayuno</summary>
        <p>
          Con SFC, el movimiento debe ajustarse a tus límites
          y a un plan individual acordado con profesionales
          que conozcan tu enfermedad. No hay incrementos
          automáticos de esfuerzo ni premios por aguantar síntomas.
        </p>
        <p>
          El ayuno no está activado: queda pendiente de concretar
          según tu medicación y situación médica. No hay premios
          por alargarlo, saltarse comidas o beber menos.
        </p>
      </details>
    `;
    $('#energy').value = state.energy;
  }

  if (tab === 'Especiales') {
    $('#view').innerHTML = `
      <h2>Mi camino</h2>
      <p class="muted">
        El peso es un registro opcional.
        Tus cuidados cuentan todos los días.
      </p>
      <div class="card">
        <h3>
          ${state.initial === null
            ? 'Registrar mi primer peso'
            : 'Registro de peso'}
        </h3>
        ${state.initial !== null ? `
          <p>
            Inicio: ${state.initial} kg ·
            Último registro:
            ${state.weights.at(-1)?.value ?? state.initial} kg
          </p>
        ` : `
          <p>
            Tu primer registro completa una misión especial
            de 25 XP, una sola vez.
          </p>
        `}
        <form id="weightForm">
          <label>
            Peso en kg
            <input required name="weight" type="number"
              step="0.1" min="20" max="400" inputmode="decimal">
          </label>
          <button class="primary">Guardar registro</button>
        </form>
      </div>
      <div class="card">
        <h3>Hitos únicos</h3>
        <p class="muted">
          Se celebran una sola vez, sin restar nada si el peso sube.
          Los hitos tienen insignias; los cuidados te dan gemas.
        </p>
        ${state.milestones.map(w => `
          <span class="badge">
            ${state.awarded.includes(w) ? '❦ Alcanzado' : '◇'}
            ${w} kg
          </span>
        `).join('')}
        <form id="milestoneForm">
          <label>
            Añadir hito (kg)
            <input name="milestone" required type="number"
              step="0.1" min="20" max="400">
          </label>
          <button>Añadir</button>
        </form>
      </div>
      <div class="card">
        <h3>También son grandes pasos</h3>
        ${[
          ['apoyo', 'Pedir apoyo cuando lo necesito'],
          ['consulta', 'Preparar o acudir a una consulta de salud']
        ].map(([key, title]) => `
          <p class="row">
            <span>${title}</span>
            <button data-special="${key}"
              ${state.specials.includes(key) ? 'disabled' : ''}>
              ${state.specials.includes(key) ? 'Hecho ✓' : '+25 XP'}
            </button>
          </p>
        `).join('')}
      </div>
    `;
  }

  if (tab === 'Recompensas') {
    $('#view').innerHTML = `
      <h2>Momentos para mí</h2>
      <p class="muted">
        Canjear reserva tu recompensa; tú eliges cuándo disfrutarla.
        Los cuidados básicos no necesitan ganarse.
      </p>
      ${state.rewards.map(r => `
        <div class="card row">
          <div>
            <strong>${esc(r.name)}</strong>
            <small>${r.cost} gemas</small>
          </div>
          <button data-reward="${r.id}"
            ${gems() < r.cost ? 'disabled' : ''}>
            Canjear
          </button>
        </div>
      `).join('')}
      <form class="card" id="rewardForm">
        <h3>Añadir recompensa</h3>
        <label>
          Nombre
          <input name="name" required maxlength="100">
        </label>
        <label>
          Gemas
          <input name="cost" required type="number"
            min="1" max="100000">
        </label>
        <button>Añadir</button>
      </form>
    `;
  }

  if (tab === 'Historial') {
    $('#view').innerHTML = `
      <h2>Todo lo que cuenta</h2>
      <p class="muted">
        Puedes deshacer cuidados o canjes registrados por error.
      </p>
      ${[...state.events].reverse().map(e => `
        <div class="card row">
          <div>
            <strong>${esc(e.name)}</strong>
            <small>
              ${esc(e.date)} · ${e.xp || 0} XP ·
              ${e.gems || 0} gemas
            </small>
          </div>
          ${['mission', 'redeem'].includes(e.type) ? `
            <button data-undo="${e.id}">Deshacer</button>
          ` : ''}
        </div>
      `).join('') || `
        <div class="card">Tu primer cuidado empieza aquí.</div>
      `}
      <h3>Pesos registrados</h3>
      ${[...state.weights].reverse().map(w => `
        <p>${esc(w.date)} · ${w.value} kg</p>
      `).join('') || `
        <p class="muted">Sin registros todavía.</p>
      `}
    `;
  }

  if (tab === 'Ajustes') {
    $('#view').innerHTML = `
      <h2>A tu medida</h2>
      <div class="card">
        <h3>Misiones editables</h3>
        ${state.missions.map(m => `
          <details>
            <summary>${esc(m.name)}</summary>
            <form data-edit="${m.id}">
              <label>
                Nombre
                <input name="name" value="${esc(m.name)}"
                  required maxlength="100">
              </label>
              <label>
                XP
                <input name="xp" type="number"
                  min="1" max="100" value="${m.xp}" required>
              </label>
              <label>
                Máximo de registros diarios
                <input name="limit" type="number"
                  min="1" max="20" value="${m.limit}" required>
              </label>
              <button>Guardar</button>
            </form>
          </details>
        `).join('')}
      </div>
      <form class="card" id="missionForm">
        <h3>Nueva misión</h3>
        <label>
          Nombre
          <input name="name" required maxlength="100">
        </label>
        <label>
          XP
          <input name="xp" type="number"
            min="1" max="100" value="10" required>
        </label>
        <button>Añadir misión</button>
      </form>
      <div class="card">
        <h3>Tu copia de seguridad</h3>
        <p>
          Los datos se guardan en este navegador y dispositivo.
          No se envían a ningún servidor. Exporta copias:
          borrar datos del navegador o cambiar de móvil puede
          eliminarlos.
        </p>
        <button id="export">Exportar copia</button>
        <label>
          Restaurar una copia
          <input id="import" type="file"
            accept="application/json,.json">
        </label>
      </div>
      <div class="card">
        <h3>Instalación</h3>
        <p>
          Una vez publicada en HTTPS, abre la app en Chrome
          de Android y elige «Añadir a pantalla de inicio»
          o «Instalar aplicación». Tras la primera carga
          completa funcionará sin conexión.
        </p>
        <p>
          Si necesitas apoyo inmediato:
          <a href="tel:024">024</a>.
          Ante peligro inmediato:
          <a href="tel:112">112</a>.
        </p>
      </div>
    `;
  }
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;

  if (b.dataset.tab) {
    tab = b.dataset.tab;
    render();
  }

  if (b.dataset.do) {
    const m = state.missions.find(x => x.id === b.dataset.do);
    if (m && todayCount(m.id) < m.limit) {
      event('mission', m.name, m.xp, { mission: m.id });
      toast('Un cuidado más para ti ❦');
    }
  }

  if (b.dataset.special &&
      !state.specials.includes(b.dataset.special)) {
    state.specials.push(b.dataset.special);
    event(
      'special',
      b.dataset.special === 'apoyo'
        ? 'Pedir apoyo'
        : 'Cuidar mi salud en consulta',
      25
    );
  }

  if (b.dataset.reward) {
    const r = state.rewards.find(x => x.id === b.dataset.reward);
    if (r && gems() >= r.cost &&
        confirm(`¿Canjear ${r.name} por ${r.cost} gemas?`)) {
      event('redeem', r.name, 0, { gems: -r.cost });
      toast('Tu momento está reservado ❦');
    }
  }

  if (b.dataset.undo) {
    const ev = state.events.find(x => x.id === b.dataset.undo);
    if (ev && gems() - (ev.gems || 0) < 0) {
      toast('Deshaz antes un canje para recuperar esas gemas.');
      return;
    }
    if (confirm('¿Deshacer este registro?')) {
      state.events = state.events.filter(
        x => x.id !== b.dataset.undo
      );
      save();
    }
  }

  if (b.id === 'export') {
    const blob = new Blob(
      [JSON.stringify(state, null, 2)],
      { type: 'application/json' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `AlethHealth-copia-${day()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const d = new FormData(f);

  if (f.id === 'weightForm') {
    const value = Number(d.get('weight'));
    if (!Number.isFinite(value) || value < 20 || value > 400) {
      return;
    }

    state.weights.push({ date: day(), value });

    if (state.initial === null) {
      state.initial = value;
      event('special', 'Registrar mi primer peso', 25);
    }

    const unlocked = [];

    for (const w of state.milestones) {
      if (w < state.initial &&
          value <= w &&
          !state.awarded.includes(w)) {
        state.awarded.push(w);
        unlocked.push(w);
        state.events.push({
          id: id(),
          date: day(),
          type: 'milestone',
          name: `Hito ${w} kg`,
          xp: 0,
          gems: 0
        });
      }
    }

    save();
    toast(unlocked.length
      ? 'Hito alcanzado: ' + unlocked.join(', ') + ' kg ❦'
      : 'Registro guardado');
  }

  if (f.id === 'milestoneForm') {
    const value = Number(d.get('milestone'));
    if (value >= 20 &&
        value <= 400 &&
        !state.milestones.includes(value)) {
      state.milestones.push(value);
      state.milestones.sort((a, b) => b - a);
      save();
    }
  }

  if (f.id === 'rewardForm') {
    state.rewards.push({
      id: id(),
      name: String(d.get('name')).trim(),
      cost: Number(d.get('cost'))
    });
    save();
  }

  if (f.id === 'missionForm') {
    state.missions.push({
      id: id(),
      name: String(d.get('name')).trim(),
      xp: Number(d.get('xp')),
      limit: 1
    });
    save();
  }

  if (f.dataset.edit) {
    const m = state.missions.find(x => x.id === f.dataset.edit);
    Object.assign(m, {
      name: String(d.get('name')).trim(),
      xp: Number(d.get('xp')),
      limit: Number(d.get('limit'))
    });
    save();
    toast('Misión actualizada');
  }
});

function valid(s) {
  const finite = n =>
    typeof n === 'number' && Number.isFinite(n);

  return s &&
    s.version === 1 &&
    Array.isArray(s.missions) &&
    s.missions.every(m =>
      typeof m.id === 'string' &&
      typeof m.name === 'string' &&
      finite(m.xp) &&
      m.xp >= 1 &&
      m.xp <= 100 &&
      Number.isInteger(m.limit) &&
      m.limit >= 1 &&
      m.limit <= 20
    ) &&
    Array.isArray(s.rewards) &&
    s.rewards.every(r =>
      typeof r.id === 'string' &&
      typeof r.name === 'string' &&
      finite(r.cost) &&
      r.cost > 0
    ) &&
    Array.isArray(s.events) &&
    s.events.every(e =>
      typeof e.id === 'string' &&
      typeof e.name === 'string' &&
      typeof e.date === 'string' &&
      finite(e.xp) &&
      finite(e.gems)
    ) &&
    Array.isArray(s.weights) &&
    s.weights.every(w =>
      finite(w.value) &&
      w.value >= 20 &&
      w.value <= 400 &&
      typeof w.date === 'string'
    ) &&
    (s.initial === null || (
      finite(s.initial) &&
      s.initial >= 20 &&
      s.initial <= 400
    )) &&
    Array.isArray(s.milestones) &&
    s.milestones.every(finite) &&
    Array.isArray(s.awarded) &&
    s.awarded.every(finite) &&
    Array.isArray(s.specials) &&
    s.specials.every(x => typeof x === 'string') &&
    ['normal', 'low'].includes(s.energy);
}

document.addEventListener('change', async e => {
  if (e.target.id === 'energy') {
    state.energy = e.target.value;
    save();
  }

  if (e.target.id === 'import' && e.target.files[0]) {
    try {
      if (e.target.files[0].size > 5000000) throw Error();

      const next = JSON.parse(
        await e.target.files[0].text()
      );

      if (!valid(next)) throw Error();

      if (confirm(
        'Restaurar reemplazará los datos actuales. ¿Continuar?'
      )) {
        state = next;
        save();
        toast('Copia restaurada');
      }
    } catch {
      toast('No se pudo restaurar: la copia no es válida.');
    }
  }
});

render();

if ('serviceWorker' in navigator &&
    location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
