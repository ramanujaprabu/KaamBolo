// Minimal line-icon set (Feather-style: 1.75 stroke, rounded caps, 20x20
// viewBox) replacing emoji throughout the app. `currentColor` everywhere so
// icons inherit whatever text color their wrapping element already has --
// no separate color prop needed.
import { SVGProps } from "react";

const base = {
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IconMic(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="7" y="2.5" width="6" height="9.5" rx="3" />
      <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0" />
      <path d="M10 15v2.5M7 17.5h6" />
    </svg>
  );
}

export function IconStop(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="5" y="5" width="10" height="10" rx="1.5" />
    </svg>
  );
}

export function IconChart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M3 17V9M10 17V3M17 17v-6" />
    </svg>
  );
}

export function IconAlertTriangle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M10 3.5 2.5 16.5h15L10 3.5Z" />
      <path d="M10 8.5v3.2M10 14.3h.01" />
    </svg>
  );
}

export function IconRepeat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7.5h9.5a2.5 2.5 0 0 1 2.5 2.5v1" />
      <path d="M7 4.5 4 7.5l3 3" />
      <path d="M16 12.5H6.5A2.5 2.5 0 0 1 4 10v-1" />
      <path d="M13 15.5l3-3-3-3" />
    </svg>
  );
}

export function IconMessage(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M3 4.5h14v9H8l-3.5 3v-3H3v-9Z" />
    </svg>
  );
}

export function IconUsers(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <circle cx="7.5" cy="7" r="2.75" />
      <path d="M2.5 16c0-2.6 2.2-4.5 5-4.5s5 1.9 5 4.5" />
      <path d="M13 7.3a2.5 2.5 0 1 1 2.2 3.95" />
      <path d="M17.5 16c0-2-1.4-3.6-3.3-4.2" />
    </svg>
  );
}

export function IconDown(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M10 3v10M6 9.5 10 13.5 14 9.5" />
      <path d="M4 17h12" />
    </svg>
  );
}

export function IconUp(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M10 17V7M6 10.5 10 6.5 14 10.5" />
      <path d="M4 3h12" />
    </svg>
  );
}

export function IconCheckCircle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <circle cx="10" cy="10" r="7" />
      <path d="M6.8 10.2 9 12.4l4.2-5" />
    </svg>
  );
}

export function IconXCircle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <circle cx="10" cy="10" r="7" />
      <path d="M7.5 7.5l5 5M12.5 7.5l-5 5" />
    </svg>
  );
}

export function IconInfo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 9.2v4M10 6.8h.01" />
    </svg>
  );
}

export function IconClipboard(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <rect x="5" y="4" width="10" height="13" rx="1.5" />
      <path d="M7.5 4V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1" />
      <path d="M7.5 9h5M7.5 12.5h5" />
    </svg>
  );
}

export function IconPackage(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M3 6.5 10 3l7 3.5-7 3.5-7-3.5Z" />
      <path d="M3 6.5V14l7 3.5V10M17 6.5V14l-7 3.5" />
    </svg>
  );
}

export function IconSpark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M10 2.5 11.6 8 17 9.6l-5.4 1.6L10 17l-1.6-5.8L3 9.6 8.4 8 10 2.5Z" />
    </svg>
  );
}

export function IconPlug(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base} {...props}>
      <path d="M7 7V3M13 7V3" />
      <path d="M5.5 7h9v3.5a4.5 4.5 0 0 1-9 0V7Z" />
      <path d="M10 14.5V17" />
    </svg>
  );
}
