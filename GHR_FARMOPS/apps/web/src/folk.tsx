import React from "react";

/**
 * Refined Indian Agricultural & Folk Micro-motifs
 * Modern geometric interpretations of traditional Warli & Rangoli rhythm lines,
 * grain-sheaf geometries, and APMC authentication seals.
 */

export function FolkBorder({ className = "" }: { className?: string }) {
  return (
    <div className={`folk-border-wrap ${className}`} aria-hidden="true">
      <svg
        className="folk-pattern-svg"
        width="100%"
        height="8"
        viewBox="0 0 400 8"
        preserveAspectRatio="none"
      >
        <pattern
          id="folk-grain-pattern"
          width="24"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          {/* Subtle geometric grain chevron rhythm */}
          <path
            d="M0 4 L6 1 L12 4 L18 7 L24 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
          <circle cx="12" cy="4" r="1.2" fill="currentColor" opacity="0.8" />
        </pattern>
        <rect width="100%" height="8" fill="url(#folk-grain-pattern)" />
      </svg>
    </div>
  );
}

export function FolkSeal({
  label = "APMC CERTIFIED",
  sublabel = "NASHIK CORRIDOR",
}: {
  label?: string;
  sublabel?: string;
}) {
  return (
    <div className="folk-seal" aria-label={`${label} - ${sublabel}`}>
      <div className="seal-ring outer" />
      <div className="seal-ring inner" />
      <div className="seal-content">
        <span className="seal-tag">{label}</span>
        <span className="seal-star">✦ ✦ ✦</span>
        <span className="seal-sub">{sublabel}</span>
      </div>
    </div>
  );
}

export function HarvestBadge({
  grade = "Grade A",
  origin = "Nashik Hub",
}: {
  grade?: string;
  origin?: string;
}) {
  return (
    <div className="harvest-folk-badge">
      <span className="badge-flourish">🌾</span>
      <span className="badge-text">
        <strong>{grade}</strong> · {origin}
      </span>
    </div>
  );
}
