import React from 'react';
import './PseudocodePanel.css';

interface PseudocodePanelProps {
    currentLine: number | undefined;
}

const PSEUDOCODE = [
    { line: 1, text: "procedure Dijkstra(Graph, source):" },
    { line: 2, text: "  dist[source] ← 0" },
    { line: 3, text: "  while Q is not empty:" },
    { line: 4, text: "    u ← node in Q with min dist[u]" },
    { line: 5, text: "    remove u from Q" },
    { line: 6, text: "    for each neighbor v of u:" },
    { line: 7, text: "      alt ← dist[u] + weight(u, v)" },
    { line: 8, text: "      if alt < dist[v]:" },
    { line: 9, text: "        dist[v] ← alt" },
    { line: 10, text: "        prev[v] ← u" },
    { line: 11, text: "  return dist[], prev[]" }
];

const PseudocodePanel: React.FC<PseudocodePanelProps> = ({ currentLine }) => {
    return (
        <div className="pc-panel">
            <h3 className="pc-title">Ալգորիթմի պսևդոկոդ</h3>
            <div className="pc-code-container">
                {PSEUDOCODE.map((item) => (
                    <div
                        key={item.line}
                        className={`pc-line ${currentLine === item.line ? 'pc-line-active' : ''}`}
                    >
                        <span className="pc-line-num">{item.line}</span>
                        <pre className="pc-line-text">{item.text}</pre>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PseudocodePanel;
