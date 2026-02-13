import { useState, useCallback, useRef, useEffect } from 'react';
import GraphCanvas from '../GraphCanvas/GraphCanvas';
import { dijkstraSteps, getDefaultGraph, generateRandomGraph } from '../../algorithms/dijkstra';
import type { GraphNode, GraphEdge, DijkstraStep } from '../../algorithms/dijkstra';
import './GraphVisualizer.css';

const SPEED_OPTIONS = { fast: 200, medium: 600, slow: 1200 };
type SpeedKey = keyof typeof SPEED_OPTIONS;

export default function GraphVisualizer() {
    const [nodes, setNodes] = useState<GraphNode[]>([]);
    const [edges, setEdges] = useState<GraphEdge[]>([]);
    const [startNode, setStartNode] = useState('B');
    const [endNode, setEndNode] = useState('K');

    // Algorithm animation state
    const [steps, setSteps] = useState<DijkstraStep[]>([]);
    const [currentStepIdx, setCurrentStepIdx] = useState(-1);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState<SpeedKey>('medium');
    const intervalRef = useRef<number | null>(null);

    // Selection mode for start/end
    const [selectMode, setSelectMode] = useState<'start' | 'end' | null>(null);
    const [nodeCount, setNodeCount] = useState(10);

    // Initialize with default graph
    useEffect(() => {
        const g = getDefaultGraph();
        setNodes(g.nodes);
        setEdges(g.edges);
    }, []);

    // Current step data
    const step: DijkstraStep | null =
        currentStepIdx >= 0 && currentStepIdx < steps.length
            ? steps[currentStepIdx]
            : null;

    // Derived visual state
    const visitedNodes = step?.visited ?? new Set<string>();
    const currentNodeId = step?.type === 'visit' ? step.currentNode : null;
    const distances = step?.distances ?? {};
    const shortestPath = step?.shortestPath ?? null;
    const updatingEdge =
        step?.type === 'update' && step.neighborNode
            ? { from: step.currentNode, to: step.neighborNode }
            : null;

    const isFinished = steps.length > 0 && currentStepIdx === steps.length - 1;
    const finalStep = isFinished ? steps[steps.length - 1] : null;
    const finalCost = finalStep?.shortestPath ? finalStep.distances[endNode] : '∞';




    // --- Controls ---

    const play = useCallback(() => {
        if (steps.length === 0) {
            // Run and then play
            const allSteps = dijkstraSteps({ nodes, edges }, startNode, endNode);
            setSteps(allSteps);
            setCurrentStepIdx(0);
            setIsPlaying(true);
            return;
        }
        setIsPlaying(true);
    }, [steps, nodes, edges, startNode, endNode]);

    const pause = useCallback(() => {
        setIsPlaying(false);
    }, []);

    const stepForward = useCallback(() => {
        if (steps.length === 0) {
            const allSteps = dijkstraSteps({ nodes, edges }, startNode, endNode);
            setSteps(allSteps);
            setCurrentStepIdx(0);
            return;
        }
        setCurrentStepIdx((prev) => Math.min(prev + 1, steps.length - 1));
    }, [steps, nodes, edges, startNode, endNode]);

    const stepBack = useCallback(() => {
        setCurrentStepIdx((prev) => Math.max(prev - 1, 0));
    }, []);

    const reset = useCallback(() => {
        setIsPlaying(false);
        if (intervalRef.current) clearInterval(intervalRef.current);
        setSteps([]);
        setCurrentStepIdx(-1);
    }, []);

    // Generate random graph
    const randomize = useCallback(() => {
        reset();
        const g = generateRandomGraph(nodeCount, 900, 600);
        setNodes(g.nodes);
        setEdges(g.edges);
        // Set start/end to first and last node
        if (g.nodes.length >= 2) {
            setStartNode(g.nodes[0].id);
            setEndNode(g.nodes[g.nodes.length - 1].id);
        }
    }, [nodeCount, reset]);

    // Load default graph
    const loadDefault = useCallback(() => {
        reset();
        const g = getDefaultGraph();
        setNodes(g.nodes);
        setEdges(g.edges);
        setStartNode('B');
        setEndNode('K');
    }, [reset]);

    // Auto-play timer
    useEffect(() => {
        if (isPlaying) {
            intervalRef.current = window.setInterval(() => {
                setCurrentStepIdx((prev) => {
                    if (prev >= steps.length - 1) {
                        setIsPlaying(false);
                        return prev;
                    }
                    return prev + 1;
                });
            }, SPEED_OPTIONS[speed]);
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isPlaying, speed, steps.length]);

    // Node drag handler
    const handleNodeDrag = useCallback((id: string, x: number, y: number) => {
        setNodes((prev) =>
            prev.map((n) => (n.id === id ? { ...n, x, y } : n))
        );
    }, []);

    // Node click handler (for selecting start/end)
    const handleNodeClick = useCallback(
        (id: string) => {
            if (selectMode === 'start') {
                setStartNode(id);
                setSelectMode(null);
                reset();
            } else if (selectMode === 'end') {
                setEndNode(id);
                setSelectMode(null);
                reset();
            }
        },
        [selectMode, reset]
    );

    // Build distance table data
    const allNodeIds = nodes.map((n) => n.id);

    return (
        <div className="gv-container">
            {/* Header */}
            <header className="gv-header">
                <h1 className="gv-title">
                    <span className="gv-title-icon">◈</span>
                    Dijkstra's Algorithm Visualizer
                </h1>
                <p className="gv-subtitle">
                    Interactive graph pathfinding with step-by-step animation
                </p>
            </header>

            {/* Controls */}
            <div className="gv-controls">
                <div className="gv-controls-group">
                    {!isPlaying ? (
                        <button className="gv-btn gv-btn-primary" onClick={play}>
                            ▶ Play
                        </button>
                    ) : (
                        <button className="gv-btn gv-btn-warning" onClick={pause}>
                            ⏸ Pause
                        </button>
                    )}
                    <button
                        className="gv-btn gv-btn-secondary"
                        onClick={stepBack}
                        disabled={currentStepIdx <= 0}
                    >
                        ◀ Back
                    </button>
                    <button
                        className="gv-btn gv-btn-secondary"
                        onClick={stepForward}
                        disabled={currentStepIdx >= steps.length - 1 && steps.length > 0}
                    >
                        Next ▶
                    </button>
                    <button className="gv-btn gv-btn-ghost" onClick={reset}>
                        ↺ Reset
                    </button>
                    <div className="gv-divider" />
                    <button className="gv-btn gv-btn-accent" onClick={randomize}>
                        🎲 Random Graph
                    </button>
                    <button className="gv-btn gv-btn-ghost" onClick={loadDefault}>
                        📋 Default
                    </button>
                    <div className="gv-node-count">
                        <label>Nodes: <strong>{nodeCount}</strong></label>
                        <input
                            type="range"
                            min={3}
                            max={20}
                            value={nodeCount}
                            onChange={(e) => setNodeCount(Number(e.target.value))}
                            className="gv-range"
                        />
                    </div>
                </div>

                {/* Speed */}
                <div className="gv-speed">
                    <span className="gv-speed-label">Speed:</span>
                    {(Object.keys(SPEED_OPTIONS) as SpeedKey[]).map((key) => (
                        <button
                            key={key}
                            className={`gv-speed-btn ${speed === key ? 'gv-speed-active' : ''}`}
                            onClick={() => setSpeed(key)}
                        >
                            {key.charAt(0).toUpperCase() + key.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Start / End selectors */}
                <div className="gv-selectors">
                    <button
                        className={`gv-sel-btn gv-sel-start ${selectMode === 'start' ? 'gv-sel-active' : ''}`}
                        onClick={() => setSelectMode(selectMode === 'start' ? null : 'start')}
                    >
                        Start: <strong>{startNode}</strong>
                    </button>
                    <button
                        className={`gv-sel-btn gv-sel-end ${selectMode === 'end' ? 'gv-sel-active' : ''}`}
                        onClick={() => setSelectMode(selectMode === 'end' ? null : 'end')}
                    >
                        End: <strong>{endNode}</strong>
                    </button>
                    {selectMode && (
                        <span className="gv-sel-hint">
                            Click a node on the graph to select {selectMode}
                        </span>
                    )}
                </div>
            </div>

            {/* Main content area */}
            <div className="gv-main">
                {/* SVG Graph */}
                <div className="gv-graph-area">
                    <GraphCanvas
                        nodes={nodes}
                        edges={edges}
                        visitedNodes={visitedNodes}
                        currentNode={currentNodeId}
                        shortestPath={shortestPath}
                        updatingEdge={updatingEdge}
                        startNode={startNode}
                        endNode={endNode}
                        distances={distances}
                        onNodeDrag={handleNodeDrag}
                        onNodeClick={handleNodeClick}
                    />
                    {isFinished && (
                        <div className="gv-summary-overlay">
                            <h3 className="gv-summary-title">Execution Complete</h3>
                            <div className="gv-summary-grid">
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Total Cost</span>
                                    <span className="gv-summary-value">{finalCost}</span>
                                </div>
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Steps Taken</span>
                                    <span className="gv-summary-value">{steps.length}</span>
                                </div>
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Visited Nodes</span>
                                    <span className="gv-summary-value">{finalStep?.visited.size ?? 0}</span>
                                </div>
                            </div>
                            <div className="gv-summary-path">
                                <span className="gv-summary-label">Shortest Path Sequence:</span>
                                <div className="gv-summary-path-val">
                                    {finalStep?.shortestPath ? (
                                        finalStep.shortestPath.map((node, idx) => (
                                            <span key={idx}>
                                                <span className="gv-path-node">{node}</span>
                                                {idx < finalStep.shortestPath!.length - 1 && <span className="gv-path-arrow">→</span>}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="gv-path-none">No path found to target</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Side panel: step info + distance table */}
                <div className="gv-side-panel">
                    {/* Step info */}
                    <div className="gv-step-info">
                        <h3 className="gv-panel-title">Algorithm Log</h3>
                        {step ? (
                            <div className="gv-log-entries">
                                {steps.slice(0, currentStepIdx + 1).map((s, i) => (
                                    <div
                                        key={i}
                                        className={`gv-log-entry ${i === currentStepIdx ? 'gv-log-current' : ''} gv-log-${s.type}`}
                                    >
                                        <span className="gv-log-step">#{i + 1}</span>
                                        <span className="gv-log-text">{s.description}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="gv-log-empty">
                                Press <strong>Play</strong> or <strong>Next</strong> to start the algorithm
                            </p>
                        )}
                    </div>

                    {/* Distance table */}
                    <div className="gv-dist-table-wrapper">
                        <h3 className="gv-panel-title">Distance Table</h3>
                        <table className="gv-dist-table">
                            <thead>
                                <tr>
                                    <th>Node</th>
                                    <th>Distance</th>
                                    <th>Via</th>
                                    <th>Visited</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allNodeIds.map((id) => {
                                    const dist = distances[id];
                                    const prev = step?.previous?.[id];
                                    const isVisited = visitedNodes.has(id);
                                    const isCurrent = id === currentNodeId;
                                    const isOnPath = shortestPath?.includes(id);

                                    return (
                                        <tr
                                            key={id}
                                            className={
                                                isOnPath
                                                    ? 'gv-row-path'
                                                    : isCurrent
                                                        ? 'gv-row-current'
                                                        : isVisited
                                                            ? 'gv-row-visited'
                                                            : ''
                                            }
                                        >
                                            <td className="gv-td-node">{id}</td>
                                            <td className="gv-td-dist">
                                                {dist === undefined || dist === Infinity ? '∞' : dist}
                                            </td>
                                            <td className="gv-td-prev">{prev ?? '—'}</td>
                                            <td className="gv-td-check">{isVisited ? '✓' : ''}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="gv-legend">
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-start" /> Start
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-end" /> End
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-current" /> Current
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-visited" /> Visited
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-path" /> Shortest Path
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-unvisited" /> Unvisited
                </div>
            </div>

            <footer className="gv-footer">
                <p>
                    Dijkstra's algorithm finds the shortest path in a weighted graph. It greedily
                    selects the nearest unvisited vertex, updates its neighbors' distances, and repeats
                    until the target is reached.
                </p>
            </footer>
        </div>
    );
}
