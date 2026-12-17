import React from 'react';

interface KineticHeadlineProps {
  text: string;
  highlightToken?: string;
  highlightAll?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const KineticHeadline: React.FC<KineticHeadlineProps> = ({
  text,
  highlightToken,
  highlightAll = false,
  className = '',
  style,
}) => {
  const words = text.split(' ');
  return (
    <h1 className={className} style={style}>
      {words.map((word, idx) => {
        const isAccent =
          highlightAll ||
          (highlightToken !== undefined &&
            word.toLowerCase().includes(highlightToken.toLowerCase()));
        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              className={`kinetic-word py-0.5 ${isAccent ? 'kinetic-gradient-word' : ''}`}
              style={{ animationDelay: `${idx * 55}ms` }}
            >
              {word}
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </h1>
  );
};

interface ScrollScrubStatementProps {
  text: string;
  progress: number; // 0..1 driven continuously by scroll position
  className?: string;
}

export const ScrollScrubStatement: React.FC<ScrollScrubStatementProps> = ({
  text,
  progress,
  className = '',
}) => {
  const words = text.split(' ');
  const clamped = Math.max(0, Math.min(1, progress));
  const total = Math.max(1, words.length);

  return (
    <p className={className}>
      {words.map((word, idx) => {
        const threshold = idx / total;
        const span = 1 / total;
        const local = Math.max(0, Math.min(1, (clamped - threshold) / (span * 1.5)));
        const opacity = 0.4 + local * 0.6;
        const isIlluminated = local > 0.5;

        return (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              className={`inline-block transition-colors duration-200 ${
                isIlluminated ? 'text-white' : 'text-slate-400'
              }`}
              style={{ opacity }}
            >
              {word}
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </p>
  );
};

interface MagneticPullProps {
  children: React.ReactNode;
  className?: string;
}

export const MagneticPull: React.FC<MagneticPullProps> = ({
  children,
  className = '',
}) => {
  const handleMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 5;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 4;
    e.currentTarget.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
  };

  const handleLeave = (e: React.PointerEvent<HTMLSpanElement>) => {
    e.currentTarget.style.setProperty('--mag-x', '0px');
    e.currentTarget.style.setProperty('--mag-y', '0px');
  };

  return (
    <span
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`btn-magnetic-wrap ${className}`}
    >
      {children}
    </span>
  );
};
