'use client';

import { useMemo } from 'react';
import type { DFA } from '@/lib/automata/types';
import type { NFA } from '@/lib/automata/types';
import { EPSILON } from '@/lib/automata/types';

interface AutomataVisualizerProps {
  /** DFA or NFA to visualize */
  automaton: DFA | NFA;
  /** Currently active state(s) for animation */
  activeStates?: string[];
  /** Active edge for animation: [from, symbol] */
  activeEdge?: [string, string];
  /** Width of the SVG */
  width?: number;
  /** Height of the SVG */
  height?: number;
}

interface NodePosition {
  x: number;
  y: number;
}

function isNFA(
  automaton: DFA | NFA
): automaton is NFA {
  // Check if any transition value is an array
  for (const state of Object.keys(automaton.transitions)) {
    for (const val of Object.values(
      automaton.transitions[state] as Record<string, unknown>
    )) {
      if (Array.isArray(val)) return true;
    }
    // Check for epsilon transitions
    if (
      (automaton.transitions[state] as Record<string, unknown>)?.[
        EPSILON
      ] !== undefined
    )
      return true;
  }
  return false;
}

function layoutNodes(
  states: string[],
  width: number,
  height: number
): Map<string, NodePosition> {
  const positions = new Map<string, NodePosition>();
  const n = states.length;

  if (n === 0) return positions;

  if (n <= 4) {
    // Linear layout for small automata
    const startX = 100;
    const gap = Math.min((width - 200) / Math.max(n - 1, 1), 200);
    const centerY = height / 2;

    states.forEach((state, i) => {
      positions.set(state, {
        x: startX + i * gap,
        y: centerY,
      });
    });
  } else {
    // Circular layout
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 60;

    states.forEach((state, i) => {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      positions.set(state, {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      });
    });
  }

  return positions;
}

export default function AutomataVisualizer({
  automaton,
  activeStates = [],
  activeEdge,
  width = 600,
  height = 350,
}: AutomataVisualizerProps) {
  const nfa = isNFA(automaton);
  const nodeRadius = 28;

  const positions = useMemo(
    () => layoutNodes(automaton.states, width, height),
    [automaton.states, width, height]
  );

  // Collect edges: { from, to, labels[] }
  const edges = useMemo(() => {
    const edgeMap = new Map<string, string[]>();

    for (const state of automaton.states) {
      const trans = automaton.transitions[state];
      if (!trans) continue;

      for (const [symbol, target] of Object.entries(trans)) {
        if (nfa) {
          const targets = target as unknown as string[];
          for (const t of targets) {
            const key = `${state}|${t}`;
            if (!edgeMap.has(key)) edgeMap.set(key, []);
            edgeMap.get(key)!.push(symbol);
          }
        } else {
          const t = target as string;
          const key = `${state}|${t}`;
          if (!edgeMap.has(key)) edgeMap.set(key, []);
          edgeMap.get(key)!.push(symbol);
        }
      }
    }

    return Array.from(edgeMap.entries()).map(([key, labels]) => {
      const [from, to] = key.split('|');
      return { from, to, labels };
    });
  }, [automaton, nfa]);

  return (
    <svg
      className="automata-svg"
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto' }}
    >
      <defs>
        <marker
          id="arrowhead"
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#555570" />
        </marker>
        <marker
          id="arrowhead-accent"
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#6c63ff" />
        </marker>
        <marker
          id="arrowhead-active"
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
        </marker>
      </defs>

      {/* Start state arrow */}
      {positions.has(automaton.startState) && (
        <line
          x1={positions.get(automaton.startState)!.x - nodeRadius - 30}
          y1={positions.get(automaton.startState)!.y}
          x2={positions.get(automaton.startState)!.x - nodeRadius - 2}
          y2={positions.get(automaton.startState)!.y}
          className="start-arrow"
        />
      )}

      {/* Edges */}
      {edges.map(({ from, to, labels }, idx) => {
        const fromPos = positions.get(from);
        const toPos = positions.get(to);
        if (!fromPos || !toPos) return null;

        const isActive =
          activeEdge &&
          activeEdge[0] === from &&
          labels.includes(activeEdge[1]);

        if (from === to) {
          // Self-loop
          const cx = fromPos.x;
          const cy = fromPos.y - nodeRadius - 20;
          return (
            <g key={idx}>
              <path
                d={`M ${fromPos.x - 10} ${fromPos.y - nodeRadius} 
                    C ${cx - 30} ${cy - 20}, ${cx + 30} ${cy - 20}, 
                      ${fromPos.x + 10} ${fromPos.y - nodeRadius}`}
                className={`edge-path ${isActive ? 'active-edge' : ''}`}
                markerEnd={
                  isActive
                    ? 'url(#arrowhead-active)'
                    : 'url(#arrowhead)'
                }
              />
              <text x={cx} y={cy - 18} className="edge-label">
                {labels.join(', ')}
              </text>
            </g>
          );
        }

        // Check if there's a reverse edge (for curving)
        const hasReverse = edges.some(
          (e) => e.from === to && e.to === from
        );

        const dx = toPos.x - fromPos.x;
        const dy = toPos.y - fromPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const ux = dx / dist;
        const uy = dy / dist;

        const startX = fromPos.x + ux * nodeRadius;
        const startY = fromPos.y + uy * nodeRadius;
        const endX = toPos.x - ux * (nodeRadius + 4);
        const endY = toPos.y - uy * (nodeRadius + 4);

        if (hasReverse) {
          // Curved edge
          const perpX = -uy * 25;
          const perpY = ux * 25;
          const midX = (startX + endX) / 2 + perpX;
          const midY = (startY + endY) / 2 + perpY;

          return (
            <g key={idx}>
              <path
                d={`M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`}
                className={`edge-path ${isActive ? 'active-edge' : ''}`}
                markerEnd={
                  isActive
                    ? 'url(#arrowhead-active)'
                    : 'url(#arrowhead)'
                }
              />
              <text
                x={midX}
                y={midY - 6}
                className="edge-label"
              >
                {labels.join(', ')}
              </text>
            </g>
          );
        }

        // Straight edge
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        const labelOffsetX = -uy * 14;
        const labelOffsetY = ux * 14;

        return (
          <g key={idx}>
            <line
              x1={startX}
              y1={startY}
              x2={endX}
              y2={endY}
              className={`edge-path ${isActive ? 'active-edge' : ''}`}
              markerEnd={
                isActive
                  ? 'url(#arrowhead-active)'
                  : 'url(#arrowhead)'
              }
            />
            <text
              x={midX + labelOffsetX}
              y={midY + labelOffsetY}
              className="edge-label"
            >
              {labels.join(', ')}
            </text>
          </g>
        );
      })}

      {/* Nodes */}
      {automaton.states.map((state) => {
        const pos = positions.get(state);
        if (!pos) return null;

        const isStart = state === automaton.startState;
        const isAccept = automaton.acceptStates.includes(state);
        const isCurrentActive = activeStates.includes(state);

        let className = 'state-circle';
        if (isCurrentActive) className += ' current-state';
        else if (isStart) className += ' start-state';
        else if (isAccept) className += ' accept-state';

        return (
          <g key={state}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={nodeRadius}
              className={className}
            />
            {isAccept && (
              <circle
                cx={pos.x}
                cy={pos.y}
                r={nodeRadius - 5}
                className="accept-ring"
              />
            )}
            <text x={pos.x} y={pos.y} className="state-label">
              {state}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
