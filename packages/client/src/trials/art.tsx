import type { Role } from './model';

export default function TrialArt({ role }: { role: Role }) {
  return (
    <svg
      className="trialArt"
      aria-hidden="true"
      viewBox="0 0 120 120"
      fill="currentColor"
    >
      {role === 'design' && (
        <g transform="rotate(12 60 60)">
          {[0, 45, 90, 135].map((angle) => (
            <rect
              key={angle}
              x="49"
              y="3"
              width="22"
              height="114"
              transform={`rotate(${angle} 60 60)`}
            />
          ))}
        </g>
      )}
      {role === 'analysis' && (
        <path d="M60 0Q75 44 120 60Q75 76 60 120Q45 76 0 60Q45 44 60 0" />
      )}
      {role === 'planning' && (
        <path d="M60 0L72 20 92 9 93 32 115 33 104 54 120 66 100 76 106 98 84 95 76 117 60 101 44 117 36 95 14 98 20 76 0 66 16 54 5 33 27 32 28 9 48 20Z" />
      )}
    </svg>
  );
}
