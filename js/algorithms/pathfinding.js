/* ============================================================
   pathfinding.js — Step generators for grid pathfinding algos
   Steps: { type:'visit'|'path'|'done', indices:[row,col] }
   ============================================================ */

const PATH_ROWS = 20, PATH_COLS = 42;

/**
 * Build adjacency list for a grid given a wall set
 */
function getNeighbors(row, col, rows, cols, walls) {
  const dirs = [[0,1],[1,0],[0,-1],[-1,0]];
  const result = [];
  for (const [dr, dc] of dirs) {
    const nr = row + dr, nc = col + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !walls.has(`${nr},${nc}`))
      result.push([nr, nc]);
  }
  return result;
}

function key(r, c) { return `${r},${c}`; }

/**
 * Dijkstra / BFS (BFS = equal weights => Dijkstra with unit costs)
 */
function generateDijkstraSteps(startRow, startCol, endRow, endCol, walls, rows = PATH_ROWS, cols = PATH_COLS) {
  const steps = [];
  const dist = {}, prev = {};
  const visited = new Set();

  // Min-heap simulation using a sorted array (fine for grid sizes)
  const pq = [[0, startRow, startCol]];
  dist[key(startRow, startCol)] = 0;

  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0]);
    const [d, r, c] = pq.shift();
    const k = key(r, c);
    if (visited.has(k)) continue;
    visited.add(k);
    steps.push({ type: 'visit', indices: [r, c] });

    if (r === endRow && c === endCol) break;

    for (const [nr, nc] of getNeighbors(r, c, rows, cols, walls)) {
      const nk = key(nr, nc);
      const nd = d + 1;
      if (dist[nk] === undefined || nd < dist[nk]) {
        dist[nk] = nd;
        prev[nk] = [r, c];
        pq.push([nd, nr, nc]);
      }
    }
  }

  // Trace path
  let cur = key(endRow, endCol);
  const path = [];
  while (cur && prev[cur]) {
    const [pr, pc] = prev[cur].toString().split ? prev[cur] : [prev[cur][0], prev[cur][1]];
    path.unshift([...prev[cur]]);
    cur = key(prev[cur][0], prev[cur][1]);
  }
  for (const [r, c] of path) {
    steps.push({ type: 'path', indices: [r, c] });
  }
  steps.push({ type: 'path', indices: [endRow, endCol] });
  steps.push({ type: 'done', indices: [], pathLength: path.length + 1 });
  return steps;
}

/**
 * A* Search
 */
function generateAStarSteps(startRow, startCol, endRow, endCol, walls, rows = PATH_ROWS, cols = PATH_COLS) {
  const steps = [];
  function h(r, c) { return Math.abs(r - endRow) + Math.abs(c - endCol); }

  const open = new Set([key(startRow, startCol)]);
  const gScore = { [key(startRow, startCol)]: 0 };
  const fScore = { [key(startRow, startCol)]: h(startRow, startCol) };
  const prev = {};
  const closed = new Set();

  while (open.size) {
    // Pick node with lowest fScore
    let current = null, bestF = Infinity;
    for (const k of open) {
      if ((fScore[k] ?? Infinity) < bestF) { bestF = fScore[k]; current = k; }
    }
    if (!current) break;
    const [cr, cc] = current.split(',').map(Number);
    if (cr === endRow && cc === endCol) break;

    open.delete(current);
    closed.add(current);
    steps.push({ type: 'visit', indices: [cr, cc] });

    for (const [nr, nc] of getNeighbors(cr, cc, rows, cols, walls)) {
      const nk = key(nr, nc);
      if (closed.has(nk)) continue;
      const tentG = (gScore[current] ?? Infinity) + 1;
      if (tentG < (gScore[nk] ?? Infinity)) {
        prev[nk] = [cr, cc];
        gScore[nk] = tentG;
        fScore[nk] = tentG + h(nr, nc);
        open.add(nk);
      }
    }
  }

  // Trace path
  let cur = key(endRow, endCol);
  const path = [];
  while (prev[cur]) {
    path.unshift(prev[cur]);
    cur = key(prev[cur][0], prev[cur][1]);
  }
  for (const [r, c] of path) steps.push({ type: 'path', indices: [r, c] });
  steps.push({ type: 'path', indices: [endRow, endCol] });
  steps.push({ type: 'done', indices: [], pathLength: path.length + 1 });
  return steps;
}

/**
 * BFS
 */
function generateBFSSteps(startRow, startCol, endRow, endCol, walls, rows = PATH_ROWS, cols = PATH_COLS) {
  const steps = [];
  const visited = new Set([key(startRow, startCol)]);
  const queue = [[startRow, startCol]];
  const prev = {};
  let found = false;

  while (queue.length && !found) {
    const [r, c] = queue.shift();
    steps.push({ type: 'visit', indices: [r, c] });
    if (r === endRow && c === endCol) { found = true; break; }
    for (const [nr, nc] of getNeighbors(r, c, rows, cols, walls)) {
      const nk = key(nr, nc);
      if (!visited.has(nk)) {
        visited.add(nk);
        prev[nk] = [r, c];
        queue.push([nr, nc]);
      }
    }
  }

  let cur = key(endRow, endCol);
  const path = [];
  while (prev[cur]) { path.unshift(prev[cur]); cur = key(prev[cur][0], prev[cur][1]); }
  for (const [r, c] of path) steps.push({ type: 'path', indices: [r, c] });
  steps.push({ type: 'path', indices: [endRow, endCol] });
  steps.push({ type: 'done', indices: [], pathLength: path.length + 1 });
  return steps;
}

/**
 * DFS
 */
function generateDFSSteps(startRow, startCol, endRow, endCol, walls, rows = PATH_ROWS, cols = PATH_COLS) {
  const steps = [];
  const visited = new Set();
  const prev = {};
  let found = false;

  function dfs(r, c) {
    if (found) return;
    const k = key(r, c);
    if (visited.has(k)) return;
    visited.add(k);
    steps.push({ type: 'visit', indices: [r, c] });
    if (r === endRow && c === endCol) { found = true; return; }
    for (const [nr, nc] of getNeighbors(r, c, rows, cols, walls)) {
      const nk = key(nr, nc);
      if (!visited.has(nk)) { prev[nk] = [r, c]; dfs(nr, nc); }
    }
  }
  dfs(startRow, startCol);

  let cur = key(endRow, endCol);
  const path = [];
  while (prev[cur]) { path.unshift(prev[cur]); cur = key(prev[cur][0], prev[cur][1]); }
  for (const [r, c] of path) steps.push({ type: 'path', indices: [r, c] });
  steps.push({ type: 'path', indices: [endRow, endCol] });
  steps.push({ type: 'done', indices: [], pathLength: path.length + 1 });
  return steps;
}

/**
 * Dispatcher
 */
function generatePathSteps(algo, startRow, startCol, endRow, endCol, walls, rows, cols) {
  switch (algo) {
    case 'dijkstra': return generateDijkstraSteps(startRow, startCol, endRow, endCol, walls, rows, cols);
    case 'astar':    return generateAStarSteps(startRow, startCol, endRow, endCol, walls, rows, cols);
    case 'bfs':      return generateBFSSteps(startRow, startCol, endRow, endCol, walls, rows, cols);
    case 'dfs':      return generateDFSSteps(startRow, startCol, endRow, endCol, walls, rows, cols);
    default:         return [];
  }
}

/**
 * Recursive Backtracker maze generator — returns a wall Set
 */
function generateMaze(rows, cols) {
  const walls = new Set();
  // Fill all cells as walls
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      walls.add(key(r, c));

  const visited = new Set();
  function carve(r, c) {
    visited.add(key(r, c));
    walls.delete(key(r, c));
    const dirs = [[0,2],[2,0],[0,-2],[-2,0]].sort(() => Math.random() - .5);
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited.has(key(nr, nc))) {
        walls.delete(key(r + dr/2, c + dc/2));
        carve(nr, nc);
      }
    }
  }
  carve(1, 1);
  return walls;
}
