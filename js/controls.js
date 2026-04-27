/* ============================================================
   controls.js — All UI event binding (controls panel, sidebar,
                 theme, keyboard shortcuts, modals, localStorage)
   ============================================================ */

/* ============================================================
   PLAYBACK CONTROLS
   ============================================================ */
function initControls() {
  // Play / Pause
  document.getElementById('playPauseBtn').addEventListener('click', () => Engine.togglePlay());

  // Reset
  document.getElementById('resetBtn').addEventListener('click', () => {
    Engine.reset();
    showToast('Reset');
  });

  // Prev / Next step
  document.getElementById('prevStepBtn').addEventListener('click', () => {
    Engine.pause();
    Engine.prevStep();
  });
  document.getElementById('nextStepBtn').addEventListener('click', () => {
    Engine.pause();
    Engine.nextStep();
  });

  // Speed slider
  const speedSlider = document.getElementById('speedSlider');
  const speedVal    = document.getElementById('speedVal');
  speedSlider.addEventListener('input', () => {
    const s = parseInt(speedSlider.value);
    Engine.setSpeed(s);
    speedVal.textContent = `${s}×`;
  });

  // Timeline slider
  document.getElementById('timelineSlider').addEventListener('input', e => {
    Engine.jumpToStep(parseInt(e.target.value));
  });
}

/* ============================================================
   SORTING-SPECIFIC CONTROLS
   ============================================================ */
function initSortingControls() {
  const sizeSlider = document.getElementById('arraySizeSlider');
  const sizeVal    = document.getElementById('arraySizeVal');

  sizeSlider.addEventListener('input', () => {
    sizeVal.textContent = sizeSlider.value;
  });
  sizeSlider.addEventListener('change', () => {
    sizeVal.textContent = sizeSlider.value;
    AppController.buildSortingViz();
  });

  document.getElementById('randomizeBtn').addEventListener('click', () => {
    Engine.pause();
    AppController.buildSortingViz();
    showToast('Array randomized');
  });
}

/* ============================================================
   PATHFINDING-SPECIFIC CONTROLS
   ============================================================ */
let pathDrawing = false, pathDrawMode = 'wall'; // wall | erase
let pathDragging = null; // 'start' | 'end' | null

function initPathfindingControls() {
  document.getElementById('clearGridBtn').addEventListener('click', () => {
    Engine.pause();
    AppController.buildPathGrid(true);
    showToast('Grid cleared');
  });

  document.getElementById('clearWallsBtn').addEventListener('click', () => {
    Engine.pause();
    const state = Engine.getState();
    state.data.walls = new Set();
    document.querySelectorAll('.cell.wall').forEach(c => c.classList.remove('wall'));
    showToast('Walls cleared');
  });

  document.getElementById('mazeBtn').addEventListener('click', () => {
    Engine.pause();
    const state = Engine.getState();
    const { rows, cols } = state.data;
    state.data.walls = generateMaze(rows, cols);
    // Remove start/end from walls
    state.data.walls.delete(`${state.data.startRow},${state.data.startCol}`);
    state.data.walls.delete(`${state.data.endRow},${state.data.endCol}`);
    AppController.renderPathGrid();
    showToast('Maze generated');
  });
}

/* ============================================================
   PATH GRID INTERACTION (walls + drag start/end)
   ============================================================ */
function attachGridEvents(grid) {
  grid.addEventListener('mousedown', e => {
    const cell = e.target.closest('.cell');
    if (!cell) return;
    e.preventDefault();
    const state = Engine.getState();
    const r = parseInt(cell.dataset.r), c = parseInt(cell.dataset.c);

    if (cell.classList.contains('start')) { pathDragging = 'start'; return; }
    if (cell.classList.contains('end'))   { pathDragging = 'end';   return; }

    pathDrawing = true;
    pathDrawMode = cell.classList.contains('wall') ? 'erase' : 'wall';
    toggleWall(cell, r, c, state);
  });

  grid.addEventListener('mouseover', e => {
    const cell = e.target.closest('.cell');
    if (!cell) return;
    const state = Engine.getState();
    const r = parseInt(cell.dataset.r), c = parseInt(cell.dataset.c);

    if (pathDragging) {
      moveSpecialNode(cell, r, c, state);
      return;
    }
    if (!pathDrawing) return;
    if (cell.classList.contains('start') || cell.classList.contains('end')) return;
    toggleWall(cell, r, c, state);
  });

  document.addEventListener('mouseup', () => {
    pathDrawing = false;
    pathDragging = null;
  });
}

function toggleWall(cell, r, c, state) {
  const k = `${r},${c}`;
  if (pathDrawMode === 'wall') {
    state.data.walls.add(k);
    cell.classList.add('wall');
  } else {
    state.data.walls.delete(k);
    cell.classList.remove('wall');
  }
}

function moveSpecialNode(cell, r, c, state) {
  if (cell.classList.contains('wall')) return;
  // Clear old position
  const oldR = state.data[pathDragging === 'start' ? 'startRow' : 'endRow'];
  const oldC = state.data[pathDragging === 'start' ? 'startCol' : 'endCol'];
  const oldCell = document.querySelector(`[data-r="${oldR}"][data-c="${oldC}"]`);
  if (oldCell) oldCell.classList.remove(pathDragging === 'start' ? 'start' : 'end');

  // Set new
  if (pathDragging === 'start') { state.data.startRow = r; state.data.startCol = c; }
  else                          { state.data.endRow   = r; state.data.endCol   = c; }
  cell.classList.add(pathDragging === 'start' ? 'start' : 'end');
}

/* ============================================================
   DP-SPECIFIC CONTROLS
   ============================================================ */
function initDPControls() {
  document.getElementById('dpParam').addEventListener('change', () => {
    AppController.buildDPViz();
  });
}

/* ============================================================
   CATEGORY TABS
   ============================================================ */
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.category;
      setActiveCategory(cat);
    });
  });
}

function setActiveCategory(cat) {
  Engine.pause();
  const state = Engine.getState();
  state.category = cat;

  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.category === cat));

  // Show/hide algo groups in sidebar
  document.querySelectorAll('.algo-group').forEach(g => g.classList.toggle('hidden', g.dataset.category !== cat));

  // Show/hide panels
  document.querySelectorAll('.viz-panel').forEach(p => p.classList.toggle('active', p.id === `panel-${cat}`));

  // Init the panel
  AppController.initCategory(cat);
}

/* ============================================================
   ALGORITHM SELECTION (sidebar buttons)
   ============================================================ */
function initAlgoButtons() {
  document.querySelectorAll('.algo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const algo = btn.dataset.algo;
      const state = Engine.getState();
      state.algo = algo;

      // Update active button within current group
      btn.closest('.algo-group').querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      AppController.initAlgo(algo);
    });
  });

  // Compare selects
  document.getElementById('compareLeft').addEventListener('change', () => AppController.initCategory('compare'));
  document.getElementById('compareRight').addEventListener('change', () => AppController.initCategory('compare'));

  // Right panel tabs
  document.querySelectorAll('.rpanel-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.rpanel-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.rpanel-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`rpanel-${tab.dataset.rtab}`).classList.add('active');
    });
  });
}

/* ============================================================
   SIDEBAR COLLAPSE
   ============================================================ */
function initSidebarCollapse() {
  document.getElementById('sidebarCollapseBtn').addEventListener('click', () => {
    document.querySelector('.layout').classList.toggle('sidebar-collapsed');
  });
}

/* ============================================================
   THEME TOGGLE
   ============================================================ */
function initTheme() {
  const saved = localStorage.getItem('aviz-theme') || 'dark';
  applyTheme(saved);

  document.getElementById('themeToggle').addEventListener('click', () => {
    const current = document.documentElement.dataset.theme;
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('aviz-theme', next);
    const btn = document.getElementById('themeToggle');
    btn.classList.add('spin');
    setTimeout(() => btn.classList.remove('spin'), 450);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const icon = document.querySelector('.theme-toggle__icon');
  if (icon) icon.textContent = theme === 'dark' ? '🌙' : '☀️';
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */
function initKeyboard() {
  document.addEventListener('keydown', e => {
    // Ignore when typing in inputs
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

    switch (e.key) {
      case ' ':      e.preventDefault(); Engine.togglePlay(); break;
      case 'r': case 'R': Engine.reset(); showToast('Reset'); break;
      case 'ArrowRight': e.preventDefault(); Engine.pause(); Engine.nextStep(); break;
      case 'ArrowLeft':  e.preventDefault(); Engine.pause(); Engine.prevStep(); break;
      case 't': case 'T': document.getElementById('themeToggle').click(); break;
      case '?':           openModal(); break;
      case '1': setActiveCategory('sorting');     break;
      case '2': setActiveCategory('pathfinding'); break;
      case '3': setActiveCategory('dp');          break;
      case '4': setActiveCategory('compare');     break;
      case 's': case 'S':
        if (e.ctrlKey || e.metaKey) { e.preventDefault(); AppController.saveState(); }
        break;
    }
  });
}

/* ============================================================
   SHORTCUTS MODAL
   ============================================================ */
function initModal() {
  document.getElementById('shortcutsBtn').addEventListener('click', openModal);
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('shortcutsModal').addEventListener('click', e => {
    if (e.target === document.getElementById('shortcutsModal')) closeModal();
  });
}

function openModal()  { document.getElementById('shortcutsModal').removeAttribute('hidden'); }
function closeModal() { document.getElementById('shortcutsModal').setAttribute('hidden', ''); }

/* ============================================================
   SAVE / LOAD STATE (localStorage)
   ============================================================ */
function initSaveLoad() {
  document.getElementById('saveBtn').addEventListener('click', () => AppController.saveState());
  document.getElementById('loadBtn').addEventListener('click', () => AppController.loadState());
}
