/* ============================================================
   animationEngine.js — Core animation controller
   Drives step-by-step playback for all visualizer types.
   ============================================================ */

const Engine = (() => {
  /* ---- Global state ---- */
  const state = {
    steps: [],
    currentStep: 0,
    isPlaying: false,
    speed: 5,          // 1–10
    category: 'sorting', // sorting | pathfinding | dp | compare
    algo: 'bubble',
    data: {},          // raw data (array, grid, params)
    stats: { comparisons: 0, swaps: 0 },
    rafId: null,
    lastTs: 0,
  };

  /* ---- Public API ---- */
  function getState() { return state; }

  function setSteps(steps) {
    state.steps = steps;
    state.currentStep = 0;
    state.stats = { comparisons: 0, swaps: 0 };
    UI.updateTimeline();
    UI.updateStepCounter();
  }

  function play() {
    if (state.isPlaying) return;
    if (state.currentStep >= state.steps.length) { reset(); return; }
    state.isPlaying = true;
    UI.setPlayIcon(true);
    scheduleNext();
  }

  function pause() {
    state.isPlaying = false;
    UI.setPlayIcon(false);
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  }

  function togglePlay() { state.isPlaying ? pause() : play(); }

  function reset() {
    pause();
    state.currentStep = 0;
    state.stats = { comparisons: 0, swaps: 0 };
    Renderer.resetVisual(state);
    UI.updateTimeline();
    UI.updateStepCounter();
    UI.updateStats(state);
  }

  function nextStep() {
    if (state.currentStep >= state.steps.length) return;
    const step = state.steps[state.currentStep];
    Renderer.applyStep(step, state);
    accumulateStats(step);
    state.currentStep++;
    UI.updateTimeline();
    UI.updateStepCounter();
    UI.updateStats(state);
    UI.updateExplanation(step);
    UI.highlightPseudocode(step);
  }

  function prevStep() {
    if (state.currentStep <= 0) return;
    state.currentStep--;
    // Re-render from scratch up to currentStep
    Renderer.resetVisual(state);
    state.stats = { comparisons: 0, swaps: 0 };
    for (let i = 0; i < state.currentStep; i++) {
      const s = state.steps[i];
      Renderer.applyStep(s, state, true); // silent=true skips animations
      accumulateStats(s);
    }
    UI.updateTimeline();
    UI.updateStepCounter();
    UI.updateStats(state);
    UI.updateExplanation(state.steps[state.currentStep]);
    UI.highlightPseudocode(state.steps[state.currentStep]);
  }

  function jumpToStep(idx) {
    pause();
    const target = clamp(idx, 0, state.steps.length);
    Renderer.resetVisual(state);
    state.stats = { comparisons: 0, swaps: 0 };
    for (let i = 0; i < target; i++) {
      Renderer.applyStep(state.steps[i], state, true);
      accumulateStats(state.steps[i]);
    }
    state.currentStep = target;
    UI.updateTimeline();
    UI.updateStepCounter();
    UI.updateStats(state);
    const step = state.steps[Math.max(0, target - 1)];
    UI.updateExplanation(step);
    UI.highlightPseudocode(step);
  }

  function setSpeed(s) { state.speed = s; }

  /* ---- Internal scheduling ---- */
  function scheduleNext() {
    if (!state.isPlaying) return;
    const interval = speedToMs(state.speed);
    const now = performance.now();
    const elapsed = now - state.lastTs;
    const wait = Math.max(0, interval - elapsed);

    state.rafId = setTimeout(() => {
      if (!state.isPlaying) return;
      if (state.currentStep >= state.steps.length) {
        pause();
        showToast('✅ Algorithm complete!');
        return;
      }
      state.lastTs = performance.now();
      nextStep();
      scheduleNext();
    }, wait);
  }

  /* ---- Stat accumulation ---- */
  function accumulateStats(step) {
    if (!step) return;
    if (step.type === 'compare') state.stats.comparisons++;
    if (step.type === 'swap')    state.stats.swaps++;
  }

  return { getState, setSteps, play, pause, togglePlay, reset, nextStep, prevStep, jumpToStep, setSpeed };
})();

/* ============================================================
   Renderer — applies steps to the DOM
   ============================================================ */
const Renderer = (() => {

  /* ---- SORTING ---- */
  function resetSortViz(state, containerId = 'sortViz') {
    const container = document.getElementById(containerId);
    if (!container || !state.data.array) return;
    container.innerHTML = '';
    const arr = state.data.array;
    const maxVal = Math.max(...arr);
    arr.forEach((val, i) => {
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.height = `${(val / maxVal) * 100}%`;
      bar.style.background = 'var(--bar-default)';
      bar.dataset.idx = i;
      bar.style.animationDelay = `${i * 8}ms`;
      container.appendChild(bar);
    });
  }

  function applySortStep(step, state, silent = false, containerId = 'sortViz') {
    const container = document.getElementById(containerId);
    if (!container) return;
    const bars = container.querySelectorAll('.bar');
    if (!bars.length) return;

    // Reset non-sorted bars to default
    bars.forEach((b, i) => {
      if (step.sortedSet && step.sortedSet.includes(i)) {
        b.className = 'bar sorted';
      } else {
        b.className = 'bar';
        b.style.background = 'var(--bar-default)';
      }
    });

    if (step.type === 'compare') {
      step.indices.forEach(i => { if (bars[i]) { bars[i].className = 'bar comparing' + (silent ? '' : ' anim-compare'); } });
    }
    else if (step.type === 'swap') {
      if (bars[step.indices[0]] && bars[step.indices[1]]) {
        const h0 = bars[step.indices[0]].style.height;
        const h1 = bars[step.indices[1]].style.height;
        bars[step.indices[0]].style.height = h1;
        bars[step.indices[1]].style.height = h0;
        if (!silent) {
          bars[step.indices[0]].classList.add('swapping');
          bars[step.indices[1]].classList.add('swapping');
        }
      }
      // Also update internal array heights
      swap(state.data.array, step.indices[0], step.indices[1]);
    }
    else if (step.type === 'overwrite') {
      // Merge sort overwrites
      const idx = step.indices[0], val = step.values[0];
      state.data.array[idx] = val;
      const maxVal = Math.max(...state.data.array);
      if (bars[idx]) bars[idx].style.height = `${(val / maxVal) * 100}%`;
    }
    else if (step.type === 'pivot') {
      step.indices.forEach(i => { if (bars[i]) bars[i].className = 'bar pivot'; });
    }
    else if (step.type === 'sorted') {
      const idxArr = Array.isArray(step.indices[0]) ? step.indices : [step.indices].flat();
      idxArr.forEach(i => { if (bars[i] !== undefined) bars[i].className = 'bar sorted'; });
    }
  }

  /* ---- PATHFINDING ---- */
  function applyPathStep(step, state, silent = false) {
    if (step.type === 'visit') {
      const cell = document.querySelector(`[data-r="${step.indices[0]}"][data-c="${step.indices[1]}"]`);
      if (cell && !cell.classList.contains('start') && !cell.classList.contains('end')) {
        cell.classList.add('visited');
        state.stats.comparisons++;
      }
    }
    else if (step.type === 'path') {
      const cell = document.querySelector(`[data-r="${step.indices[0]}"][data-c="${step.indices[1]}"]`);
      if (cell && !cell.classList.contains('start') && !cell.classList.contains('end')) {
        cell.classList.remove('visited');
        cell.classList.add('path');
      }
    }
    else if (step.type === 'done') {
      document.getElementById('pathLength').textContent = `Path: ${step.pathLength ?? '—'}`;
    }
  }

  function resetPathViz(state) {
    document.querySelectorAll('.cell').forEach(c => {
      c.classList.remove('visited', 'path', 'open');
    });
    document.getElementById('pathLength').textContent = 'Path: —';
  }

  /* ---- DP ---- */
  function applyDPStep(step, state, silent = false) {
    if (step.type !== 'dp-fill') return;
    const container = document.getElementById('dpViz');
    if (!container) return;
    renderDPTable(step, container);
  }

  function renderDPTable(step, container) {
    // Re-render full table from step snapshot
    container.innerHTML = '';
    const table = document.createElement('table');
    table.className = 'dp-table';
    const { table: dpData, dims, rowLabels, colLabels } = step;

    if (dims[0] === 1) {
      // 1D (Fibonacci)
      const thead = table.createTHead();
      const hrow = thead.insertRow();
      hrow.insertCell().textContent = 'i';
      dpData.forEach((_, i) => { hrow.insertCell().textContent = i; });

      const tbody = table.createTBody();
      const drow = tbody.insertRow();
      drow.insertCell().textContent = 'dp[i]';
      dpData.forEach((val, i) => {
        const td = drow.insertCell();
        td.textContent = val === 0 && i > 0 && step.indices[0] < i ? '' : val;
        if (i === step.indices[0])         td.classList.add('dp-active');
        else if (step.dep && step.dep.some(d => d[0] === i)) td.classList.add('dp-dependency');
        else if (val > 0 || i === 0)        td.classList.add('dp-filled');
      });
    } else {
      // 2D (Knapsack / LCS)
      const thead = table.createTHead();
      const hrow = thead.insertRow();
      hrow.insertCell().textContent = rowLabels ? '' : 'i\\w';
      dpData[0].forEach((_, j) => {
        const th = document.createElement('th');
        th.textContent = colLabels ? colLabels[j] : j;
        hrow.appendChild(th);
      });

      const tbody = table.createTBody();
      dpData.forEach((row, i) => {
        const tr = tbody.insertRow();
        const th = document.createElement('th');
        th.textContent = rowLabels ? rowLabels[i] : i;
        tr.appendChild(th);
        row.forEach((val, j) => {
          const td = tr.insertCell();
          const isActive = step.indices[0] === i && step.indices[1] === j;
          const isDep    = step.dep && step.dep.some(d => d[0] === i && d[1] === j);
          const isFilled = val > 0 || (i === 0 || j === 0);
          td.textContent = val;
          if (isActive)  td.classList.add('dp-active');
          else if (isDep)td.classList.add('dp-dependency');
          else if (val > 0) td.classList.add('dp-filled');
        });
      });
    }

    const wrap = document.createElement('div');
    wrap.className = 'dp-table-wrap';
    wrap.appendChild(table);
    container.appendChild(wrap);

    if (step.answer !== undefined) {
      let ans = container.querySelector('.dp-answer');
      if (!ans) { ans = document.createElement('div'); ans.className = 'dp-answer'; container.appendChild(ans); }
      ans.textContent = `Answer: ${step.answer}`;
      document.getElementById('dpAnswer').textContent = `Answer: ${step.answer}`;
    }
  }

  /* ---- MASTER reset / apply ---- */
  function resetVisual(state) {
    if (state.category === 'sorting') {
      state.data.array = [...state.data.originalArray];
      resetSortViz(state);
    } else if (state.category === 'pathfinding') {
      resetPathViz(state);
    } else if (state.category === 'dp') {
      document.getElementById('dpViz').innerHTML = '';
      document.getElementById('dpAnswer').textContent = 'Answer: —';
    } else if (state.category === 'compare') {
      state.data.arrayL = [...state.data.originalArray];
      state.data.arrayR = [...state.data.originalArray];
      resetSortViz({ data: { array: state.data.arrayL } }, 'compareVizL');
      resetSortViz({ data: { array: state.data.arrayR } }, 'compareVizR');
    }
  }

  function applyStep(step, state, silent = false) {
    if (state.category === 'sorting') {
      applySortStep(step, state, silent);
    } else if (state.category === 'pathfinding') {
      applyPathStep(step, state, silent);
    } else if (state.category === 'dp') {
      applyDPStep(step, state, silent);
    } else if (state.category === 'compare') {
      // Compare uses two separate step streams
      if (step._side === 'L') applySortStep(step, { data: state.data.stateL.data }, silent, 'compareVizL');
      else                    applySortStep(step, { data: state.data.stateR.data }, silent, 'compareVizR');
    }
  }

  return { resetVisual, applyStep, resetSortViz, renderDPTable };
})();

/* ============================================================
   UI — DOM update helpers
   ============================================================ */
const UI = (() => {

  function updateTimeline() {
    const { steps, currentStep } = Engine.getState();
    const slider = document.getElementById('timelineSlider');
    const maxEl  = document.getElementById('timelineMax');
    if (slider) { slider.max = steps.length; slider.value = currentStep; }
    if (maxEl)  maxEl.textContent = steps.length;
  }

  function updateStepCounter() {
    const { steps, currentStep, category } = Engine.getState();
    const ids = { sorting: 'stepCounter', pathfinding: 'pathStepCounter', dp: 'dpStepCounter', compare: 'compareStepL' };
    const el = document.getElementById(ids[category] || 'stepCounter');
    if (el) { el.textContent = `Step: ${currentStep} / ${steps.length}`; popBadge(el.id); }
  }

  function updateStats(state) {
    const { stats, category } = state;
    if (category === 'sorting') {
      const cmpEl = document.getElementById('comparisons');
      const swpEl = document.getElementById('swaps');
      if (cmpEl) cmpEl.textContent = `Comparisons: ${stats.comparisons}`;
      if (swpEl) swpEl.textContent = `Swaps: ${stats.swaps}`;
    } else if (category === 'pathfinding') {
      const vis = document.getElementById('nodesVisited');
      if (vis) vis.textContent = `Visited: ${stats.comparisons}`;
    }
  }

  function setPlayIcon(playing) {
    const btn = document.getElementById('playPauseBtn');
    if (!btn) return;
    btn.textContent = playing ? '⏸' : '▶';
    btn.classList.toggle('playing', playing);
    btn.classList.toggle('paused',  !playing);
    btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  function updateExplanation(step) {
    const el = document.getElementById('explanationText');
    if (el) el.textContent = explainStep(step);
  }

  function highlightPseudocode(step) {
    const pre = document.getElementById('pseudocodePre');
    if (!pre) return;
    const lines = pre.querySelectorAll('.line');
    lines.forEach(l => l.classList.remove('active-line'));
    if (!step) return;
    // Map step type to approximate pseudocode line index
    const map = { compare: 4, swap: 5, sorted: 7, pivot: 2, overwrite: 6, 'dp-fill': 3, visit: 3, path: 5 };
    const lineIdx = map[step.type];
    if (lineIdx !== undefined && lines[lineIdx]) lines[lineIdx].classList.add('active-line');
  }

  function renderPseudocode(algoKey) {
    const pre = document.getElementById('pseudocodePre');
    if (!pre) return;
    const code = PSEUDOCODE[algoKey] || '';
    pre.innerHTML = code.split('\n').map((l, i) =>
      `<span class="line" data-line="${i}">${escapeHtml(l)}</span>`
    ).join('\n');
  }

  function updateComplexity(algoKey) {
    const c = COMPLEXITY[algoKey] || {};
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || '—'; };
    set('timeAvg',   c.avg);
    set('timeBest',  c.best);
    set('timeWorst', c.worst);
    set('spaceComp', c.space);
    set('stable',    c.stable);
  }

  function escapeHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  return { updateTimeline, updateStepCounter, updateStats, setPlayIcon, updateExplanation, highlightPseudocode, renderPseudocode, updateComplexity };
})();
