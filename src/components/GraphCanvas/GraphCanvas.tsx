import React from 'react';
import type { GraphEdge, GraphNode as GNode } from '../../algorithms/dijkstra';
import './GraphCanvas.css';

interface GraphCanvasProps {
    nodes: GNode[];
    edges: GraphEdge[];
    visitedNodes: Set<string>;
    currentNode: string | null;
    shortestPath: string[] | null;
    updatingEdge: { from: string; to: string } | null;
    startNode: string;
    endNode: string;
    distances: Record<string, number>;
    onNodeDrag: (id: string, x: number, y: number) => void;
    onNodeClick: (id: string) => void;
}

const NODE_RADIUS = 22;

/**
 * Returns the midpoint of an edge, offset perpendicular so the label
 * doesn't overlap the edge line.
 */
function getEdgeLabelPos(
    x1: number, y1: number, x2: number, y2: number
): { lx: number; ly: number } {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    // Offset perpendicular to the edge
    const offsetX = (-dy / len) * 14;
    const offsetY = (dx / len) * 14;
    return { lx: mx + offsetX, ly: my + offsetY };
}

/**
 * Determines node color class based on state.
 */
function getNodeClass(
    id: string,
    startNode: string,
    endNode: string,
    currentNode: string | null,
    visited: Set<string>,
    shortestPath: string[] | null
): string {
    if (shortestPath?.includes(id)) return 'graph-node-path';
    if (id === currentNode) return 'graph-node-current';
    if (id === startNode) return 'graph-node-start';
    if (id === endNode) return 'graph-node-end';
    if (visited.has(id)) return 'graph-node-visited';
    return 'graph-node-default';
}

/**
 * Determines edge color class based on state.
 */
function getEdgeClass(
    from: string,
    to: string,
    shortestPath: string[] | null,
    visited: Set<string>,
    updatingEdge: { from: string; to: string } | null
): string {
    if (updatingEdge && (
        (updatingEdge.from === from && updatingEdge.to === to) ||
        (updatingEdge.from === to && updatingEdge.to === from)
    )) {
        return 'graph-edge-updating';
    }
    if (shortestPath) {
        for (let i = 0; i < shortestPath.length - 1; i++) {
            if (
                (shortestPath[i] === from && shortestPath[i + 1] === to) ||
                (shortestPath[i] === to && shortestPath[i + 1] === from)
            ) {
                return 'graph-edge-path';
            }
        }
    }
    if (visited.has(from) && visited.has(to)) return 'graph-edge-visited';
    return 'graph-edge-default';
}

const GraphCanvas: React.FC<GraphCanvasProps> = ({
    nodes,
    edges,
    visitedNodes,
    currentNode,
    shortestPath,
    updatingEdge,
    startNode,
    endNode,
    distances,
    onNodeDrag,
    onNodeClick,
}) => {
    const svgRef = React.useRef<SVGSVGElement>(null);
    const draggingRef = React.useRef<string | null>(null);
    const offsetRef = React.useRef<{ x: number; y: number }>({ x: 0, y: 0 });

    // Node position lookup
    const nodeMap = React.useMemo(() => {
        const map: Record<string, GNode> = {};
        for (const n of nodes) map[n.id] = n;
        return map;
    }, [nodes]);

    // Mouse drag handlers
    const handleMouseDown = (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        draggingRef.current = id;

        if (!svgRef.current) return;
        const svg = svgRef.current;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;

        const screenCTM = svg.getScreenCTM();
        if (screenCTM) {
            const svgP = pt.matrixTransform(screenCTM.inverse());
            const node = nodeMap[id];
            if (node) {
                offsetRef.current = {
                    x: svgP.x - node.x,
                    y: svgP.y - node.y
                };
            }
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!draggingRef.current || !svgRef.current) return;
        const svg = svgRef.current;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;

        const screenCTM = svg.getScreenCTM();
        if (screenCTM) {
            const svgP = pt.matrixTransform(screenCTM.inverse());
            onNodeDrag(
                draggingRef.current,
                svgP.x - offsetRef.current.x,
                svgP.y - offsetRef.current.y
            );
        }
    };

    const handleMouseUp = () => {
        draggingRef.current = null;
    };

    return (
        <svg
            ref={svgRef}
            className="graph-svg"
            viewBox="0 0 900 600"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            {/* Background grid pattern */}
            <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                        d="M 40 0 L 0 0 0 40"
                        fill="none"
                        stroke="rgba(99,102,241,0.04)"
                        strokeWidth="1"
                    />
                </pattern>
                {/* Glow filter for path edges */}
                <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />

            {/* Edges */}
            {edges.map((edge) => {
                const fromNode = nodeMap[edge.from];
                const toNode = nodeMap[edge.to];
                if (!fromNode || !toNode) return null;

                const edgeClass = getEdgeClass(
                    edge.from, edge.to, shortestPath, visitedNodes, updatingEdge
                );
                const { lx, ly } = getEdgeLabelPos(
                    fromNode.x, fromNode.y, toNode.x, toNode.y
                );

                const isPath = edgeClass === 'graph-edge-path';

                return (
                    <g key={`${edge.from}-${edge.to}`}>
                        <line
                            x1={fromNode.x}
                            y1={fromNode.y}
                            x2={toNode.x}
                            y2={toNode.y}
                            className={`graph-edge ${edgeClass}`}
                            filter={isPath ? 'url(#glow)' : undefined}
                        />
                        <text
                            x={lx}
                            y={ly}
                            className={`edge-weight ${edgeClass === 'graph-edge-default' ? 'edge-weight-dim' : 'edge-weight-active'}`}
                            textAnchor="middle"
                            dominantBaseline="central"
                        >
                            {edge.weight}
                        </text>
                    </g>
                );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
                const nodeClass = getNodeClass(
                    node.id, startNode, endNode, currentNode, visitedNodes, shortestPath
                );
                const dist = distances[node.id];
                const distLabel =
                    dist === undefined ? '∞' : dist === Infinity ? '∞' : String(dist);

                return (
                    <g
                        key={node.id}
                        className="graph-node-group"
                        onMouseDown={(e) => handleMouseDown(e, node.id)}
                        onClick={() => onNodeClick(node.id)}
                        style={{ cursor: 'grab' }}
                    >
                        {/* Outer glow ring for path/current nodes */}
                        {(nodeClass === 'graph-node-path' || nodeClass === 'graph-node-current') && (
                            <circle
                                cx={node.x}
                                cy={node.y}
                                r={NODE_RADIUS + 6}
                                className={`node-glow ${nodeClass}`}
                            />
                        )}

                        {/* Main circle */}
                        <circle
                            cx={node.x}
                            cy={node.y}
                            r={NODE_RADIUS}
                            className={`graph-node-circle ${nodeClass}`}
                        />

                        {/* Node label */}
                        <text
                            x={node.x}
                            y={node.y}
                            className="node-label"
                            textAnchor="middle"
                            dominantBaseline="central"
                        >
                            {node.id}
                        </text>

                        {/* Distance badge */}
                        <rect
                            x={node.x + NODE_RADIUS - 6}
                            y={node.y - NODE_RADIUS - 4}
                            width={distLabel.length * 8 + 8}
                            height={16}
                            rx={4}
                            className="dist-badge-bg"
                        />
                        <text
                            x={node.x + NODE_RADIUS - 2 + (distLabel.length * 8 + 8) / 2}
                            y={node.y - NODE_RADIUS + 4}
                            className="dist-badge-text"
                            textAnchor="middle"
                            dominantBaseline="central"
                        >
                            {distLabel}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};

export default GraphCanvas;
