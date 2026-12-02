import { useState } from "react";
import { Link } from "react-router-dom";

export const LAUNCHER_URL = "https://grandrp-vn.vercel.app/grandrp-tool.exe";
export const LOGO_WORDMARK = "/landing/v2/logo.webp";
export const LOGO_MARK = "/landing/v2/logo-mark.webp";
export const GUIDE_URL = "https://www.youtube.com/@GrandRPVN";
export const LAUNCHER_META = "Windows 10/11 · 12 MB";

export const SERVERS = [
  {
    code: "vn1",
    label: "GRAND ROLEPLAY",
    ip: "vn1.grandrp-vn.vercel.app:22005",
    note: "Nhập vai đô thị",
  },
  {
    code: "vn2",
    label: "GRAND SURVIVAL",
    ip: "vn2.grandrp-vn.vercel.app:22005",
    note: "Sinh tồn",
  },
];

export function useCopy() {
  const [copied, setCopied] = useState(null);

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied((prev) => (prev === text ? null : prev)), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return { copied, copy };
}

const numberFmt = (maxDigits) =>
  new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: maxDigits,
  });

export function formatValue(unit, val, compact = false) {
  switch (unit) {
    case "money": {
      const abs = Math.abs(val);
      if (compact && abs >= 1e9) return `$${numberFmt(2).format(val / 1e9)} tỷ`;
      if (compact && abs >= 1e6) return `$${numberFmt(1).format(val / 1e6)} triệu`;
      return `$${numberFmt(0).format(val)}`;
    }
    case "hours":
      return `${numberFmt(0).format(val)} giờ`;
    case "points":
      return `${numberFmt(0).format(val)} điểm`;
    case "level":
      return `Cấp ${numberFmt(0).format(val)}`;
    case "time_ms": {
      const ms = Math.max(0, Math.round(val));
      const mins = Math.floor(ms / 60000);
      const secs = Math.floor((ms % 60000) / 1000);
      return `${mins}:${String(secs).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
    }
    default:
      return String(val ?? "");
  }
}

export function formatUpdated(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

export function Crest({ size = "md" }) {
  const px = size === "lg" ? 60 : size === "md" ? 30 : 24;
  return (
    <span className={`lx-crest lx-crest--${size}`} aria-hidden="true">
      <span className="lx-crest__gem" />
      <img
        className="lx-crest__logo"
        src={LOGO_MARK}
        alt=""
        width={px}
        height={px}
        decoding="async"
      />
    </span>
  );
}

export function Brand({ compact = false, size }) {
  return (
    <span
      className={`lx-brand${compact ? " lx-brand--compact" : ""}${
        size ? ` lx-brand--${size}` : ""
      }`}
    >
      <img
        className="lx-brand__logo"
        src={LOGO_WORDMARK}
        alt="GRAND ROLEPLAY"
        width={640}
        height={173}
        decoding="async"
      />
    </span>
  );
}

export function Sparkle({ className, size = 14 }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M12 0C12.9 7.4 16.6 11.1 24 12 16.6 12.9 12.9 16.6 12 24 11.1 16.6 7.4 12.9 0 12 7.4 11.1 11.1 7.4 12 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function DiamondGlyph({ size = 18, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5h11L22 9l-10 11.5L2 9l4.5-5.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M2 9h20M9 3.5 7.6 9 12 20.5 16.4 9 15 3.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        opacity=".7"
      />
    </svg>
  );
}

export function CrownIcon({ size = 22, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M3 7.5 7.6 11 12 4l4.4 7L21 7.5 19.2 18H4.8L3 7.5Z" />
      <rect x="4.8" y="19.2" width="14.4" height="1.8" rx=".9" />
    </svg>
  );
}

export function DownloadIcon({ size = 22, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 3.5v11m0 0 4.5-4.5M12 14.5 7.5 10"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 15.5v2.25A2.75 2.75 0 0 0 7.25 20.5h9.5a2.75 2.75 0 0 0 2.75-2.75V15.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WindowsIcon({ size = 14, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 2.2 6.5 1.3v6.2H0V2.2Zm7.3-1L16 0v7.5H7.3V1.2ZM0 8.3h6.5v6.3L0 13.7V8.3Zm7.3 0H16V16l-8.7-1.2V8.3Z" />
    </svg>
  );
}

export function CheckIcon({ size = 16, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m3.5 8.4 3 3 6-6.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowIcon({ size = 18, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 9h11m0 0-4.5-4.5M14.5 9l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 20, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m5 5 10 10M15 5 5 15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PlayIcon({ size = 16, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M4.5 2.6v10.8c0 .6.6.9 1.1.6l8.5-5.4a.7.7 0 0 0 0-1.2L5.6 2c-.5-.3-1.1 0-1.1.6Z" />
    </svg>
  );
}

export function CopyIcon({ size = 16, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="5.5"
        y="5.5"
        width="8"
        height="8"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M10.5 3.5v-.25A1.75 1.75 0 0 0 8.75 1.5h-5.5A1.75 1.75 0 0 0 1.5 3.25v5.5c0 .97.78 1.75 1.75 1.75h.25"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function DiscordIcon({ size = 20, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19.6 5.3A17.6 17.6 0 0 0 15.3 4l-.55 1.1a16.3 16.3 0 0 0-5.5 0L8.7 4a17.5 17.5 0 0 0-4.35 1.33C1.6 9.45.85 13.47 1.22 17.43a17.7 17.7 0 0 0 5.34 2.7l1.15-1.87a11.4 11.4 0 0 1-1.8-.87l.44-.34a12.6 12.6 0 0 0 11.3 0l.44.34c-.57.34-1.18.63-1.81.87l1.15 1.87a17.6 17.6 0 0 0 5.35-2.7c.43-4.6-.74-8.58-3.17-12.13ZM8.52 15c-1.04 0-1.9-.96-1.9-2.14 0-1.18.84-2.14 1.9-2.14 1.06 0 1.92.97 1.9 2.14 0 1.18-.84 2.14-1.9 2.14Zm6.96 0c-1.04 0-1.9-.96-1.9-2.14 0-1.18.84-2.14 1.9-2.14 1.07 0 1.92.97 1.9 2.14 0 1.18-.83 2.14-1.9 2.14Z" />
    </svg>
  );
}

export function YoutubeIcon({ size = 20, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z" />
    </svg>
  );
}

export function TiktokIcon({ size = 20, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  );
}

export function FacebookIcon({ size = 20, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07Z" />
    </svg>
  );
}

export function DiamondDownload({
  size = "md",
  label = "Tải launcher",
  sub,
  onDownload,
  className,
  anchor,
}) {
  return (
    <a
      href={LAUNCHER_URL}
      className={`lx-dia lx-dia--${size}${className ? ` ${className}` : ""}`}
      onClick={(e) => {
        if (onDownload) {
          e.preventDefault();
          onDownload();
        }
      }}
      data-lx-dl-anchor={anchor ? "" : undefined}
      rel="nofollow"
    >
      <span className="lx-dia__gem">
        <span className="lx-dia__facets" aria-hidden="true" />
        <span className="lx-dia__icon">
          <DownloadIcon size={size === "xl" ? 26 : size === "md" ? 20 : 16} />
        </span>
        <span className="lx-dia__text">
          <strong>{label}</strong>
          {sub && <small>{sub}</small>}
        </span>
        <span className="lx-dia__shine" aria-hidden="true" />
      </span>
      <Sparkle className="lx-spark lx-spark--a" size={size === "xl" ? 22 : 14} />
      <Sparkle className="lx-spark lx-spark--b" size={size === "xl" ? 14 : 10} />
      {size === "xl" && <Sparkle className="lx-spark lx-spark--c" size={18} />}
    </a>
  );
}

export function GemButton({
  children,
  href,
  onClick,
  size = "md",
  variant = "outline",
  className,
  external,
  type = "button",
  disabled,
  busy,
  ariaLabel,
}) {
  const cls = `lx-gem lx-gem--${size} lx-gem--${variant}${busy ? " is-busy" : ""}${
    className ? ` ${className}` : ""
  }`;
  const inner = (
    <>
      <span className="lx-gem__label">
        {busy && <span className="lx-gem__spin" aria-hidden="true" />}
        {children}
      </span>
      <Sparkle className="lx-gem__spark" size={10} />
    </>
  );

  if (href) {
    if (href.startsWith("/") && !external) {
      return (
        <Link className={cls} to={href} onClick={onClick} aria-label={ariaLabel}>
          {inner}
        </Link>
      );
    }
    return (
      <a
        className={cls}
        href={href}
        onClick={onClick}
        aria-label={ariaLabel}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      className={cls}
      type={type}
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      aria-label={ariaLabel}
    >
      {inner}
    </button>
  );
}

export function SectionHead({ eyebrow, title, desc, center = true }) {
  return (
    <div className={`lx-head${center ? " lx-head--center" : ""}`}>
      <span className="lx-eyebrow">
        <i aria-hidden="true" />
        {eyebrow}
        <i aria-hidden="true" />
      </span>
      <h2 className="lx-h2">{title}</h2>
      {desc && <p className="lx-lead">{desc}</p>}
    </div>
  );
}
