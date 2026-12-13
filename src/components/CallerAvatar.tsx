import { getCallerInitials } from '../utils/callHelpers';

interface CallerAvatarProps {
  name: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'tile' | 'circle';
  showPulse?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<CallerAvatarProps['size']>, string> = {
  sm: 'w-10 h-10 text-[13px]',
  md: 'w-12 h-12 text-[14px]',
  lg: 'w-16 h-16 text-[20px]',
  xl: 'w-24 h-24 text-[28px]',
};

export function CallerAvatar({
  name,
  color,
  size = 'md',
  variant = 'tile',
  showPulse = false,
}: CallerAvatarProps) {
  const initials = getCallerInitials(name);
  const radiusClass = variant === 'circle' ? 'rounded-full' : 'rounded-[8px]';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {showPulse && (
        <>
          <span
            aria-hidden="true"
            className={`absolute inset-0 ${radiusClass} animate-ring-ripple pointer-events-none`}
            style={{ backgroundColor: `${color}28` }}
          />
          <span
            aria-hidden="true"
            className={`absolute inset-0 ${radiusClass} animate-ring-ripple-delayed pointer-events-none`}
            style={{ backgroundColor: `${color}18` }}
          />
        </>
      )}
      <div
        className={`relative z-10 ${radiusClass} flex items-center justify-center font-semibold tracking-[0.2px] select-none border ${SIZE_CLASSES[size]}`}
        style={{
          backgroundColor: `${color}1f`,
          borderColor: `${color}45`,
          color,
        }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        >
          {variant === 'circle' ? (
            <circle
              cx="50"
              cy="50"
              r="43"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          ) : (
            <rect
              x="7"
              y="7"
              width="86"
              height="86"
              rx="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 5"
            />
          )}
        </svg>
        <span className="relative z-10">{initials}</span>
      </div>
    </div>
  );
}
