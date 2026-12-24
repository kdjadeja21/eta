/** Sun-and-ridge mark with the app name, for the sky headers. */
export function BrandLogo() {
  return (
    <>
      <svg
        viewBox="0 0 32 32"
        className="size-7 shrink-0 max-[359px]:size-6"
        aria-hidden
      >
        <rect width="32" height="32" rx="9" fill="#12463d" />
        <circle cx="21.5" cy="11" r="4.5" fill="#f5bb76" />
        <path d="M0 24 11 13l11 12v7H9a9 9 0 0 1-9-9Z" fill="#9ae5c9" />
        <path d="m9 32 13-13 10 9a9 9 0 0 1-9 4Z" fill="#4fb394" />
      </svg>
      <span>Expense Tracker</span>
    </>
  );
}
