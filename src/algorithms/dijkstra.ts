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
      description: `Visiting node ${currentNode} (distance = ${distances[currentNode]})`,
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
        description: `Shortest path found: ${path.join(' → ')} (total distance: ${distances[endId]})`,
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
          description: `Update ${neighbor}: dist ${currentNode}(${distances[currentNode]}) + weight(${weight}) = ${newDist}`,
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
    description: `No path found from ${startId} to ${endId}`,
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
    { id: 'E', x: 230, y: 180 },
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
 * Generates a random connected graph with nodeCount nodes.
 * Ensures connectivity via a random spanning tree, then adds extra edges.
 * canvasWidth/canvasHeight define the area for node placement.
 */
export function generateRandomGraph(
  nodeCount: number = 10,
  canvasWidth: number = 900,
  canvasHeight: number = 600
): Graph {
  const PADDING = 50;
  const MIN_DIST = 80;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const count = Math.max(3, Math.min(nodeCount, 26));

  // Place nodes with minimum distance between them
  const nodes: GraphNode[] = [];
  let attempts = 0;
  while (nodes.length < count && attempts < 2000) {
    const x = PADDING + Math.random() * (canvasWidth - 2 * PADDING);
    const y = PADDING + Math.random() * (canvasHeight - 2 * PADDING);
    const tooClose = nodes.some((n) => {
      const dx = n.x - x;
      const dy = n.y - y;
      return Math.sqrt(dx * dx + dy * dy) < MIN_DIST;
    });
    if (!tooClose) {
      nodes.push({ id: letters[nodes.length], x: Math.round(x), y: Math.round(y) });
    }
    attempts++;
  }

  // Fill remaining nodes if placement failed (fallback grid)
  while (nodes.length < count) {
    const idx = nodes.length;
    const cols = Math.ceil(Math.sqrt(count));
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    nodes.push({
      id: letters[idx],
      x: PADDING + col * ((canvasWidth - 2 * PADDING) / cols),
      y: PADDING + row * ((canvasHeight - 2 * PADDING) / Math.ceil(count / cols)),
    });
  }

  const edges: GraphEdge[] = [];
  const edgeSet = new Set<string>();

  const addEdge = (from: string, to: string) => {
    const key = [from, to].sort().join('-');
    if (!edgeSet.has(key) && from !== to) {
      edgeSet.add(key);
      const weight = Math.floor(Math.random() * 20) + 1;
      edges.push({ from, to, weight });
    }
  };

  // Build a random spanning tree to guarantee connectivity
  const shuffled = [...nodes].sort(() => Math.random() - 0.5);
  for (let i = 1; i < shuffled.length; i++) {
    const connectTo = shuffled[Math.floor(Math.random() * i)];
    addEdge(shuffled[i].id, connectTo.id);
  }

  // Add extra random edges (roughly 1.5x the node count)
  const extraEdges = Math.floor(count * 1.5);
  for (let i = 0; i < extraEdges; i++) {
    const a = nodes[Math.floor(Math.random() * count)];
    const b = nodes[Math.floor(Math.random() * count)];
    addEdge(a.id, b.id);
  }

  return { nodes, edges };
}
