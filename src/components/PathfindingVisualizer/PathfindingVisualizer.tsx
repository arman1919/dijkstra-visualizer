import { useState, useEffect, useCallback, useRef } from 'react';
import Node from '../Node/Node';
import { dijkstra, getNodesInShortestPathOrder } from '../../algorithms/dijkstra';
import type { NodeData } from '../../algorithms/dijkstra';
import './PathfindingVisualizer.css';

// Grid dimensions
const ROWS = 20;
const COLS = 50;

// Default start and finish positions
const START_ROW = 10;
const START_COL = 5;
const FINISH_ROW = 10;
const FINISH_COL = 45;

// Animation speed in milliseconds
const SPEED_OPTIONS = {
    fast: 5,
    medium: 20,
    slow: 50,
};

type SpeedKey = keyof typeof SPEED_OPTIONS;

/**
 * Creates a fresh node for the grid.
 */
function createNode(row: number, col: number): NodeData {
    return {
        row,
        col,
        isStart: row === START_ROW && col === START_COL,
        isFinish: row === FINISH_ROW && col === FINISH_COL,
        isWall: false,
        distance: Infinity,
        isVisited: false,
        previousNode: null,
        weight: 1,
    };
}

/**
 * Creates the initial grid.
 */
function getInitialGrid(): NodeData[][] {
    const grid: NodeData[][] = [];
    for (let row = 0; row < ROWS; row++) {
        const currentRow: NodeData[] = [];
        for (let col = 0; col < COLS; col++) {
            currentRow.push(createNode(row, col));
        }
        grid.push(currentRow);
    }
    return grid;
}

/**
 * Returns a new grid with the wall toggled at [row, col].
 */
function getNewGridWithWallToggled(
    grid: NodeData[][],
    row: number,
    col: number
): NodeData[][] {
    const newGrid = grid.slice();
    const node = newGrid[row][col];
    const newNode = { ...node, isWall: !node.isWall };
    newGrid[row] = newGrid[row].slice();
    newGrid[row][col] = newNode;
    return newGrid;
}

export default function PathfindingVisualizer() {
    const [grid, setGrid] = useState<NodeData[][]>([]);
    const [mouseIsPressed, setMouseIsPressed] = useState(false);
    const [isRunning, setIsRunning] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [speed, setSpeed] = useState<SpeedKey>('medium');
    const [stats, setStats] = useState({ visited: 0, pathLength: 0, time: 0 });
    const timeoutRefs = useRef<number[]>([]);

    useEffect(() => {
        setGrid(getInitialGrid());
    }, []);

    /**
     * Clears only the visited/path CSS classes (keeps walls).
     */
    const clearVisualization = useCallback(() => {
        // Clear all pending timeouts
        timeoutRefs.current.forEach((id) => clearTimeout(id));
        timeoutRefs.current = [];

        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                const nodeEl = document.getElementById(`node-${row}-${col}`);
                if (nodeEl) {
                    nodeEl.classList.remove('node-visited', 'node-shortest-path');
                }
            }
        }
        setIsFinished(false);
        setIsRunning(false);
        setStats({ visited: 0, pathLength: 0, time: 0 });
    }, []);

    /**
     * Resets the entire grid to initial state.
     */
    const resetGrid = useCallback(() => {
        clearVisualization();
        setGrid(getInitialGrid());
    }, [clearVisualization]);

    // --- Mouse event handlers for wall drawing ---

    const handleMouseDown = useCallback(
        (row: number, col: number) => {
            if (isRunning) return;
            const node = grid[row][col];
            if (node.isStart || node.isFinish) return;
            if (isFinished) clearVisualization();
            const newGrid = getNewGridWithWallToggled(grid, row, col);
            setGrid(newGrid);
            setMouseIsPressed(true);
        },
        [grid, isRunning, isFinished, clearVisualization]
    );

    const handleMouseEnter = useCallback(
        (row: number, col: number) => {
            if (!mouseIsPressed || isRunning) return;
            const node = grid[row][col];
            if (node.isStart || node.isFinish) return;
            const newGrid = getNewGridWithWallToggled(grid, row, col);
            setGrid(newGrid);
        },
        [grid, mouseIsPressed, isRunning]
    );

    const handleMouseUp = useCallback(() => {
        setMouseIsPressed(false);
    }, []);

    // --- Visualization ---

    /**
     * Animates the visited nodes, then the shortest path.
     */
    const animateAlgorithm = useCallback(
        (visitedNodesInOrder: NodeData[], nodesInShortestPathOrder: NodeData[]) => {
            const delay = SPEED_OPTIONS[speed];
            timeoutRefs.current = [];

            for (let i = 0; i <= visitedNodesInOrder.length; i++) {
                if (i === visitedNodesInOrder.length) {
                    // After all visited nodes are animated, animate the path
                    const tid = window.setTimeout(() => {
                        animateShortestPath(nodesInShortestPathOrder);
                    }, delay * i);
                    timeoutRefs.current.push(tid);
                    return;
                }

                const node = visitedNodesInOrder[i];
                const tid = window.setTimeout(() => {
                    const nodeEl = document.getElementById(`node-${node.row}-${node.col}`);
                    if (nodeEl && !node.isStart && !node.isFinish) {
                        nodeEl.classList.add('node-visited');
                    }
                }, delay * i);
                timeoutRefs.current.push(tid);
            }
        },
        [speed]
    );

    /**
     * Animates the shortest path nodes.
     */
    const animateShortestPath = (nodesInShortestPathOrder: NodeData[]) => {
        for (let i = 0; i < nodesInShortestPathOrder.length; i++) {
            const node = nodesInShortestPathOrder[i];
            const tid = window.setTimeout(() => {
                const nodeEl = document.getElementById(`node-${node.row}-${node.col}`);
                if (nodeEl && !node.isStart && !node.isFinish) {
                    nodeEl.classList.remove('node-visited');
                    nodeEl.classList.add('node-shortest-path');
                }
                // Mark as finished after last node
                if (i === nodesInShortestPathOrder.length - 1) {
                    setIsRunning(false);
                    setIsFinished(true);
                }
            }, 40 * i);
            timeoutRefs.current.push(tid);
        }
    };

    /**
     * Runs Dijkstra's algorithm and triggers animation.
     */
    const visualizeDijkstra = useCallback(() => {
        if (isRunning) return;
        clearVisualization();

        // Create a fresh copy of the grid for the algorithm (preserving walls)
        const newGrid: NodeData[][] = [];
        for (let row = 0; row < ROWS; row++) {
            const currentRow: NodeData[] = [];
            for (let col = 0; col < COLS; col++) {
                currentRow.push({
                    ...createNode(row, col),
                    isWall: grid[row][col].isWall,
                });
            }
            newGrid.push(currentRow);
        }

        const startNode = newGrid[START_ROW][START_COL];
        const finishNode = newGrid[FINISH_ROW][FINISH_COL];

        setIsRunning(true);
        const t0 = performance.now();
        const visitedNodesInOrder = dijkstra(newGrid, startNode, finishNode);
        const t1 = performance.now();
        const nodesInShortestPathOrder = getNodesInShortestPathOrder(finishNode);

        setStats({
            visited: visitedNodesInOrder.length,
            pathLength:
                nodesInShortestPathOrder.length > 1 ? nodesInShortestPathOrder.length : 0,
            time: Math.round((t1 - t0) * 100) / 100,
        });

        animateAlgorithm(visitedNodesInOrder, nodesInShortestPathOrder);
    }, [grid, isRunning, clearVisualization, animateAlgorithm]);

    /**
     * Generates a random maze (simple random walls).
     */
    const generateRandomMaze = useCallback(() => {
        if (isRunning) return;
        clearVisualization();

        const newGrid: NodeData[][] = [];
        for (let row = 0; row < ROWS; row++) {
            const currentRow: NodeData[] = [];
            for (let col = 0; col < COLS; col++) {
                const node = createNode(row, col);
                if (!node.isStart && !node.isFinish) {
                    node.isWall = Math.random() < 0.3;
                }
                currentRow.push(node);
            }
            newGrid.push(currentRow);
        }
        setGrid(newGrid);
    }, [isRunning, clearVisualization]);

    return (
        <div className="visualizer-container">
            {/* Header */}
            <header className="header">
                <div className="header-content">
                    <h1 className="title">
                        <span className="title-icon">◈</span>
                        Dijkstra's Algorithm Visualizer
                    </h1>
                    <p className="subtitle">
                        Click and drag to draw walls, then hit Visualize to see the algorithm in action
                    </p>
                </div>
            </header>

            {/* Controls */}
            <div className="controls-bar">
                <div className="controls-group">
                    <button
                        className="btn btn-primary"
                        onClick={visualizeDijkstra}
                        disabled={isRunning}
                    >
                        <span className="btn-icon">▶</span>
                        Visualize
                    </button>

                    <button
                        className="btn btn-secondary"
                        onClick={generateRandomMaze}
                        disabled={isRunning}
                    >
                        <span className="btn-icon">⬡</span>
                        Random Maze
                    </button>

                    <button
                        className="btn btn-ghost"
                        onClick={resetGrid}
                        disabled={isRunning}
                    >
                        <span className="btn-icon">↺</span>
                        Clear Board
                    </button>
                </div>

                {/* Speed selector */}
                <div className="speed-selector">
                    <span className="speed-label">Speed:</span>
                    {(Object.keys(SPEED_OPTIONS) as SpeedKey[]).map((key) => (
                        <button
                            key={key}
                            className={`speed-btn ${speed === key ? 'speed-btn-active' : ''}`}
                            onClick={() => setSpeed(key)}
                            disabled={isRunning}
                        >
                            {key.charAt(0).toUpperCase() + key.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Legend */}
                <div className="legend">
                    <div className="legend-item">
                        <div className="legend-swatch legend-start" />
                        <span>Start</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-swatch legend-finish" />
                        <span>Finish</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-swatch legend-wall" />
                        <span>Wall</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-swatch legend-visited" />
                        <span>Visited</span>
                    </div>
                    <div className="legend-item">
                        <div className="legend-swatch legend-path" />
                        <span>Path</span>
                    </div>
                </div>
            </div>

            {/* Stats bar */}
            {(isFinished || isRunning) && (
                <div className="stats-bar">
                    <div className="stat">
                        <span className="stat-value">{stats.visited}</span>
                        <span className="stat-label">Nodes Visited</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{stats.pathLength || '—'}</span>
                        <span className="stat-label">Path Length</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{stats.time} ms</span>
                        <span className="stat-label">Compute Time</span>
                    </div>
                </div>
            )}

            {/* Grid */}
            <div className="grid-wrapper">
                <div className="grid" onMouseLeave={() => setMouseIsPressed(false)}>
                    {grid.map((row, rowIdx) => (
                        <div key={rowIdx} className="grid-row">
                            {row.map((node) => (
                                <Node
                                    key={`${node.row}-${node.col}`}
                                    row={node.row}
                                    col={node.col}
                                    isStart={node.isStart}
                                    isFinish={node.isFinish}
                                    isWall={node.isWall}
                                    onMouseDown={handleMouseDown}
                                    onMouseEnter={handleMouseEnter}
                                    onMouseUp={handleMouseUp}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer info */}
            <footer className="footer">
                <p>
                    Dijkstra's algorithm guarantees the shortest path. It explores nodes layer by layer, always choosing the closest unvisited node.
                </p>
            </footer>
        </div>
    );
}
