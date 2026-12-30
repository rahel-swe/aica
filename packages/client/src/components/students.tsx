import { useId } from 'react';

// The photograph contains three equal-width portraits. Reuse one download
// across the frames, with unique clip IDs if several scenes are mounted.
export default function Students({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 560 420"
      fill="none"
    >
      <defs>
        <clipPath id={id + 'arch'}>
          <rect width="224" height="253" rx="112" />
          <rect y="112" width="224" height="167" rx="40" />
        </clipPath>
        <clipPath id={id + 'flower'}>
          <path d="M93 19C140 -25 203 39 166 86C210 133 148 198 94 163C47 209 -18 147 20 93C-23 45 39 -20 93 19Z" />
        </clipPath>
        <clipPath id={id + 'pentagon'}>
          <path d="M70 5Q80 -2 91 5L154 51Q162 57 158 69L133 143Q130 154 118 154H42Q30 154 27 143L2 69Q-2 57 7 51Z" />
        </clipPath>
      </defs>
      <g stroke="currentColor" opacity=".62">
        <path d="M12 277C-22 164 488 -39 541 120S29 471 12 277Z" />
        <path d="M66 272V178a130 130 0 0 1 260 0v130a74 74 0 0 0 148 0v-66" />
        <path d="M46 272V178a150 150 0 0 1 300 0v130a54 54 0 0 0 108 0v-66" />
      </g>
      <g
        transform="translate(84 70) rotate(-8 112 138)"
        clipPath={'url(#' + id + 'arch)'}
      >
        <image
          href="/students.webp"
          width="672"
          height="448"
          x="-224"
          y="-38"
        />
      </g>
      <g
        transform="translate(343 15) rotate(9 93 90)"
        clipPath={'url(#' + id + 'flower)'}
      >
        <image href="/students.webp" width="558" height="372" y="-58" />
      </g>
      <g
        transform="translate(329 243) rotate(9 80 77)"
        clipPath={'url(#' + id + 'pentagon)'}
      >
        <image
          href="/students.webp"
          width="480"
          height="320"
          x="-320"
          y="-41"
        />
      </g>
      <path
        d="M6 139Q48 135 55 85Q60 132 104 139Q59 146 55 192Q48 146 6 139"
        fill="#ffcc63"
        stroke="#181818"
        strokeWidth="2"
      />
      <image
        href="/spark.svg"
        x="252"
        y="270"
        width="88"
        height="88"
        transform="rotate(12 296 314)"
      />
      <path
        d="M486 236l17-4-4-17 15 10 10-15 2 18 18-2-12 13 13 12-18-1 1 18-12-14-13 12 4-17-18-2 14-8z"
        fill="currentColor"
      />
      <path
        d="M20 320c29 71 94 49 76 32s-40 53 87 24m-23-11 25 10-17 19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
