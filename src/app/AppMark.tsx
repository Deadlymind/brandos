/** The app's sign, an open spread with a circle across the fold, in the colours of the band it stands on. */
export function AppMark() {
  return (
    <svg className="app-mark" viewBox="5 5 38 38" width="30" height="30" aria-hidden="true">
      <path d="M6 9h15v7a8 8 0 0 0 0 16v7H6z" fill="var(--on-brand)" />
      <path d="M27 6h15v36H27V32a8 8 0 0 0 0-16z" fill="var(--second-page)" />
      <path d="M27 16a8 8 0 0 1 0 16z" fill="var(--on-brand)" />
    </svg>
  );
}
