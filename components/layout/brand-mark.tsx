type BrandMarkProps = {
  className?: string;
};

/**
 * Invoice Arbiter mark: a folded invoice with a cutout Money Green check on
 * Deep Green. Keep the geometry in sync with app/icon.svg.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="7" fill="#12372A" />
      <path
        d="M10 6.5h8.8l4.7 4.7v12.1a1.2 1.2 0 0 1-1.2 1.2H9.7a1.2 1.2 0 0 1-1.2-1.2V7.7a1.2 1.2 0 0 1 1.2-1.2Z"
        fill="#FAFBF7"
      />
      <path
        d="M18.8 7.4v3.8h3.8"
        fill="none"
        stroke="#12372A"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m12.1 16.5 2.9 2.9 5.5-5.6"
        fill="none"
        stroke="#12372A"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m12.1 16.5 2.9 2.9 5.5-5.6"
        fill="none"
        stroke="#3FA66B"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
