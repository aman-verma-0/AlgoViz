/* ============================================================
   sorting.js — Generate step sequences for sorting algorithms
   Each step: { type, indices, values, sortedSet }
   ============================================================ */

/**
 * Bubble Sort — O(n²)
 */
function generateBubbleSteps(arr) {
  const a = [...arr], steps = [], sorted = new Set();
  let n = a.length;
  let swapped;
  do {
    swapped = false;
    for (let i = 0; i < n - 1; i++) {
      steps.push({ type: 'compare', indices: [i, i + 1], values: [a[i], a[i + 1]], sortedSet: [...sorted] });
      if (a[i] > a[i + 1]) {
        swap(a, i, i + 1);
        steps.push({ type: 'swap', indices: [i, i + 1], values: [a[i], a[i + 1]], sortedSet: [...sorted] });
        swapped = true;
      }
    }
    sorted.add(n - 1);
    steps.push({ type: 'sorted', indices: [n - 1], values: [a[n - 1]], sortedSet: [...sorted] });
    n--;
  } while (swapped);
  // Mark remaining as sorted
  for (let i = 0; i < n; i++) {
    sorted.add(i);
    steps.push({ type: 'sorted', indices: [i], values: [a[i]], sortedSet: [...sorted] });
  }
  return steps;
}

/**
 * Selection Sort — O(n²)
 */
function generateSelectionSteps(arr) {
  const a = [...arr], steps = [], sorted = new Set();
  for (let i = 0; i < a.length; i++) {
    let minIdx = i;
    for (let j = i + 1; j < a.length; j++) {
      steps.push({ type: 'compare', indices: [minIdx, j], values: [a[minIdx], a[j]], sortedSet: [...sorted] });
      if (a[j] < a[minIdx]) minIdx = j;
    }
    if (minIdx !== i) {
      swap(a, i, minIdx);
      steps.push({ type: 'swap', indices: [i, minIdx], values: [a[i], a[minIdx]], sortedSet: [...sorted] });
    }
    sorted.add(i);
    steps.push({ type: 'sorted', indices: [i], values: [a[i]], sortedSet: [...sorted] });
  }
  return steps;
}

/**
 * Insertion Sort — O(n²)
 */
function generateInsertionSteps(arr) {
  const a = [...arr], steps = [], sorted = new Set();
  sorted.add(0);
  for (let i = 1; i < a.length; i++) {
    let j = i - 1;
    while (j >= 0 && a[j] > a[j + 1]) {
      steps.push({ type: 'compare', indices: [j, j + 1], values: [a[j], a[j + 1]], sortedSet: [...sorted] });
      swap(a, j, j + 1);
      steps.push({ type: 'swap', indices: [j, j + 1], values: [a[j], a[j + 1]], sortedSet: [...sorted] });
      j--;
    }
    sorted.add(i);
    steps.push({ type: 'sorted', indices: [i], values: [a[i]], sortedSet: [...sorted] });
  }
  return steps;
}

/**
 * Merge Sort — O(n log n)
 */
function generateMergeSteps(arr) {
  const a = [...arr], steps = [];
  const sorted = new Set();

  function merge(l, m, r) {
    const left = a.slice(l, m + 1), right = a.slice(m + 1, r + 1);
    let i = 0, j = 0, k = l;
    while (i < left.length && j < right.length) {
      steps.push({ type: 'compare', indices: [l + i, m + 1 + j], values: [left[i], right[j]], sortedSet: [...sorted] });
      if (left[i] <= right[j]) { a[k] = left[i++]; }
      else                      { a[k] = right[j++]; }
      steps.push({ type: 'overwrite', indices: [k], values: [a[k]], sortedSet: [...sorted] });
      k++;
    }
    while (i < left.length) { a[k] = left[i++]; steps.push({ type: 'overwrite', indices: [k], values: [a[k]], sortedSet: [...sorted] }); k++; }
    while (j < right.length) { a[k] = right[j++]; steps.push({ type: 'overwrite', indices: [k], values: [a[k]], sortedSet: [...sorted] }); k++; }
  }

  function mergeSort(l, r) {
    if (l >= r) return;
    const m = Math.floor((l + r) / 2);
    mergeSort(l, m);
    mergeSort(m + 1, r);
    merge(l, m, r);
    for (let x = l; x <= r; x++) sorted.add(x);
    steps.push({ type: 'sorted', indices: Array.from({ length: r - l + 1 }, (_, x) => l + x), values: [], sortedSet: [...sorted] });
  }

  mergeSort(0, a.length - 1);
  return steps;
}

/**
 * Quick Sort — O(n log n) avg
 */
function generateQuickSteps(arr) {
  const a = [...arr], steps = [], sorted = new Set();

  function partition(lo, hi) {
    const pivot = a[hi];
    steps.push({ type: 'pivot', indices: [hi], values: [pivot], sortedSet: [...sorted] });
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      steps.push({ type: 'compare', indices: [j, hi], values: [a[j], pivot], sortedSet: [...sorted] });
      if (a[j] <= pivot) {
        i++;
        swap(a, i, j);
        if (i !== j) steps.push({ type: 'swap', indices: [i, j], values: [a[i], a[j]], sortedSet: [...sorted] });
      }
    }
    swap(a, i + 1, hi);
    steps.push({ type: 'swap', indices: [i + 1, hi], values: [a[i + 1], a[hi]], sortedSet: [...sorted] });
    return i + 1;
  }

  function quickSort(lo, hi) {
    if (lo >= hi) {
      sorted.add(lo);
      steps.push({ type: 'sorted', indices: [lo], values: [a[lo]], sortedSet: [...sorted] });
      return;
    }
    const p = partition(lo, hi);
    sorted.add(p);
    steps.push({ type: 'sorted', indices: [p], values: [a[p]], sortedSet: [...sorted] });
    quickSort(lo, p - 1);
    quickSort(p + 1, hi);
  }

  quickSort(0, a.length - 1);
  return steps;
}

/**
 * Heap Sort — O(n log n)
 */
function generateHeapSteps(arr) {
  const a = [...arr], steps = [], sorted = new Set();
  const n = a.length;

  function heapify(size, i) {
    let largest = i, l = 2 * i + 1, r = 2 * i + 2;
    if (l < size) {
      steps.push({ type: 'compare', indices: [l, largest], values: [a[l], a[largest]], sortedSet: [...sorted] });
      if (a[l] > a[largest]) largest = l;
    }
    if (r < size) {
      steps.push({ type: 'compare', indices: [r, largest], values: [a[r], a[largest]], sortedSet: [...sorted] });
      if (a[r] > a[largest]) largest = r;
    }
    if (largest !== i) {
      swap(a, i, largest);
      steps.push({ type: 'swap', indices: [i, largest], values: [a[i], a[largest]], sortedSet: [...sorted] });
      heapify(size, largest);
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) heapify(n, i);
  for (let i = n - 1; i > 0; i--) {
    swap(a, 0, i);
    steps.push({ type: 'swap', indices: [0, i], values: [a[0], a[i]], sortedSet: [...sorted] });
    sorted.add(i);
    steps.push({ type: 'sorted', indices: [i], values: [a[i]], sortedSet: [...sorted] });
    heapify(i, 0);
  }
  sorted.add(0);
  steps.push({ type: 'sorted', indices: [0], values: [a[0]], sortedSet: [...sorted] });
  return steps;
}

/**
 * Master dispatcher
 */
function generateSortingSteps(algoName, arr) {
  switch (algoName) {
    case 'bubble':    return generateBubbleSteps(arr);
    case 'selection': return generateSelectionSteps(arr);
    case 'insertion': return generateInsertionSteps(arr);
    case 'merge':     return generateMergeSteps(arr);
    case 'quick':     return generateQuickSteps(arr);
    case 'heap':      return generateHeapSteps(arr);
    default:          return [];
  }
}
