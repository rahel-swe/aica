import type { Role } from './model';
export default function TrialArt({ role }: { role: Role }) {
  return (
    <svg
      className="trialArt"
      aria-hidden="true"
      viewBox="0 0 190 145"
      fill="none"
      stroke="#34190c"
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        cx="95"
        cy="135"
        rx="65"
        ry="6"
        fill="#351708"
        stroke="none"
        opacity=".36"
      />
      {role === 'design' && (
        <g transform="rotate(-12 95 76)">
          <rect x="50" y="15" width="87" height="119" rx="12" fill="#34190c" />
          <rect x="45" y="11" width="86" height="118" rx="12" fill="#f8bf7c" />
          <path d="M80 20h16m-29 96h38" />
          <rect x="55" y="30" width="66" height="72" rx="6" fill="#b96838" />
          <path
            d="M64 46h47v8a6 6 0 0 0 0 12v8H64v-8a6 6 0 0 0 0-12z"
            fill="#ffda98"
          />
          <path d="M85 55h18m-18 8h10" strokeWidth="2.6" />
          <path d="M80 51v18" strokeDasharray="2 5" />
          <path d="M100 77l12 50 10-14 12 17 10-7-13-17 17-4z" fill="#f8bf7c" />
        </g>
      )}
      {role === 'analysis' && (
        <g>
          <path d="M28 113h128" />
          <path d="M37 111V78h23v33" fill="#df7540" />
          <path d="M73 111V48h23v63" fill="#f8bf7c" />
          <path d="M109 111V31h23v80" fill="#c28850" />
          <path d="M117 87l36 39" strokeWidth="18" />
          <path d="M120 90l33 36" stroke="#df7540" strokeWidth="10" />
          <circle cx="91" cy="60" r="44" fill="#f8bf7c" />
          <circle cx="91" cy="60" r="35" fill="#f7a454" />
          <path d="M65 51q5-14 19-17" stroke="#ffdc9e" strokeWidth="5" />
          <path d="M62 75l19-15 10 7 20-26m-13 1 13-1 1 13" strokeWidth="5" />
        </g>
      )}
      {role === 'planning' && (
        <g>
          <path
            d="M18 119l16-85 39-10 43 13 38-11 16 86-48 15-47-17z"
            fill="#f8bf7c"
          />
          <path d="M73 24l2 86 47 17-6-90z" fill="#cb7140" />
          <path
            d="M28 72l44 11 47-20 41 6m-95-44L52 112m77-81 14 88"
            strokeWidth="7"
            stroke="#ffdb95"
          />
          <path d="M41 93q14-49 35-15t47 8" strokeDasharray="4 7" />
          <path d="M125 92Q71 38 106 17C143-6 177 35 125 92Z" fill="#df7540" />
          <circle cx="125" cy="41" r="12" fill="#f8bf7c" />
        </g>
      )}
      <path
        stroke="#f5ad60"
        d="M25 20v16m-8-8h16m127 5 9-8m-6 19 13-1m-25-17 2-13"
        strokeWidth="3"
      />
    </svg>
  );
}
