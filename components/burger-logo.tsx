export function BurgerLogo({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <circle cx="40" cy="40" r="38" fill="#c23c22" />
      <circle cx="40" cy="40" r="34" fill="#f6efe2" />
      <ellipse cx="40" cy="57" rx="24" ry="7" fill="#b4531a" />
      <ellipse cx="40" cy="55" rx="23" ry="6" fill="#d97706" />
      <rect x="17" y="47" width="46" height="5" rx="2" fill="#7f1d1d" />
      <path d="M16 45c5-4 9 2 14-1s8 3 12 0 8 3 12 0 7 2 10 3v3H16z" fill="#16a34a" />
      <rect x="18" y="39" width="44" height="5" rx="1.5" fill="#ef4444" />
      <path d="M17 35h46l-3 5H20z" fill="#fbbf24" />
      <rect x="16" y="29" width="48" height="8" rx="3" fill="#6b3f1f" />
      <rect x="18" y="30.5" width="44" height="3" fill="#8b5a2b" />
      <rect x="19" y="24" width="10" height="6" rx="1" fill="#9a3412" />
      <rect x="32" y="23" width="16" height="6" rx="1" fill="#9a3412" />
      <rect x="51" y="24" width="10" height="6" rx="1" fill="#9a3412" />
      <ellipse cx="40" cy="22" rx="24" ry="11" fill="#ca8a04" />
      <ellipse cx="40" cy="20" rx="22" ry="9" fill="#facc15" />
      <circle cx="28" cy="18" r="1.3" fill="#fef3c7" />
      <circle cx="37" cy="16" r="1.2" fill="#fef3c7" />
      <circle cx="45" cy="17" r="1.4" fill="#fef3c7" />
      <circle cx="53" cy="19" r="1.1" fill="#fef3c7" />
      <circle cx="32" cy="22" r="1" fill="#fef3c7" />
      <circle cx="48" cy="22" r="1.1" fill="#fef3c7" />
    </svg>
  );
}
