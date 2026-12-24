/** Open-book mark with the app name, for the sky headers. */
export function BrandLogo() {
  return (
    <>
      <svg
        viewBox="0 0 40 40"
        className="size-7 shrink-0 max-[359px]:size-6 dark:brightness-[2.3] dark:saturate-[0.7]"
        aria-hidden
      >
        <path
          fill="#116349"
          d="M1 10q11 1 17.8 9v18Q12 30 1 30zM39 10q-11 1-17.8 9v18Q28 30 39 30z"
        />
        <path
          fill="#42916c"
          d="M8 3q13 4 13 11l-1 2Q14 10 8 9zM24 5l8-3v7q-5 1-9 5z"
        />
      </svg>
      <span>Expense Tracker</span>
    </>
  );
}
