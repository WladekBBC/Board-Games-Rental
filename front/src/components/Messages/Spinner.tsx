type SpinnerProps = {
  /** Fill the whole screen (page loading) or only the parent element */
  full?: boolean;
};

/**
 * Loading indicator, announced to screen readers
 * @param {SpinnerProps} props - size variant
 * @returns {JSX.Element} spinner
 */
export const Spinner = ({ full = true }: SpinnerProps) => (
  <div
    role="status"
    className={`flex items-center justify-center ${full ? "min-h-screen" : ""}`}
  >
    <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" />
    <span className="sr-only">Loading…</span>
  </div>
);
