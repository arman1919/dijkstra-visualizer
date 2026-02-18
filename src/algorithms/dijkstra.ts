// Graph data types and Dijkstra's algorithm for adjacency-list graphs

export interface GraphNode {
  id: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight: number;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface DijkstraStep {
  type: 'visit' | 'update' | 'shortest-path' | 'done';
  currentNode: string;
  neighborNode?: string;
  newDist?: number;
  distances: Record<string, number>;
  visited: Set<string>;
  previous: Record<string, string | null>;
  shortestPath?: string[];
  description: string;
  codeLine?: number;
}

/**
 * Builds an adjacency list from the edge list.
 */
function buildAdjacencyList(
  nodes: GraphNode[],
  edges: GraphEdge[]
): Record<string, { neighbor: string; weight: number }[]> {
  const adj: Record<string, { neighbor: string; weight: number }[]> = {};
  for (const node of nodes) {
    adj[node.id] = [];
  }
  for (const edge of edges) {
    adj[edge.from].push({ neighbor: edge.to, weight: edge.weight });
    adj[edge.to].push({ neighbor: edge.from, weight: edge.weight });
  }
  return adj;
}

/**
 * Runs Dijkstra's algorithm and returns an array of steps for animation.
 * Each step represents one action the algorithm performs.
 */
export function dijkstraSteps(
  graph: Graph,
  startId: string,
  endId: string
): DijkstraStep[] {
  const steps: DijkstraStep[] = [];
  const adj = buildAdjacencyList(graph.nodes, graph.edges);

  // Initialize distances
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const visited = new Set<string>();

  for (const node of graph.nodes) {
    distances[node.id] = Infinity;
    previous[node.id] = null;
  }
  distances[startId] = 0;

  while (true) {
    // Find the unvisited node with the smallest distance
    let currentNode: string | null = null;
    let minDist = Infinity;
    for (const node of graph.nodes) {
      if (!visited.has(node.id) && distances[node.id] < minDist) {
        minDist = distances[node.id];
        currentNode = node.id;
      }
    }

    // If no reachable unvisited node, we're done
    if (currentNode === null) break;

    // Visit the current node
    visited.add(currentNode);

    steps.push({
      type: 'visit',
      currentNode,
      distances: { ...distances },
      visited: new Set(visited),
      previous: { ...previous },
      description: `Այցելություն հանգույց ${currentNode} (հեռավորություն = ${distances[currentNode]})`,
      codeLine: 4,
    });

    steps.push({
      type: 'visit',
      currentNode,
      distances: { ...distances },
      visited: new Set(visited),
      previous: { ...previous },
      description: `Հեռացնել ${currentNode} Q-ից`,
      codeLine: 5,
    });

    // If we reached the end, reconstruct the path
    if (currentNode === endId) {
      const path = reconstructPath(previous, endId);
      steps.push({
        type: 'shortest-path',
        currentNode,
        distances: { ...distances },
        visited: new Set(visited),
        previous: { ...previous },
        shortestPath: path,
        description: `Կարճագույն ուղին գտնվել է. ${path.join(' → ')} (ընդհանուր հեռավորություն. ${distances[endId]})`,
        codeLine: 11,
      });
      return steps;
    }

    // Update neighbors
    for (const { neighbor, weight } of adj[currentNode]) {
      if (visited.has(neighbor)) continue;
      const newDist = distances[currentNode] + weight;

      if (newDist < distances[neighbor]) {
        distances[neighbor] = newDist;
        previous[neighbor] = currentNode;

        steps.push({
          type: 'update',
          currentNode,
          neighborNode: neighbor,
          newDist,
          distances: { ...distances },
          visited: new Set(visited),
          previous: { ...previous },
          description: `Թարմացում ${neighbor}. հեռավորություն ${currentNode}(${distances[currentNode]}) + կշիռ(${weight}) = ${newDist}`,
          codeLine: 10,
        });
      } else {
        steps.push({
          type: 'update',
          currentNode,
          neighborNode: neighbor,
          distances: { ...distances },
          visited: new Set(visited),
          previous: { ...previous },
          description: `Հեռավորությունը ${neighbor}-ի համար չի փոխվել (${distances[neighbor]} <= ${newDist})`,
          codeLine: 8,
        });
      }
    }
  }

  // If end node was never reached
  steps.push({
    type: 'done',
    currentNode: '',
    distances: { ...distances },
    visited: new Set(visited),
    previous: { ...previous },
    description: `Ուղի չի գտնվել ${startId}-ից մինչև ${endId}`,
  });

  return steps;
}

/**
 * Reconstructs the shortest path from start to end using the previous map.
 */
function reconstructPath(
  previous: Record<string, string | null>,
  endId: string
): string[] {
  const path: string[] = [];
  let current: string | null = endId;
  while (current !== null) {
    path.unshift(current);
    current = previous[current];
  }
  return path;
}

/**
 * Default graph similar to the reference image.
 */
export function getDefaultGraph(): Graph {
  const nodes: GraphNode[] = [
    { id: 'A', x: 80, y: 100 },
    { id: 'B', x: 320, y: 30 },
    { id: 'C', x: 560, y: 60 },
    { id: 'D', x: 50, y: 260 },
    { id: 'E', x: 250, y: 190 },
    { id: 'F', x: 440, y: 175 },
    { id: 'G', x: 600, y: 250 },
    { id: 'H', x: 230, y: 320 },
    { id: 'I', x: 420, y: 330 },
    { id: 'J', x: 80, y: 430 },
    { id: 'K', x: 320, y: 450 },
    { id: 'L', x: 560, y: 420 },
  ];

  const edges: GraphEdge[] = [
    { from: 'A', to: 'B', weight: 14 },
    { from: 'A', to: 'D', weight: 9 },
    { from: 'A', to: 'E', weight: 12 },
    { from: 'B', to: 'C', weight: 13 },
    { from: 'B', to: 'E', weight: 2 },
    { from: 'B', to: 'F', weight: 7 },
    { from: 'C', to: 'F', weight: 14 },
    { from: 'C', to: 'G', weight: 19 },
    { from: 'D', to: 'E', weight: 7 },
    { from: 'D', to: 'H', weight: 3 },
    { from: 'D', to: 'J', weight: 16 },
    { from: 'E', to: 'F', weight: 11 },
    { from: 'E', to: 'H', weight: 6 },
    { from: 'E', to: 'I', weight: 21 },
    { from: 'F', to: 'G', weight: 6 },
    { from: 'F', to: 'I', weight: 15 },
    { from: 'G', to: 'I', weight: 12 },
    { from: 'G', to: 'L', weight: 15 },
    { from: 'H', to: 'I', weight: 12 },
    { from: 'H', to: 'J', weight: 11 },
    { from: 'H', to: 'K', weight: 4 },
    { from: 'I', to: 'K', weight: 11 },
    { from: 'I', to: 'L', weight: 3 },
    { from: 'J', to: 'K', weight: 8 },
    { from: 'K', to: 'L', weight: 7 },
  ];

  return { nodes, edges };
}

/**
 * Generates a "beautiful" random graph.
 * Uses a grid-based jitter layout to ensure uniform node spacing.
 * Connects nodes primarily to their nearest neighbors to avoid messy long edges.
 */
export function generateRandomGraph(
  nodeCount: number = 10,
  canvasWidth: number = 900,
  canvasHeight: number = 600
): Graph {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const count = Math.max(3, Math.min(nodeCount, 26));
  const nodes: GraphNode[] = [];

  // 1. Grid-based layout for uniform distribution
  // Calculate grid dimensions
  const aspectRatio = canvasWidth / canvasHeight;
  const cols = Math.ceil(Math.sqrt(count * aspectRatio));
  const rows = Math.ceil(count / cols);

  const cellW = canvasWidth / cols;
  const cellH = canvasHeight / rows;

  // Generate all possible cell indices
  const cellIndices: { r: number; c: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cellIndices.push({ r, c });
    }
  }

  // Shuffle cells to pick random positions (if cells > count)
  for (let i = cellIndices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cellIndices[i], cellIndices[j]] = [cellIndices[j], cellIndices[i]];
  }

  // Place nodes
  for (let i = 0; i < count; i++) {
    const { r, c } = cellIndices[i];
    // Center of cell
    const cx = c * cellW + cellW / 2;
    const cy = r * cellH + cellH / 2;

    // Add randomness (jitter), but keep within cell padding
    const jitterX = (Math.random() - 0.5) * (cellW * 0.6);
    const jitterY = (Math.random() - 0.5) * (cellH * 0.6);

    nodes.push({
      id: letters[i],
      x: Math.round(cx + jitterX),
      y: Math.round(cy + jitterY),
    });
  }

  // 2. Connect nodes (Edges)
  // We prefer short edges.
  const edges: GraphEdge[] = [];
  const edgeSet = new Set<string>();

  const addEdge = (u: GraphNode, v: GraphNode) => {
    const key = [u.id, v.id].sort().join('-');
    if (!edgeSet.has(key) && u.id !== v.id) {
      edgeSet.add(key);
      // Weight largely proportional to distance, with some noise
      const dist = Math.sqrt(Math.pow(u.x - v.x, 2) + Math.pow(u.y - v.y, 2));
      const weight = Math.floor(dist / 15) + Math.floor(Math.random() * 5);
      edges.push({ from: u.id, to: v.id, weight: Math.max(1, weight) });
    }
  };

  // Helper: Get distance between nodes
  const getDist = (a: GraphNode, b: GraphNode) =>
    Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2);

  // Strategy: 
  // - Guarantee connectivity: Connect each node to its defined "grid neighbors" if they exist
  // - Or simply: Connect each node to its k nearest neighbors. 

  // Let's use k-nearest neighbors + Minimum Spanning Tree (MST) ensure connectivity without visual clutter.

  // A simple robust approach: 
  // 1. Calculate all pairwise distances.
  // 2. Sort pairs by distance.
  // 3. Use Kruskal's -like approach to add edges until graph is connected.
  // 4. Add a few more short edges to create cycles (loops).

  const allPairs: { u: GraphNode; v: GraphNode; d: number }[] = [];
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      allPairs.push({
        u: nodes[i],
        v: nodes[j],
        d: getDist(nodes[i], nodes[j])
      });
    }
  }

  // Sort by shortest distance first
  allPairs.sort((a, b) => a.d - b.d);

  // Components for Union-Find to track connectivity
  const parent: Record<string, string> = {};
  nodes.forEach(n => parent[n.id] = n.id);

  const find = (id: string): string => {
    if (parent[id] !== id) parent[id] = find(parent[id]);
    return parent[id];
  };

  const union = (id1: string, id2: string) => {
    parent[find(id1)] = find(id2);
  };

  // Pass 1: Add edges to ensure connectivity (MST)
  let edgesCount = 0;
  for (const pair of allPairs) {
    if (find(pair.u.id) !== find(pair.v.id)) {
      union(pair.u.id, pair.v.id);
      addEdge(pair.u, pair.v);
      edgesCount++;
    }
  }

  // Pass 2: Add extra edges for alternative paths (cycles)
  // Only consider relatively short edges to avoid cross-map jumps
  // We take the top X% of closest pairs that aren't already added
  const extraEdgesToAdd = Math.floor(count * 0.5); // Add 50% more edges
  let addedExtra = 0;

  for (const pair of allPairs) {
    if (addedExtra >= extraEdgesToAdd) break;

    // Check if edge roughly already exists or if it's too long compared to avg?
    // Actually simplicity is better: just take next shortest available edges.
    const key = [pair.u.id, pair.v.id].sort().join('-');
    if (!edgeSet.has(key)) {
      // Logic to avoid very sharp triangles or overlapping lines (heuristics)
      // For now, just adding next shortest is usually visually fine.
      addEdge(pair.u, pair.v);
      addedExtra++;
    }
  }

  return { nodes, edges };
}
