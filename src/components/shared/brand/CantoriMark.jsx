const CantoriMark = ({ className = '' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    {/* Subtle outer architectural frame */}
    <rect
      x="6"
      y="6"
      width="52"
      height="52"
      rx="14"
      stroke="currentColor"
      strokeOpacity="0.18"
      strokeWidth="1.5"
    />
    {/* Refined geometric C monogram */}
    <path
      d="M44.5 21.5C41.4 17.5 36.8 15.2 31.4 15.2C21.8 15.2 14.5 22.5 14.5 32C14.5 41.5 21.8 48.8 31.4 48.8C36.8 48.8 41.4 46.5 44.5 42.5"
      stroke="currentColor"
      strokeWidth="4.4"
      strokeLinecap="round"
    />
    {/* Inner precision arc + vertical pillar accent */}
    <path
      d="M39.2 25.4C37.2 23 34.4 21.6 31.2 21.6C25.2 21.6 20.8 26.1 20.8 32C20.8 37.9 25.2 42.4 31.2 42.4C34.4 42.4 37.2 41 39.2 38.6"
      stroke="#7dd3fc"
      strokeOpacity="0.82"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="45.2" cy="32" r="2.4" fill="#7dd3fc" />
  </svg>
);

export default CantoriMark;
