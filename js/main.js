/* ============================================================
   main.js — App entry point and AppController
   ============================================================ */

const AppController = (() => {

  /* ========================================================
     SORTING
     ======================================================== */
  function buildSortingViz(containerId = 'sortViz') {
    const state = Engine.getState();
    const size = parseInt(document.getElementById('arraySizeSlider')?.value || 30);
    const arr  = randomArray(size);

    state.data.originalArray = [...arr];
    state.data.array         = [...arr];

    Engine.reset();
    Renderer.resetSortViz(state, containerId);

    // Generate steps
    const steps = generateSortingSteps(state.algo, arr);
    Engine.setSteps(steps);
    UI.updateTimeline();
  }

  /* ========================================================
     PATHFINDING
     ======================================================== */
  function buildPathGrid(clearWalls = false) {
    const state = Engine.getState();
    const rows  = PATH_ROWS, cols = PATH_COLS;

    if (!state.data.walls || clearWalls) state.data.walls = new Set();
    state.data.rows     = rows;
    state.data.cols     = cols;
    state.data.startRow = Math.floor(rows / 2);
    state.data.startCol = Math.floor(cols / 5);
    state.data.endRow   = Math.floor(rows / 2);
    state.data.endCol   = Math.floor(cols * 4 / 5);

    Engine.reset();
    renderPathGrid();
    Engine.setSteps([]);
  }

  function renderPathGrid() {
    const state  = Engine.getState();
    const { rows, cols, walls, startRow, startCol, endRow, endCol } = state.data;
    const grid   = document.getElementById('pathViz');
    if (!grid) return;

    grid.style.gridTemplateColumns = `repeat(${cols}, 26px)`;
    grid.innerHTML = '';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        const k = `${r},${c}`;
        if (walls && walls.has(k))         cell.classList.add('wall');
        if (r === startRow && c === startCol) { cell.classList.add('start'); cell.textContent = '●'; }
        if (r === endRow   && c === endCol)   { cell.classList.add('end');   cell.textContent = '◆'; }
        grid.appendChild(cell);
      }
    }
    attachGridEvents(grid);
  }

  function buildPathSteps() {
    const state = Engine.getState();
    const { algo, data } = state;
    const steps = generatePathSteps(algo, data.startRow, data.startCol, data.endRow, data.endCol, data.walls, data.rows, data.cols);
    // Clear visited/path first
    document.querySelectorAll('.cell').forEach(c => c.classList.remove('visited', 'path'));
    Engine.setSteps(steps);
    Engine.play();
  }

  /* ========================================================
     DYNAMIC PROGRAMMING
     ======================================================== */
  function buildDPViz() {
    const state = Engine.getState();
    const algo  = state.algo;
    let steps   = [];
    let params  = {};

    if (algo === 'fibonacci') {
      const n = clamp(parseInt(document.getElementById('dpParam').value), 1, 20);
      document.getElementById('dpParam').value = n;
      document.getElementById('dpParamLabel').childNodes[0].textContent = 'N = ';
      document.getElementById('dpExtraControls').innerHTML = '';
      params = { n };
      steps  = generateDPSteps('fibonacci', params);
      document.getElementById('dpTitle').textContent = `Fibonacci(${n}) — DP Table`;
    }
    else if (algo === 'knapsack') {
      const n = 5, W = 10;
      const weights = [2, 3, 4, 5, 1];
      const values  = [3, 4, 5, 6, 2];
      document.getElementById('dpParam').value = W;
      document.getElementById('dpParamLabel').childNodes[0].textContent = 'Capacity W = ';
      document.getElementById('dpExtraControls').innerHTML =
        `<span style="font-size:.78rem;color:var(--text-muted)">Items: [${weights.map((w,i)=>`(w${w},v${values[i]})`).join(', ')}]</span>`;
      params = { weights, values, W };
      steps  = generateDPSteps('knapsack', params);
      document.getElementById('dpTitle').textContent = `0/1 Knapsack — DP Table`;
    }
    else if (algo === 'lcs') {
      const X = 'ABCBDAB', Y = 'BDCAB';
      document.getElementById('dpExtraControls').innerHTML =
        `<span style="font-size:.78rem;color:var(--text-muted)">X = "${X}" &nbsp; Y = "${Y}"</span>`;
      params = { X, Y };
      steps  = generateDPSteps('lcs', params);
      document.getElementById('dpTitle').textContent = `LCS("${X}", "${Y}") — DP Table`;
    }

    state.data.params = params;
    Engine.reset();
    document.getElementById('dpViz').innerHTML = '';
    Engine.setSteps(steps);
  }

  /* ========================================================
     COMPARE MODE
     ======================================================== */
  function buildCompareViz() {
    const algoL = document.getElementById('compareLeft').value;
    const algoR = document.getElementById('compareRight').value;
    const arr   = randomArray(parseInt(document.getElementById('arraySizeSlider')?.value || 30));
    const state = Engine.getState();

    state.data.originalArray = [...arr];
    state.data.arrayL        = [...arr];
    state.data.arrayR        = [...arr];

    // Build individual states for each side
    state.data.stateL = { data: { array: [...arr], originalArray: [...arr] }, stats: { comparisons: 0, swaps: 0 } };
    state.data.stateR = { data: { array: [...arr], originalArray: [...arr] }, stats: { comparisons: 0, swaps: 0 } };

    // Render both bars
    Renderer.resetSortViz(state.data.stateL, 'compareVizL');
    Renderer.resetSortViz(state.data.stateR, 'compareVizR');

    // Tag steps with side
    const stepsL = generateSortingSteps(algoL, [...arr]).map(s => ({ ...s, _side: 'L' }));
    const stepsR = generateSortingSteps(algoR, [...arr]).map(s => ({ ...s, _side: 'R' }));

    // Interleave steps
    const maxLen = Math.max(stepsL.length, stepsR.length);
    const merged = [];
    for (let i = 0; i < maxLen; i++) {
      if (i < stepsL.length) merged.push(stepsL[i]);
      if (i < stepsR.length) merged.push(stepsR[i]);
    }

    document.getElementById('compareTitleL').textContent = algoL.charAt(0).toUpperCase() + algoL.slice(1) + ' Sort';
    document.getElementById('compareTitleR').textContent = algoR.charAt(0).toUpperCase() + algoR.slice(1) + ' Sort';
    document.getElementById('compareStepL').textContent = `Left: ${stepsL.length} steps`;
    document.getElementById('compareStepR').textContent = `Right: ${stepsR.length} steps`;

    Engine.setSteps(merged);
  }

  /* ========================================================
     INIT CATEGORY / ALGO
     ======================================================== */
  function initCategory(cat) {
    const state = Engine.getState();
    state.category = cat;
    Engine.reset();

    // Set default algo for category
    const defaults = { sorting: 'bubble', pathfinding: 'dijkstra', dp: 'fibonacci', compare: null };
    if (defaults[cat] && cat !== 'compare') {
      state.algo = defaults[cat];
      document.querySelectorAll(`#group-${cat} .algo-btn`).forEach(b => b.classList.toggle('active', b.dataset.algo === state.algo));
    }

    switch (cat) {
      case 'sorting':     initAlgo(state.algo);    break;
      case 'pathfinding': buildPathGrid();
                          UI.renderPseudocode(state.algo);
                          UI.updateComplexity(state.algo);
                          break;
      case 'dp':          buildDPViz();
                          UI.renderPseudocode(state.algo);
                          UI.updateComplexity(state.algo);
                          break;
      case 'compare':     buildCompareViz();       break;
    }
  }

  function initAlgo(algo) {
    const state = Engine.getState();
    state.algo  = algo;
    Engine.reset();

    UI.renderPseudocode(algo);
    UI.updateComplexity(algo);

    const titleMap = {
      bubble: 'Bubble Sort', selection: 'Selection Sort', insertion: 'Insertion Sort',
      merge: 'Merge Sort', quick: 'Quick Sort', heap: 'Heap Sort',
      dijkstra: "Dijkstra's Algorithm", astar: 'A* Search', bfs: 'BFS', dfs: 'DFS',
      fibonacci: 'Fibonacci', knapsack: '0/1 Knapsack', lcs: 'LCS',
    };
    const titleId = { sorting: 'sortingTitle', pathfinding: 'pathTitle', dp: 'dpTitle' };
    const el = document.getElementById(titleId[state.category]);
    if (el && titleMap[algo]) el.textContent = titleMap[algo];

    switch (state.category) {
      case 'sorting':     buildSortingViz(); break;
      case 'pathfinding': buildPathGrid();   break;
      case 'dp':          buildDPViz();      break;
    }
  }

  /* ========================================================
     SAVE / LOAD
     ======================================================== */
  function saveState() {
    const state = Engine.getState();
    const save = {
      category: state.category,
      algo:     state.algo,
      step:     state.currentStep,
      speed:    state.speed,
      theme:    document.documentElement.dataset.theme,
      arraySize: document.getElementById('arraySizeSlider')?.value,
    };
    localStorage.setItem('aviz-state', JSON.stringify(save));
    showToast('💾 State saved');
  }

  function loadState() {
    const raw = localStorage.getItem('aviz-state');
    if (!raw) { showToast('No saved state found'); return; }
    try {
      const save = JSON.parse(raw);
      if (save.theme) applyTheme(save.theme);
      if (save.arraySize) {
        const sl = document.getElementById('arraySizeSlider');
        if (sl) { sl.value = save.arraySize; document.getElementById('arraySizeVal').textContent = save.arraySize; }
      }
      if (save.speed) {
        Engine.setSpeed(save.speed);
        const sp = document.getElementById('speedSlider');
        if (sp) sp.value = save.speed;
        const sv = document.getElementById('speedVal');
        if (sv) sv.textContent = `${save.speed}×`;
      }
      if (save.category) setActiveCategory(save.category);
      if (save.algo) {
        Engine.getState().algo = save.algo;
        document.querySelectorAll('.algo-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.algo === save.algo);
        });
        AppController.initAlgo(save.algo);
      }
      showToast('📂 State loaded');
    } catch (e) {
      showToast('Error loading state');
    }
  }

  /* ========================================================
     PATHFINDING "RUN" HOOK
     — The play button runs pathfinding from scratch if no steps
     ======================================================== */
  function hookPathfindingPlay() {
    const origPlay = Engine.play.bind(Engine);
    // Override play when category is pathfinding and steps are empty
    const originalToggle = Engine.togglePlay.bind(Engine);
    Engine.togglePlay = function() {
      const state = Engine.getState();
      if (state.category === 'pathfinding' && state.steps.length === 0) {
        buildPathSteps();
        return;
      }
      originalToggle();
    };
  }

  return { buildSortingViz, buildPathGrid, renderPathGrid, buildPathSteps, buildDPViz, buildCompareViz, initCategory, initAlgo, saveState, loadState };
})();

/* ============================================================
   BOOT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Init all control bindings
  initControls();
  initSortingControls();
  initPathfindingControls();
  initDPControls();
  initTabs();
  initAlgoButtons();
  initSidebarCollapse();
  initTheme();
  initKeyboard();
  initModal();
  initSaveLoad();

  // Hook pathfinding play override
  AppController.hookPathfindingPlay && AppController.hookPathfindingPlay();

  // Override play to handle pathfinding
  const origToggle = Engine.togglePlay.bind(Engine);
  Engine.togglePlay = function () {
    const state = Engine.getState();
    if (state.category === 'pathfinding' && state.steps.length === 0) {
      AppController.buildPathSteps();
      return;
    }
    origToggle();
  };

  // Boot default: sorting → bubble sort
  AppController.initCategory('sorting');

  // Welcome toast
  showToast('🚀 AlgoViz loaded! Press ? for shortcuts.', 3000);
});
