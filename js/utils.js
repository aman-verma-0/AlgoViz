/* ============================================================
   utils.js — Shared helpers
   ============================================================ */

/**
 * Generate a random integer array of given size, values 5–100
 */
function randomArray(size) {
  return Array.from({ length: size }, () => Math.floor(Math.random() * 96) + 5);
}

/**
 * Clamp a number between min and max
 */
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

/**
 * Delay helper (returns a Promise that resolves after `ms` ms)
 */
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/**
 * Show a toast notification for `duration` ms
 */
function showToast(msg, duration = 2000) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._tid);
  el._tid = setTimeout(() => el.classList.remove('show'), duration);
}

/**
 * Pop-animate a stat badge
 */
function popBadge(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth; // reflow
  el.classList.add('pop');
}

/**
 * Deep clone a value (JSON-safe)
 */
function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

/**
 * Map a speed slider value (1–10) to an interval in ms
 * Higher speed → shorter interval
 */
function speedToMs(speed) {
  // speed 1 = 900ms, speed 10 = 20ms  (exponential feel)
  return Math.round(900 / Math.pow(speed, 1.4));
}

/**
 * Swap two elements in an array (in-place)
 */
function swap(arr, i, j) { [arr[i], arr[j]] = [arr[j], arr[i]]; }

/**
 * Return complexity metadata for each algorithm
 */
const COMPLEXITY = {
  bubble:    { avg:'O(n²)',      best:'O(n)',        worst:'O(n²)',      space:'O(1)',    stable:'Yes' },
  selection: { avg:'O(n²)',      best:'O(n²)',       worst:'O(n²)',      space:'O(1)',    stable:'No'  },
  insertion: { avg:'O(n²)',      best:'O(n)',        worst:'O(n²)',      space:'O(1)',    stable:'Yes' },
  merge:     { avg:'O(n log n)', best:'O(n log n)', worst:'O(n log n)', space:'O(n)',   stable:'Yes' },
  quick:     { avg:'O(n log n)', best:'O(n log n)', worst:'O(n²)',      space:'O(log n)',stable:'No' },
  heap:      { avg:'O(n log n)', best:'O(n log n)', worst:'O(n log n)', space:'O(1)',   stable:'No'  },
  dijkstra:  { avg:'O(E log V)', best:'O(E log V)', worst:'O(E log V)', space:'O(V)',   stable:'—'   },
  astar:     { avg:'O(E)',       best:'O(E)',        worst:'O(E log V)', space:'O(V)',   stable:'—'   },
  bfs:       { avg:'O(V + E)',   best:'O(1)',        worst:'O(V + E)',   space:'O(V)',   stable:'—'   },
  dfs:       { avg:'O(V + E)',   best:'O(1)',        worst:'O(V + E)',   space:'O(V)',   stable:'—'   },
  fibonacci: { avg:'O(n)',       best:'O(n)',        worst:'O(n)',       space:'O(n)',   stable:'—'   },
  knapsack:  { avg:'O(nW)',      best:'O(nW)',       worst:'O(nW)',      space:'O(nW)',  stable:'—'   },
  lcs:       { avg:'O(mn)',      best:'O(mn)',       worst:'O(mn)',      space:'O(mn)',  stable:'—'   },
};

/**
 * Pseudocode strings per algorithm
 */
const PSEUDOCODE = {
  bubble: `procedure bubbleSort(A):
  n ← length(A)
  repeat
    swapped ← false
    for i ← 0 to n−2 do
      if A[i] > A[i+1] then
        swap(A[i], A[i+1])
        swapped ← true
    n ← n − 1
  until not swapped`,

  selection: `procedure selectionSort(A):
  n ← length(A)
  for i ← 0 to n−1 do
    minIdx ← i
    for j ← i+1 to n−1 do
      if A[j] < A[minIdx] then
        minIdx ← j
    if minIdx ≠ i then
      swap(A[i], A[minIdx])`,

  insertion: `procedure insertionSort(A):
  for i ← 1 to length(A)−1 do
    key ← A[i]
    j ← i − 1
    while j ≥ 0 and A[j] > key do
      A[j+1] ← A[j]
      j ← j − 1
    A[j+1] ← key`,

  merge: `procedure mergeSort(A, l, r):
  if l < r then
    m ← (l + r) / 2
    mergeSort(A, l, m)
    mergeSort(A, m+1, r)
    merge(A, l, m, r)

procedure merge(A, l, m, r):
  copy left and right halves
  merge back in sorted order`,

  quick: `procedure quickSort(A, lo, hi):
  if lo < hi then
    p ← partition(A, lo, hi)
    quickSort(A, lo, p−1)
    quickSort(A, p+1, hi)

procedure partition(A, lo, hi):
  pivot ← A[hi]
  i ← lo − 1
  for j ← lo to hi−1 do
    if A[j] ≤ pivot then
      i ← i + 1
      swap(A[i], A[j])
  swap(A[i+1], A[hi])
  return i + 1`,

  heap: `procedure heapSort(A):
  buildMaxHeap(A)
  for i ← n−1 downto 1 do
    swap(A[0], A[i])
    heapify(A, 0, i)

procedure heapify(A, i, n):
  largest ← i
  l ← 2i+1 ; r ← 2i+2
  if l < n and A[l] > A[largest]: largest ← l
  if r < n and A[r] > A[largest]: largest ← r
  if largest ≠ i:
    swap(A[i], A[largest])
    heapify(A, largest, n)`,

  dijkstra: `procedure dijkstra(graph, src):
  dist[src] ← 0
  pq ← MinPriorityQueue()
  pq.insert(src, 0)
  while pq not empty:
    u ← pq.extractMin()
    for each neighbour v of u:
      if dist[u] + w(u,v) < dist[v]:
        dist[v] ← dist[u] + w(u,v)
        prev[v] ← u
        pq.decreaseKey(v, dist[v])`,

  astar: `procedure aStar(start, goal):
  open ← {start}
  gScore[start] ← 0
  fScore[start] ← h(start, goal)
  while open not empty:
    current ← node in open with min fScore
    if current = goal: return path
    for neighbour of current:
      tentative_g ← gScore[current] + d(current, neighbour)
      if tentative_g < gScore[neighbour]:
        gScore[neighbour] ← tentative_g
        fScore[neighbour] ← gScore[neighbour] + h(neighbour, goal)
        open.add(neighbour)`,

  bfs: `procedure BFS(graph, start):
  queue ← [start]
  visited ← {start}
  while queue not empty:
    v ← queue.dequeue()
    for each neighbour u of v:
      if u not in visited:
        visited.add(u)
        queue.enqueue(u)`,

  dfs: `procedure DFS(graph, start):
  stack ← [start]
  visited ← {}
  while stack not empty:
    v ← stack.pop()
    if v not in visited:
      visited.add(v)
      for each neighbour u of v:
        if u not in visited:
          stack.push(u)`,

  fibonacci: `procedure fibonacci(n):
  dp[0] ← 0
  dp[1] ← 1
  for i ← 2 to n do
    dp[i] ← dp[i−1] + dp[i−2]
  return dp[n]`,

  knapsack: `procedure knapsack(weights, values, W):
  n ← length(weights)
  dp[0..n][0..W] ← 0
  for i ← 1 to n do
    for w ← 0 to W do
      if weights[i−1] ≤ w:
        dp[i][w] ← max(values[i−1] + dp[i−1][w−weights[i−1]],
                        dp[i−1][w])
      else:
        dp[i][w] ← dp[i−1][w]
  return dp[n][W]`,

  lcs: `procedure LCS(X, Y):
  m ← length(X) ; n ← length(Y)
  dp[0..m][0..n] ← 0
  for i ← 1 to m do
    for j ← 1 to n do
      if X[i−1] = Y[j−1]:
        dp[i][j] ← dp[i−1][j−1] + 1
      else:
        dp[i][j] ← max(dp[i−1][j], dp[i][j−1])
  return dp[m][n]`,
};

/**
 * Step explanation generator — returns a human readable string for a step
 */
function explainStep(step) {
  if (!step) return 'Ready.';
  switch (step.type) {
    case 'compare': return `Comparing indices ${step.indices[0]} and ${step.indices[1]}: values ${step.values ? step.values.join(' vs ') : ''}.`;
    case 'swap':    return `Swapping values at indices ${step.indices[0]} and ${step.indices[1]}.`;
    case 'sorted':  return `Index ${step.indices[0]} is now in its final sorted position.`;
    case 'pivot':   return `Pivot selected at index ${step.indices[0]} with value ${step.values ? step.values[0] : ''}.`;
    case 'overwrite': return `Setting index ${step.indices[0]} to value ${step.values ? step.values[0] : ''}.`;
    case 'visit':   return `Visiting node (${step.indices[0]}, ${step.indices[1]}).`;
    case 'path':    return `Path node at (${step.indices[0]}, ${step.indices[1]}).`;
    case 'dp-fill': return `Filling dp[${step.indices[0]}][${step.indices[1] !== undefined ? step.indices[1] : ''}] = ${step.values ? step.values[0] : '?'}.`;
    default:        return `Step: ${step.type}`;
  }
}
