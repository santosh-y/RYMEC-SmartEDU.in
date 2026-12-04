import React from 'react';

export function BrandMark({
  className = 'w-9 h-9',
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const rectFillClass =
    variant === 'dark'
      ? 'fill-white dark:fill-[#111B2E]'
      : 'fill-[#F1F5F9] dark:fill-[#162238]';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="9.25"
        className={`${rectFillClass} stroke-slate-300 dark:stroke-[#26344E]`}
        strokeWidth="1.5"
      />
      <path
        d="M20 9.5L31.5 15.25L20 21L8.5 15.25L20 9.5Z"
        className="stroke-[#0F172A] dark:stroke-[#F8FAFC]"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M13 18V25.25C13 27.25 16.134 29.25 20 29.25C23.866 29.25 27 27.25 27 25.25V18"
        className="stroke-[#0F172A] dark:stroke-[#F8FAFC]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M30 16.75V24"
        className="stroke-[#0891B2] dark:stroke-[#22D3EE]"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="25.5" r="2.1" className="fill-[#0891B2] dark:fill-[#22D3EE]" />
      <circle cx="20" cy="15.25" r="2.2" fill="#6366F1" />
    </svg>
  );
}
