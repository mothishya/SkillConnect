export default function Logo({ size = 34 }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#26336f" />
      <path d="M20 26a8 8 0 0 1 8-8h8" stroke="#2ec4b6" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M44 38a8 8 0 0 1-8 8h-8" stroke="#8b6cf6" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="18" r="5" fill="#2ec4b6" />
      <circle cx="24" cy="46" r="5" fill="#8b6cf6" />
    </svg>
  );
}
