interface LogoProps {
  size?: number;
  className?: string;
  variant?: 'wordmark' | 'icon';
}

export default function VelaLogo({ size = 32, className = '', variant = 'wordmark' }: LogoProps) {
  if (variant === 'icon') {
    return (
      <img
        src="/vela-icon.svg"
        alt="VELA"
        width={size}
        height={size}
        className={className}
      />
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src="/vela-icon.svg"
        alt="VELA"
        width={size}
        height={size}
        className="shrink-0"
        style={{ filter: 'drop-shadow(0 8px 24px var(--logo-mark-shadow))' }}
      />
      <span
        className="text-[2.35rem] font-extrabold leading-none tracking-[-0.06em] lowercase"
        style={{
          fontFamily: 'Montserrat, Inter, system-ui, sans-serif',
          color: 'var(--logo-wordmark)',
        }}
      >
        vela
      </span>
    </div>
  );
}
