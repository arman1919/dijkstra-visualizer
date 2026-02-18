import { useState, useCallback, useRef, useEffect } from 'react';
import GraphCanvas from '../GraphCanvas/GraphCanvas';
import PseudocodePanel from './PseudocodePanel';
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

    const [algo, setAlgo] = useState<{
        steps: DijkstraStep[];
        currentIdx: number;
        isPlaying: boolean;
    }>({ steps: [], currentIdx: -1, isPlaying: false });
    const { steps, currentIdx: currentStepIdx, isPlaying } = algo;

    const [speed, setSpeed] = useState<SpeedKey>('medium');

    const setCurrentStepIdx = (i: number | ((p: number) => number)) => setAlgo(prev => ({
        ...prev,
        currentIdx: typeof i === 'function' ? i(prev.currentIdx) : i
    }));
    const setIsPlaying = (p: boolean) => setAlgo(prev => ({ ...prev, isPlaying: p }));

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

    const isFinished = steps.length > 0 && currentStepIdx === steps.length - 1;
    const finalStep = steps.length > 0 ? steps[steps.length - 1] : null;

    // Use final path if finished to prevent gaps during tiny state sync delays
    const shortestPath = isFinished ? (finalStep?.shortestPath ?? null) : (step?.shortestPath ?? null);

    const finalCost = isFinished && finalStep?.shortestPath ? finalStep.distances[endNode] : '∞';

    const updatingEdge =
        step?.type === 'update' && step.neighborNode
            ? { from: step.currentNode, to: step.neighborNode }
            : null;




    // --- Controls ---

    const play = useCallback(() => {
        if (steps.length === 0) {
            // Run and then play
            const allSteps = dijkstraSteps({ nodes, edges }, startNode, endNode);
            setAlgo(prev => ({ ...prev, steps: allSteps, currentIdx: 0, isPlaying: true }));
            return;
        }
        setIsPlaying(true);
    }, [steps.length, nodes, edges, startNode, endNode]);

    const pause = useCallback(() => {
        setIsPlaying(false);
    }, []);

    const stepForward = useCallback(() => {
        if (steps.length === 0) {
            const allSteps = dijkstraSteps({ nodes, edges }, startNode, endNode);
            setAlgo(prev => ({ ...prev, steps: allSteps, currentIdx: 0 }));
            return;
        }
        setCurrentStepIdx((prev) => Math.min(prev + 1, steps.length - 1));
    }, [steps.length, nodes, edges, startNode, endNode]);

    const stepBack = useCallback(() => {
        setCurrentStepIdx((prev) => Math.max(prev - 1, 0));
    }, []);

    const reset = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setAlgo({ steps: [], currentIdx: -1, isPlaying: false });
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

    // Auto-recalculate shortest path if graph changes while in finished state
    useEffect(() => {
        if (isFinished && !isPlaying) {
            const allSteps = dijkstraSteps({ nodes, edges }, startNode, endNode);
            setAlgo(prev => ({ ...prev, steps: allSteps, currentIdx: allSteps.length - 1 }));
        }
    }, [nodes, edges, isFinished, isPlaying, startNode, endNode]);

    // Node drag handler
    const handleNodeDrag = useCallback((id: string, x: number, y: number) => {
        setNodes((prevNodes) => {
            const nextNodes = prevNodes.map((n) => (n.id === id ? { ...n, x, y } : n));

            // Update weights of edges connected to the moving node
            setEdges((prevEdges) =>
                prevEdges.map((e) => {
                    if (e.from === id || e.to === id) {
                        const otherId = e.from === id ? e.to : e.from;
                        const otherNode = nextNodes.find((n) => n.id === otherId);
                        if (otherNode) {
                            const dx = x - otherNode.x;
                            const dy = y - otherNode.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            // Using a factor of 25 for readable weights
                            const newWeight = Math.max(1, Math.round(dist / 25));
                            return { ...e, weight: newWeight };
                        }
                    }
                    return e;
                })
            );

            return nextNodes;
        });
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
                    Դեյքստրայի ալգորիթմի վիզուալիզատոր
                </h1>
                <p className="gv-subtitle">
                    ինտերակտիվ գրաֆի կարճագույն ուղու որոնում քայլ առ քայլ անիմացիայով
                </p>
            </header>

            {/* Controls */}
            <div className="gv-controls">
                <div className="gv-controls-group">
                    {!isPlaying ? (
                        <button className="gv-btn gv-btn-primary" onClick={play}>
                            ▶ Սկսել
                        </button>
                    ) : (
                        <button className="gv-btn gv-btn-warning" onClick={pause}>
                            ⏸ Դադար
                        </button>
                    )}
                    <button
                        className="gv-btn gv-btn-secondary"
                        onClick={stepBack}
                        disabled={currentStepIdx <= 0}
                    >
                        ◀ Հետ
                    </button>
                    <button
                        className="gv-btn gv-btn-secondary"
                        onClick={stepForward}
                        disabled={currentStepIdx >= steps.length - 1 && steps.length > 0}
                    >
                        Առաջ ▶
                    </button>
                    <button className="gv-btn gv-btn-ghost" onClick={reset}>
                        ↺ Վերասկսել
                    </button>
                    <div className="gv-divider" />
                    <button className="gv-btn gv-btn-accent" onClick={randomize}>
                        🎲 Պատահական գրաֆ
                    </button>
                    <button className="gv-btn gv-btn-ghost" onClick={loadDefault}>
                        📋 Սկզբնական
                    </button>
                    <div className="gv-node-count">
                        <label>Հանգույցներ: <strong>{nodeCount}</strong></label>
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
                    <span className="gv-speed-label">Արագություն:</span>
                    {(Object.keys(SPEED_OPTIONS) as SpeedKey[]).map((key) => (
                        <button
                            key={key}
                            className={`gv-speed-btn ${speed === key ? 'gv-speed-active' : ''}`}
                            onClick={() => setSpeed(key)}
                        >
                            {key === 'fast' ? 'Արագ' : key === 'medium' ? 'Միջին' : 'Դանդաղ'}
                        </button>
                    ))}
                </div>

                {/* Start / End selectors */}
                <div className="gv-selectors">
                    <button
                        className={`gv-sel-btn gv-sel-start ${selectMode === 'start' ? 'gv-sel-active' : ''}`}
                        onClick={() => setSelectMode(selectMode === 'start' ? null : 'start')}
                    >
                        Սկիզբ: <strong>{startNode}</strong>
                    </button>
                    <button
                        className={`gv-sel-btn gv-sel-end ${selectMode === 'end' ? 'gv-sel-active' : ''}`}
                        onClick={() => setSelectMode(selectMode === 'end' ? null : 'end')}
                    >
                        Վերջ: <strong>{endNode}</strong>
                    </button>
                    {selectMode && (
                        <span className="gv-sel-hint">
                            Ընտրեք հանգույցը գրաֆի վրա, որպեսզի նշեք որպես {selectMode === 'start' ? 'սկիզբ' : 'վերջ'}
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
                            <h3 className="gv-summary-title">Ավարտված է</h3>
                            <div className="gv-summary-grid">
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Ընդհանուր արժեքը</span>
                                    <span className="gv-summary-value">{finalCost}</span>
                                </div>
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Քայլերի քանակը</span>
                                    <span className="gv-summary-value">{steps.length}</span>
                                </div>
                                <div className="gv-summary-item">
                                    <span className="gv-summary-label">Այցելած հանգույցներ</span>
                                    <span className="gv-summary-value">{finalStep?.visited.size ?? 0}</span>
                                </div>
                            </div>
                            <div className="gv-summary-path">
                                <span className="gv-summary-label">Կարճագույն ուղու հաջորդականությունը:</span>
                                <div className="gv-summary-path-val">
                                    {finalStep?.shortestPath ? (
                                        finalStep.shortestPath.map((node, idx) => (
                                            <span key={idx}>
                                                <span className="gv-path-node">{node}</span>
                                                {idx < finalStep.shortestPath!.length - 1 && <span className="gv-path-arrow">→</span>}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="gv-path-none">Ուղի չի գտնվել</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Side panel: pseudocode + step info + distance table */}
                <div className="gv-side-panel">
                    {/* Pseudocode Panel */}
                    <PseudocodePanel currentLine={step?.codeLine} />

                    {/* Step info */}
                    <div className="gv-step-info">
                        <h3 className="gv-panel-title">Ալգորիթմի մատյան</h3>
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
                                Սեղմեք <strong>Սկսել</strong> կամ <strong>Առաջ</strong> ալգորիթմը սկսելու համար
                            </p>
                        )}
                    </div>

                    {/* Distance table */}
                    <div className="gv-dist-table-wrapper">
                        <h3 className="gv-panel-title">Հեռավորությունների աղյուսակ</h3>
                        <table className="gv-dist-table">
                            <thead>
                                <tr>
                                    <th>Հանգույց</th>
                                    <th>Հեռավորություն</th>
                                    <th>Նախորդը</th>
                                    <th>Այցելված</th>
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
                    <span className="gv-lswatch gv-ls-start" /> Սկիզբ
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-end" /> Վերջ
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-current" /> Ընթացիկ
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-visited" /> Այցելված
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-path" /> Կարճագույն ուղի
                </div>
                <div className="gv-legend-item">
                    <span className="gv-lswatch gv-ls-unvisited" /> Չայցելված
                </div>
            </div>

            <footer className="gv-footer">
                <p>
                    Դեյքստրայի ալգորիթմը գտնում է կարճագույն ուղին կշռված գրաֆում։ Այն ընտրում է ամենամոտ չայցելված գագաթը, թարմացնում է հարևանների հեռավորությունները և կրկնում է այնքան ժամանակ, մինչև հասնի թիրախին։
                </p>
            </footer>
        </div>
    );
}
