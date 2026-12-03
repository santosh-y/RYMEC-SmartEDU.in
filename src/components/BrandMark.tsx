import React from 'react';

export function BrandMark({
  className = 'w-9 h-9',
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const bgFill = variant === 'dark' ? '#111B2E' : '#162238';
  const strokeBorder = '#26344E';
  const strokeMain = '#F8FAFC';
  const primaryAccent = '#6366F1';
  const secondaryAccent = '#22D3EE';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" fill={bgFill} stroke={strokeBorder} strokeWidth="1.5" />
      <path
        d="M20 9.5L31.5 15.25L20 21L8.5 15.25L20 9.5Z"
        stroke={strokeMain}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M13 18V25.25C13 27.25 16.134 29.25 20 29.25C23.866 29.25 27 27.25 27 25.25V18"
        stroke={strokeMain}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M30 16.75V24"
        stroke={secondaryAccent}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="30" cy="25.5" r="2.1" fill={secondaryAccent} />
      <circle cx="20" cy="15.25" r="2.2" fill={primaryAccent} />
    </svg>
  );
}
