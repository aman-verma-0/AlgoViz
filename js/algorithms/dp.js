/* ============================================================
   dp.js — Step generators for Dynamic Programming algorithms
   Steps: { type:'dp-fill', indices:[i,j?], values:[val], dep:[[r,c],...] }
   ============================================================ */

/**
 * Fibonacci DP
 */
function generateFibonacciSteps(n) {
  const steps = [];
  const dp = new Array(n + 1).fill(0);
  dp[0] = 0;
  steps.push({ type: 'dp-fill', indices: [0], values: [0], dep: [], table: [...dp], dims: [1, n + 1] });
  if (n >= 1) {
    dp[1] = 1;
    steps.push({ type: 'dp-fill', indices: [1], values: [1], dep: [], table: [...dp], dims: [1, n + 1] });
  }
  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
    steps.push({
      type: 'dp-fill',
      indices: [i], values: [dp[i]],
      dep: [[i - 1], [i - 2]],
      table: [...dp], dims: [1, n + 1],
      answer: dp[n]
    });
  }
  return steps;
}

/**
 * 0/1 Knapsack DP
 */
function generateKnapsackSteps(weights, values, W) {
  const n = weights.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
  const steps = [];

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= W; w++) {
      const dep = [[i - 1, w]];
      if (weights[i - 1] <= w) {
        dp[i][w] = Math.max(values[i - 1] + dp[i - 1][w - weights[i - 1]], dp[i - 1][w]);
        dep.push([i - 1, w - weights[i - 1]]);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
      steps.push({
        type: 'dp-fill',
        indices: [i, w], values: [dp[i][w]],
        dep,
        table: dp.map(r => [...r]),
        dims: [n + 1, W + 1],
        answer: dp[n][W]
      });
    }
  }
  return steps;
}

/**
 * Longest Common Subsequence DP
 */
function generateLCSSteps(X, Y) {
  const m = X.length, n = Y.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const steps = [];

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const dep = [];
      if (X[i - 1] === Y[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        dep.push([i - 1, j - 1]);
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        dep.push([i - 1, j], [i, j - 1]);
      }
      steps.push({
        type: 'dp-fill',
        indices: [i, j], values: [dp[i][j]],
        dep,
        table: dp.map(r => [...r]),
        dims: [m + 1, n + 1],
        rowLabels: [' ', ...X.split('')],
        colLabels: [' ', ...Y.split('')],
        answer: dp[m][n]
      });
    }
  }
  return steps;
}

/**
 * Dispatcher
 */
function generateDPSteps(algo, params) {
  switch (algo) {
    case 'fibonacci': return generateFibonacciSteps(params.n);
    case 'knapsack':  return generateKnapsackSteps(params.weights, params.values, params.W);
    case 'lcs':       return generateLCSSteps(params.X, params.Y);
    default:          return [];
  }
}
