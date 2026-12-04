/** Arch with a sun cut out of it — the Arched Window in miniature. Inherits currentColor. */
export function Logomark({ className }) {
  return (
    <svg viewBox="0 0 20 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M10 0C4.477 0 0 4.477 0 10v14h20V10C20 4.477 15.523 0 10 0Zm0 6.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5Z"
      />
    </svg>
  );
}
