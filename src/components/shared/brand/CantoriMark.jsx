const CantoriMark = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="cantoriCGrad" x1="18" y1="8" x2="46" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#e5ebf2" />
        <stop offset="100%" stopColor="#b5c2d1" />
      </linearGradient>
    </defs>
    {/* High-contrast editorial serif C monogram */}
    <path
      d="M47.6 12.2V23.4H46.1C44.5 17.5 40.2 13.7 34.4 13.7C26.2 13.7 21.8 20.6 21.8 32C21.8 43.2 26.6 50.1 35.1 50.1C40.7 50.1 45 47.2 48.2 42.1L49.8 43.3C46.3 49.4 40.7 53 33.4 53C21.1 53 13 44.3 13 32C13 19.6 21.4 11 33.8 11C37.9 11 41.3 12.1 44 13.9C44.9 14.5 45.8 14.3 46.2 12.2H47.6Z"
      fill="url(#cantoriCGrad)"
    />
  </svg>
);

export default CantoriMark;
