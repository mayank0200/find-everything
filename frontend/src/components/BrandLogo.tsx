import React from "react";
import Link from "next/link";

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const iconSize = size === "sm" ? 30 : size === "lg" ? 42 : 36;
  const textClass =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <Link
      href="/home"
      className="inline-flex items-center gap-2.5 group shrink-0"
      aria-label="Find Everything Home"
    >
      {/* Electric Red (#FF3038) Finder Pin + Magnifying Glass + Letter F */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transition-transform duration-200 group-hover:scale-105"
      >
        <path
          d="M22 4C12.06 4 4 12.06 4 22C4 34.4 22 44.5 22 44.5C22 44.5 40 34.4 40 22C40 12.06 31.94 4 22 4Z"
          fill="#FF3038"
        />
        <circle cx="22" cy="20.5" r="11.5" fill="#FFFFFF" />
        <path
          d="M18.2 14.8H26.4V17.4H21.1V19.6H25.3V22.1H21.1V26.4H18.2V14.8Z"
          fill="#FF3038"
        />
        <path
          d="M31.5 30.5L41.5 40.5"
          stroke="#111111"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M31.5 30.5L41.5 40.5"
          stroke="#FF3038"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-extrabold tracking-tight leading-none ${textClass}`}>
        <span className="text-brand">Find</span>{" "}
        <span className="text-ink">Everything</span>
      </span>
    </Link>
  );
}
