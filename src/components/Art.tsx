// Flat food drawings. Decorative only, so hidden from screen readers.
import type { ReactNode } from "react";

function Drawing({ className = "", box = "0 0 200 200", children }: { className?: string; box?: string; children: ReactNode }) {
  return <svg viewBox={box} className={`art ${className}`} aria-hidden="true">{children}</svg>;
}

export function Citrus({ className, rind = "#f28a1c", flesh = "#ffb347" }: { className?: string; rind?: string; flesh?: string }) {
  return (
    <Drawing className={className}>
      <circle cx="100" cy="100" r="98" fill={rind} />
      <circle cx="100" cy="100" r="87" fill="#fff6e0" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M100 82 82 34q18-13 36 0z" fill={flesh} stroke={flesh} strokeWidth="7" strokeLinejoin="round" transform={`rotate(${i * 45} 100 100)`} />
      ))}
    </Drawing>
  );
}

export function Tomato({ className }: { className?: string }) {
  return (
    <Drawing className={className}>
      <circle cx="100" cy="100" r="97" fill="#c92f1d" />
      <circle cx="100" cy="100" r="84" fill="#ee5a3c" />
      {[0, 72, 144, 216, 288].map((r) => (
        <g key={r} transform={`rotate(${r} 100 100)`}>
          <path d="M100 82C76 66 72 40 86 32q14-6 28 0c14 8 10 34-14 50z" fill="#c92f1d" />
          <ellipse cx="92" cy="50" rx="4" ry="7" fill="#ffd98a" /><ellipse cx="107" cy="48" rx="4" ry="7" fill="#ffd98a" /><ellipse cx="100" cy="65" rx="4" ry="6" fill="#ffd98a" />
        </g>
      ))}
    </Drawing>
  );
}

export function Avocado({ className }: { className?: string }) {
  return (
    <Drawing className={className} box="0 0 200 260">
      <path d="M100 4c34 0 46 40 58 78 14 42 38 58 38 98 0 46-42 76-96 76S4 226 4 180c0-40 24-56 38-98C54 44 66 4 100 4z" fill="#2f5b2c" />
      <path d="M100 18c25 0 36 36 46 70 13 42 36 58 36 92 0 38-36 62-82 62s-82-24-82-62c0-34 23-50 36-92 10-34 21-70 46-70z" fill="#a9cb52" />
      <path d="M100 38c17 0 25 28 34 58 11 38 32 54 32 82 0 31-29 50-66 50s-66-19-66-50c0-28 21-44 32-82 9-30 17-58 34-58z" fill="#f0eea0" />
      <circle cx="100" cy="172" r="40" fill="#7a4322" /><path d="M76 160q8-18 26-18" stroke="#a9693f" strokeWidth="8" strokeLinecap="round" fill="none" />
    </Drawing>
  );
}

export function Radish({ className }: { className?: string }) {
  return (
    <Drawing className={className} box="0 0 200 280">
      <path d="M98 112C60 90 40 40 62 8c26 14 38 60 36 104zM102 112c-6-46 6-92 40-104 18 36-2 84-40 104z" fill="#4f9a3f" />
      <path d="M100 104c52 0 82 24 82 62 0 42-44 62-66 74-8 6-12 18-16 36-4-18-8-30-16-36-22-12-66-32-66-74 0-38 30-62 82-62z" fill="#d92e62" />
      <path d="M84 240c-12-7-30-15-44-28 38 12 82 12 120 0-14 13-32 21-44 28-8 6-12 18-16 36-4-18-8-30-16-36z" fill="#fff" />
      <path d="M44 156q6-24 32-30" stroke="#f27b9f" strokeWidth="9" strokeLinecap="round" fill="none" />
    </Drawing>
  );
}
