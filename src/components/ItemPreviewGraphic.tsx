import React from 'react';
import { CatalogItem, getRacketDesign } from '../shared/catalog';

interface ItemPreviewGraphicProps {
  item: CatalogItem;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ItemPreviewGraphic: React.FC<ItemPreviewGraphicProps> = ({
  item,
  size = 'md',
  className = '',
}) => {
  const heightClass =
    size === 'sm' ? 'h-16' : size === 'lg' ? 'h-24 @4xl:h-28' : 'h-16 @4xl:h-24';

  const rarityGlow =
    item.rarity === 'legendary'
      ? 'from-amber-400/20 via-amber-500/5'
      : item.rarity === 'epic'
        ? 'from-purple-500/20 via-purple-500/5'
        : item.rarity === 'rare'
          ? 'from-sky-500/20 via-sky-500/5'
          : 'from-slate-400/15 via-slate-500/5';

  return (
    <div
      data-testid={`item-preview-${item.id}`}
      className={`relative w-full ${heightClass} rounded-lg overflow-hidden bg-gradient-to-b ${rarityGlow} to-[#040914] border border-white/8 flex items-center justify-center ${className}`}
    >
      {/* Subtle tactical backdrop radial */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${item.secondaryColor}44, transparent 68%)`,
        }}
      />

      {item.category === 'racket' ? (
        <RacketSvg item={item} />
      ) : item.category === 'jersey' ? (
        <JerseySvg item={item} />
      ) : item.category === 'headgear' ? (
        <HeadgearSvg item={item} />
      ) : item.category === 'shoes' ? (
        <ShoesSvg item={item} />
      ) : item.category === 'trail' ? (
        <TrailSvg item={item} />
      ) : (
        <ArchetypeSvg item={item} />
      )}
    </div>
  );
};

const RacketSvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const d = getRacketDesign(item);
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  return (
    <svg
      viewBox="0 0 120 96"
      className="relative z-10 w-full h-full p-1 drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
      aria-hidden="true"
    >
      {/* Tilted full racket showcase */}
      <g transform="translate(60,48) rotate(32) translate(-60,-52)">
        {/* 1. GRIP + POMMEL */}
        {d.gripStyle === 'pro_flared' ? (
          <polygon points="55,95 65,95 63.2,89 56.8,89" fill={s} />
        ) : (
          <rect x="56" y="90" width="8" height="4.5" rx="1.5" fill={p} />
        )}
        <rect x="57.2" y="75" width="5.6" height="15" rx="2" fill={a} />
        {d.gripStyle === 'spiral_ridge' ? (
          <g stroke={p} strokeWidth="1.5">
            <line x1="57" y1="77" x2="63" y2="80" />
            <line x1="57" y1="81" x2="63" y2="84" />
            <line x1="57" y1="85" x2="63" y2="88" />
          </g>
        ) : d.gripStyle === 'pro_flared' ? (
          <g>
            <rect x="57" y="79" width="6" height="4" fill={p} />
            <rect x="57.2" y="75" width="5.6" height="15" rx="2" fill="none" stroke={s} strokeWidth="1" />
          </g>
        ) : (
          <line x1="57" y1="82" x2="63" y2="82" stroke={p} strokeWidth="1.2" />
        )}
        {/* Cone */}
        <polygon points="56.5,75 63.5,75 61.8,69.5 58.2,69.5" fill={p} />

        {/* 2. SHAFT */}
        {d.shaftStyle === 'twin_flex' ? (
          <g>
            <line x1="58.2" y1="70" x2="58.5" y2="52" stroke={p} strokeWidth="2.1" />
            <line x1="61.8" y1="70" x2="61.5" y2="52" stroke={p} strokeWidth="2.1" />
            <circle cx="60" cy="61" r="1.8" fill={s} />
          </g>
        ) : d.shaftStyle === 'spiral_weave' ? (
          <g>
            <line x1="60" y1="70" x2="60" y2="52" stroke={p} strokeWidth="3.6" />
            <line x1="58" y1="67" x2="62" y2="64" stroke={s} strokeWidth="1.5" />
            <line x1="58" y1="62" x2="62" y2="59" stroke={s} strokeWidth="1.5" />
            <line x1="58" y1="57" x2="62" y2="54" stroke={s} strokeWidth="1.5" />
          </g>
        ) : d.shaftStyle === 'heavy_taper' ? (
          <g>
            <polygon points="57.5,70 62.5,70 61.4,52 58.6,52" fill={p} />
            <rect x="58" y="59" width="4" height="2.4" fill={a} />
          </g>
        ) : d.shaftStyle === 'blade_rib' ? (
          <g>
            <polygon points="57.6,65 58.8,52 61.2,52 62.4,65 61.5,70 58.5,70" fill={p} />
            <line x1="60" y1="52" x2="60" y2="69" stroke={s} strokeWidth="1.3" />
          </g>
        ) : (
          <line x1="60" y1="70" x2="60" y2="52" stroke={p} strokeWidth="3.2" />
        )}

        {/* 3. THROAT / T-JOINT */}
        {d.throatStyle === 'y_fork' ? (
          <g stroke={s} strokeWidth="2.6" strokeLinecap="round">
            <line x1="60" y1="53" x2="52" y2="45" />
            <line x1="60" y1="53" x2="68" y2="45" />
          </g>
        ) : d.throatStyle === 'twin_truss' ? (
          <g stroke={p} strokeWidth="2.4" strokeLinecap="round">
            <line x1="60" y1="53.5" x2="51.5" y2="45" />
            <line x1="60" y1="53.5" x2="68.5" y2="45" />
            <line x1="53.5" y1="47.5" x2="66.5" y2="47.5" />
            <circle cx="60" cy="47.5" r="2" fill={a} stroke="none" />
          </g>
        ) : d.throatStyle === 'winged_guard' ? (
          <polygon
            points="48,45 57,53.5 63,53.5 72,45 67,43 53,43"
            fill={p}
            stroke={s}
            strokeWidth="1.4"
          />
        ) : d.throatStyle === 'diamond_core' ? (
          <g>
            <line x1="60" y1="53.5" x2="52" y2="45" stroke={s} strokeWidth="2.5" />
            <line x1="60" y1="53.5" x2="68" y2="45" stroke={s} strokeWidth="2.5" />
            <polygon points="60,42 64.2,46.8 60,51.2 55.8,46.8" fill={a} stroke={p} strokeWidth="1.2" />
          </g>
        ) : (
          <rect x="54.5" y="45" width="11" height="5" rx="2" fill={s} />
        )}

        {/* 4. STRING BED & STENCILS */}
        <g stroke={a} strokeOpacity="0.65" strokeWidth="0.9">
          {d.stringStyle === 'power_fan' ? (
            <>
              <line x1="54" y1="44" x2="49" y2="11" />
              <line x1="57" y1="44" x2="54.5" y2="10" />
              <line x1="60" y1="44" x2="60" y2="9.5" />
              <line x1="63" y1="44" x2="65.5" y2="10" />
              <line x1="66" y1="44" x2="71" y2="11" />
            </>
          ) : (
            <>
              <line x1="50" y1="15" x2="50" y2="39" />
              <line x1="55" y1="10" x2="55" y2="44" />
              <line x1="60" y1="9" x2="60" y2="45" />
              <line x1="65" y1="10" x2="65" y2="44" />
              <line x1="70" y1="15" x2="70" y2="39" />
            </>
          )}
          <line x1="47" y1="15" x2="73" y2="15" />
          <line x1="45" y1="21" x2="75" y2="21" />
          <line x1="44.5" y1="27" x2="75.5" y2="27" />
          <line x1="45.5" y1="33" x2="74.5" y2="33" />
          <line x1="48" y1="39" x2="72" y2="39" />
        </g>

        {d.stringStyle === 'sweetspot_stencil' && (
          <polygon points="60,18 67,27 60,36 53,27" fill="none" stroke={s} strokeWidth="1.8" />
        )}
        {d.stringStyle === 'dual_cross' && (
          <g stroke={s} strokeWidth="1.8" strokeLinecap="round">
            <line x1="54" y1="20" x2="66" y2="34" />
            <line x1="66" y1="20" x2="54" y2="34" />
          </g>
        )}
        {d.stringStyle === 'lightning_stencil' && (
          <polygon points="62,16 54,28 60,28 57,38 66,25 60,25" fill={s} opacity="0.92" />
        )}

        {/* 5. FULL HEAD FRAME & STRUCTURAL HARDWARE */}
        {d.headStyle === 'iso_weighted' ? (
          <g>
            <rect x="42.5" y="7" width="35" height="39" rx="12" fill="none" stroke={s} strokeWidth="3.8" />
            <rect x="39.5" y="21" width="4" height="11" rx="1" fill={a} />
            <rect x="76.5" y="21" width="4" height="11" rx="1" fill={a} />
          </g>
        ) : d.headStyle === 'box_armor' ? (
          <g>
            <polygon
              points="50,7 70,7 77.5,16 77.5,36 69,46 51,46 42.5,36 42.5,16"
              fill="none"
              stroke={s}
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <polygon
              points="50,7 70,7 77.5,16 77.5,36 69,46 51,46 42.5,36 42.5,16"
              fill="none"
              stroke={p}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>
        ) : d.headStyle === 'hex_cyber' ? (
          <g>
            <polygon
              points="60,5 77,15 76,37 60,47 44,37 43,15"
              fill="none"
              stroke={s}
              strokeWidth="3.6"
              strokeLinejoin="miter"
            />
            <circle cx="60" cy="5" r="2.2" fill={a} />
            <circle cx="43" cy="15" r="2.2" fill={a} />
            <circle cx="77" cy="15" r="2.2" fill={a} />
          </g>
        ) : d.headStyle === 'aero_vented' ? (
          <g>
            <ellipse cx="60" cy="27" rx="15.5" ry="20" fill="none" stroke={s} strokeWidth="3.2" />
            <path d="M40.5,18 Q37,27 40.5,36" fill="none" stroke={a} strokeWidth="2.1" strokeLinecap="round" />
            <path d="M79.5,18 Q83,27 79.5,36" fill="none" stroke={a} strokeWidth="2.1" strokeLinecap="round" />
          </g>
        ) : d.headStyle === 'teardrop_crest' ? (
          <g>
            <path
              d="M60,6 C78,6 79,28 67,46 L53,46 C41,28 42,6 60,6 Z"
              fill="none"
              stroke={s}
              strokeWidth="3.6"
            />
            <polygon points="53,7 60,1.5 67,7" fill={a} />
          </g>
        ) : d.headStyle === 'phoenix_wing' ? (
          <g>
            <ellipse cx="60" cy="27" rx="15.5" ry="19.5" fill="none" stroke={s} strokeWidth="3.5" />
            <polygon points="44.5,22 33,10 38,24 34,32 45,35" fill={a} />
            <polygon points="75.5,22 87,10 82,24 86,32 75,35" fill={a} />
          </g>
        ) : d.headStyle === 'dragon_claw' ? (
          <g>
            <rect x="43" y="8" width="34" height="38" rx="11" fill="none" stroke={s} strokeWidth="3.8" />
            <polygon points="53,8 44,-1 43,12" fill={a} />
            <polygon points="67,8 76,-1 77,12" fill={a} />
            <polygon points="43,23 36,17 43,30" fill={a} />
            <polygon points="77,23 84,17 77,30" fill={a} />
          </g>
        ) : d.headStyle === 'lightning_split' ? (
          <g>
            <ellipse cx="60" cy="27" rx="16" ry="19.5" fill="none" stroke={s} strokeWidth="3.4" />
            <polygon points="45,16 34,6 42,24" fill={a} />
            <polygon points="75,33 86,43 78,25" fill={a} />
          </g>
        ) : d.headStyle === 'sovereign_halo' ? (
          <g>
            <ellipse cx="60" cy="27" rx="15.8" ry="19.5" fill="none" stroke={s} strokeWidth="3.8" />
            <ellipse
              cx="60"
              cy="27"
              rx="19.8"
              ry="23"
              fill="none"
              stroke={a}
              strokeWidth="1.6"
              strokeDasharray="24 6"
            />
            <polygon points="54,7 60,0 66,7" fill={p} />
            <circle cx="60" cy="4.2" r="2" fill={a} />
          </g>
        ) : (
          <g>
            <ellipse cx="60" cy="27" rx="15.5" ry="19.5" fill="none" stroke={s} strokeWidth="3.4" />
            <path d="M51,9 Q60,5 69,9" fill="none" stroke={p} strokeWidth="2.4" />
          </g>
        )}
      </g>
    </svg>
  );
};

const JerseySvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;
  const pat = item.jerseyPattern ?? 'solid';

  return (
    <svg viewBox="0 0 120 90" className="relative z-10 w-full h-full p-2" aria-hidden="true">
      <defs>
        <clipPath id={`jc-${item.id}`}>
          <path d="M35,14 L46,11 Q60,19 74,11 L85,14 L103,32 L93,45 L83,38 L83,80 L37,80 L37,38 L27,45 L17,32 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#jc-${item.id})`}>
        <rect x="15" y="10" width="90" height="75" fill={p} />
        {pat === 'halves' && <rect x="60" y="10" width="45" height="75" fill={s} />}
        {pat === 'stripe' && (
          <>
            <rect x="44" y="10" width="7" height="75" fill={s} />
            <rect x="69" y="10" width="7" height="75" fill={s} />
          </>
        )}
        {pat === 'chevron' && (
          <polygon points="35,34 60,50 85,34 85,46 60,62 35,46" fill={s} />
        )}
        {pat === 'sash' && <polygon points="32,12 48,12 90,82 74,82" fill={s} />}
        {pat === 'tiger' && (
          <g fill={s} opacity="0.88">
            <polygon points="35,28 55,34 35,40" />
            <polygon points="85,36 62,43 85,49" />
            <polygon points="35,54 58,60 35,66" />
          </g>
        )}
        {pat === 'gradient' && (
          <polygon points="35,52 85,38 85,82 35,82" fill={s} opacity="0.82" />
        )}
      </g>
      <path
        d="M35,14 L46,11 Q60,19 74,11 L85,14 L103,32 L93,45 L83,38 L83,80 L37,80 L37,38 L27,45 L17,32 Z"
        fill="none"
        stroke={a}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M46,11 Q60,21 74,11" fill="none" stroke={a} strokeWidth="2.5" />
    </svg>
  );
};

const HeadgearSvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;
  const st = item.headgearStyle ?? 'sweatband';

  return (
    <svg viewBox="0 0 120 90" className="relative z-10 w-full h-full p-2" aria-hidden="true">
      {st === 'crown' ? (
        <g>
          <polygon
            points="28,66 24,28 44,44 60,18 76,44 96,28 92,66"
            fill={p}
            stroke={s}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="28" y="60" width="64" height="9" rx="3" fill={s} />
          <circle cx="60" cy="48" r="4" fill={a} />
          <circle cx="42" cy="52" r="2.8" fill={a} />
          <circle cx="78" cy="52" r="2.8" fill={a} />
        </g>
      ) : st === 'shades' ? (
        <g>
          <path d="M22,38 L34,36 L86,36 L98,38" stroke={s} strokeWidth="3" fill="none" />
          <polygon points="24,36 56,36 52,58 27,54" fill={p} stroke={s} strokeWidth="2.4" />
          <polygon points="64,36 96,36 93,54 68,58" fill={p} stroke={s} strokeWidth="2.4" />
          <line x1="30" y1="42" x2="46" y2="42" stroke={a} strokeWidth="2" opacity="0.85" />
          <line x1="70" y1="42" x2="86" y2="42" stroke={a} strokeWidth="2" opacity="0.85" />
        </g>
      ) : st === 'cap' ? (
        <g>
          <path d="M30,54 A28,28 0 0,1 86,54 Z" fill={p} stroke={s} strokeWidth="2.4" />
          <path d="M78,50 L106,56 Q90,62 66,55 Z" fill={s} stroke={a} strokeWidth="1.4" />
          <path d="M48,30 L62,27 L64,46" fill="none" stroke={a} strokeWidth="2.2" />
        </g>
      ) : st === 'visor' ? (
        <g>
          <rect x="28" y="34" width="60" height="14" rx="5" fill={p} stroke={s} strokeWidth="2.2" />
          <path d="M32,46 L98,54 Q70,66 28,50 Z" fill={s} opacity="0.86" stroke={a} strokeWidth="1.5" />
        </g>
      ) : st === 'ninja' ? (
        <g>
          <rect x="26" y="34" width="64" height="15" rx="4" fill={p} stroke={s} strokeWidth="2.2" />
          <path d="M88,39 Q104,31 112,38 Q100,45 88,43 Z" fill={s} />
          <path d="M88,44 Q102,48 109,57 Q95,55 86,47 Z" fill={a} />
        </g>
      ) : (
        <g>
          <rect x="26" y="33" width="68" height="22" rx="9" fill={p} stroke={s} strokeWidth="2.4" />
          <line x1="30" y1="44" x2="90" y2="44" stroke={a} strokeWidth="2.4" />
        </g>
      )}
    </svg>
  );
};

const ShoesSvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  return (
    <svg viewBox="0 0 120 90" className="relative z-10 w-full h-full p-2" aria-hidden="true">
      <g transform="translate(8, 8)">
        <path
          d="M16,52 L19,26 L36,24 L47,36 L82,42 Q94,45 93,56 L14,56 Z"
          fill={p}
          stroke={s}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="13" y="54" width="81" height="8.5" rx="3" fill={a} stroke={s} strokeWidth="1.4" />
        <path d="M40,38 L62,48" stroke={s} strokeWidth="3" strokeLinecap="round" />
        <path d="M48,34 L69,44" stroke={a} strokeWidth="2" strokeLinecap="round" />
        <line x1="34" y1="29" x2="43" y2="29" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="37" y1="33" x2="46" y2="33" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
};

const TrailSvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  return (
    <svg viewBox="0 0 120 90" className="relative z-10 w-full h-full p-2" aria-hidden="true">
      <path d="M14,66 Q45,58 84,30" fill="none" stroke={p} strokeWidth="7" strokeLinecap="round" opacity="0.65" />
      <path d="M16,54 Q48,46 84,30" fill="none" stroke={s} strokeWidth="4" strokeLinecap="round" opacity="0.88" />
      <path d="M22,74 Q54,64 84,32" fill="none" stroke={a} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="88" cy="28" r="6.5" fill={a} stroke={s} strokeWidth="2" />
      <polygon points="82,25 71,16 79,32" fill="#f8fafc" opacity="0.92" />
      <circle cx="38" cy="48" r="2.2" fill={a} />
      <circle cx="56" cy="41" r="1.8" fill={s} />
    </svg>
  );
};

const ArchetypeSvg: React.FC<{ item: CatalogItem }> = ({ item }) => {
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  return (
    <svg viewBox="0 0 120 90" className="relative z-10 w-full h-full p-2" aria-hidden="true">
      <circle cx="60" cy="45" r="32" fill={`${p}33`} stroke={s} strokeWidth="1.6" />
      <path d="M35,74 Q39,51 60,51 Q81,51 85,74 Z" fill={p} stroke={s} strokeWidth="2" />
      <circle cx="60" cy="34" r="13.5" fill={a} stroke={s} strokeWidth="2" />
      <path d="M46,31 Q54,16 64,21 Q72,17 75,32 Q63,26 46,31 Z" fill={p} />
    </svg>
  );
};
