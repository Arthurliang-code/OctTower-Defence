import React, { useMemo, useState } from 'react';
import { HERO_MAP, RARITY_META, RELIC_MAP } from '../data/gameData';
import { getHeroSpriteDataUrl, getRelicSpriteDataUrl } from '../utils/pixelSprites';

interface HeroPortraitProps {
  heroId: string;
  className?: string;
  showSpriteBadge?: boolean;
}

/**
 * Renders either the bespoke HD-2D generated pixel illustration (with graceful fallback)
 * or an atmospheric HD-2D candlelit pixel diorama portrait for heroes using procedural pixel art.
 */
export const HeroPortrait: React.FC<HeroPortraitProps> = ({
  heroId,
  className = '',
  showSpriteBadge = false,
}) => {
  const hero = HERO_MAP[heroId];
  const [imgFailed, setImgFailed] = useState(false);

  const spriteDataUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getHeroSpriteDataUrl(heroId, 8);
  }, [heroId]);

  if (!hero) return null;

  const hasPhoto = Boolean(hero.portraitUrl) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 35%, ${hero.backdropTone[0]} 0%, ${hero.backdropTone[1]} 85%)`,
      }}
    >
      {hasPhoto ? (
        <img
          src={hero.portraitUrl}
          alt={`${hero.name} - ${hero.title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="relative w-full h-full flex flex-col items-center justify-center">
          {/* HD-2D warm lantern atmospheric glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 42%, ${hero.accentColor}38 0%, transparent 62%)`,
            }}
          />
          {/* Subtle retro stone floor shadow */}
          <div
            className="absolute bottom-[16%] w-16 h-3 rounded-full blur-[2px] opacity-65"
            style={{ backgroundColor: '#050609' }}
          />
          {/* Crisp scaled pixel hero sprite */}
          {spriteDataUrl && (
            <img
              src={spriteDataUrl}
              alt={`${hero.name} 像素立绘`}
              className="pixelated relative z-10 w-[56%] max-w-[110px] h-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
            />
          )}
          {/* Subtle floating pixel embers */}
          <span
            className="absolute top-[22%] left-[22%] w-1.5 h-1.5 animate-firefly"
            style={{ backgroundColor: hero.accentColor }}
          />
          <span
            className="absolute top-[30%] right-[20%] w-1 h-1 animate-firefly"
            style={{ backgroundColor: '#f5d27a', animationDelay: '1.2s' }}
          />
        </div>
      )}

      {/* Measured contrast scrim at bottom */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b0d13] via-[#0b0d13]/55 to-transparent pointer-events-none" />

      {showSpriteBadge && spriteDataUrl && hasPhoto && (
        <div className="absolute top-2 right-2 w-10 h-10 bg-[#0d1018]/85 border border-[#c8a45d]/45 flex items-center justify-center">
          <img
            src={spriteDataUrl}
            alt={hero.name}
            className="pixelated w-8 h-8 object-contain"
          />
        </div>
      )}
    </div>
  );
};

export const PixelSpritePreview: React.FC<{ heroId: string; size?: number }> = ({
  heroId,
  size = 56,
}) => {
  const spriteDataUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return getHeroSpriteDataUrl(heroId, 6);
  }, [heroId]);

  if (!spriteDataUrl) return null;

  return (
    <img
      src={spriteDataUrl}
      alt={heroId}
      style={{ width: size, height: size }}
      className="pixelated object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
    />
  );
};

interface RelicCardVisualProps {
  relicId: string;
  className?: string;
}

const CHARM_TONES: Record<string, [string, string, string]> = {
  lantern: ['#3b2a12', '#121118', '#f5d27a'],
  feather: ['#123034', '#0e131b', '#67e8f9'],
  amulet: ['#142842', '#0d111b', '#38bdf8'],
  crest: ['#2d1b42', '#0f101a', '#e5b95c'],
};

/**
 * Renders HD-2D pixel-art card visual for weapons (generated illustrations)
 * and charms (crisp 16-bit pixel icon in candlelit diorama frame).
 */
export const RelicCardVisual: React.FC<RelicCardVisualProps> = ({
  relicId,
  className = '',
}) => {
  const relic = RELIC_MAP[relicId];
  const [imgFailed, setImgFailed] = useState(false);

  const spriteDataUrl = useMemo(() => {
    if (typeof document === 'undefined' || !relic) return '';
    return getRelicSpriteDataUrl(relic.pixelIcon, 7);
  }, [relic]);

  if (!relic) return null;

  const hasPhoto = Boolean(relic.imageUrl) && !imgFailed;
  const rar = RARITY_META[relic.rarity];
  const tone = CHARM_TONES[relic.pixelIcon] || ['#24201c', '#101219', '#e5b95c'];

  return (
    <div
      className={`relative overflow-hidden select-none border ${className}`}
      style={{
        borderColor: rar.border,
        background: `radial-gradient(circle at 50% 40%, ${tone[0]} 0%, ${tone[1]} 85%)`,
      }}
    >
      {hasPhoto ? (
        <img
          src={relic.imageUrl}
          alt={relic.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.08]"
        />
      ) : (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${tone[2]}35 0%, transparent 65%)`,
            }}
          />
          {spriteDataUrl && (
            <img
              src={spriteDataUrl}
              alt={relic.name}
              className="pixelated relative z-10 w-[62%] h-[62%] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
            />
          )}
          <span
            className="absolute top-[18%] right-[18%] w-1 h-1 animate-firefly"
            style={{ backgroundColor: tone[2] }}
          />
        </div>
      )}
    </div>
  );
};
