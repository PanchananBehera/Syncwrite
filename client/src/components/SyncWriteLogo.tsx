interface SyncWriteIconProps {
  size?: number;
  className?: string;
}

export function SyncWriteIcon({ size = 36, className = "" }: SyncWriteIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="18" fill="#7B5CFF" />
      <path
        d="M 42 20 C 39 14.5 23 14 20.5 22.5 C 18.5 29 25 32 32 32"
        stroke="#FFFFFF"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 32 32 C 39 32 45.5 35 43.5 41.5 C 41 50 25 49.5 22 44"
        stroke="#C4B5FD"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="32" cy="32" r="4.5" fill="#1DE9B6" stroke="#7B5CFF" strokeWidth="1.5" />
    </svg>
  );
}

interface SyncWriteLogoProps {
  size?: number;
  showTagline?: boolean;
  className?: string;
}

export default function SyncWriteLogo({
  size = 36,
  showTagline = false,
  className = "",
}: SyncWriteLogoProps) {
  const fontSize = Math.round(size * 0.54);

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <SyncWriteIcon size={size} className="shrink-0 shadow-lg shadow-violet-500/25 rounded-[28%]" />
      <div className="flex flex-col leading-none">
        <span
          className="font-bold tracking-tight"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.1 }}
        >
          <span className="text-[#7B5CFF]">Sync</span>
          <span className="text-slate-100">write</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-mono tracking-wide text-slate-400 mt-1">
            Write together, in sync
          </span>
        )}
      </div>
    </div>
  );
}
