/**
 * MedShare brand emblem rendered in emerald green and white clinical shield geometry.
 */
export function BrandMark({ className = 'h-9 w-9' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#059669" />
      <path
        d="M18 7.5L26 11V17.75C26 22.85 22.58 27.42 18 28.75C13.42 27.42 10 22.85 10 17.75V11L18 7.5Z"
        fill="#0F2942"
        fillOpacity="0.2"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M18 13.75V21.75M14 17.75H22"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
