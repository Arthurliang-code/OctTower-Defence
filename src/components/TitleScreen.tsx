import React, { useState } from 'react';
import { TITLE_BACKDROP_URL } from '../data/gameData';
import { sound } from '../utils/sound';

interface TitleScreenProps {
  hasProgress: boolean;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ hasProgress, onStart }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0b0d13] flex flex-col justify-between">
      {/* Full-bleed HD-2D Pixel Diorama Backdrop */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={TITLE_BACKDROP_URL}
            alt="八方守望黄昏古桥像素画卷"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#1a1d2b] via-[#121520] to-[#0a0c12]" />
        )}
        {/* Measured multi-stop dark scrim for WCAG AA legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/55 to-[#090b10]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090b10]/85 via-[#090b10]/35 to-transparent" />
      </div>

      {/* Subtle Warm Fireflies */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { left: '16%', top: '34%', delay: '0s' },
          { left: '38%', top: '62%', delay: '1.1s' },
          { left: '66%', top: '28%', delay: '2.0s' },
          { left: '78%', top: '58%', delay: '0.7s' },
          { left: '52%', top: '44%', delay: '1.8s' },
        ].map((f, i) => (
          <span
            key={i}
            className="absolute w-1.5 h-1.5 bg-[#f5d27a] shadow-[0_0_8px_#f5d27a] animate-firefly"
            style={{ left: f.left, top: f.top, animationDelay: f.delay }}
          />
        ))}
      </div>

      {/* Top Subtle Crest Line */}
      <header className="relative z-10 max-w-[1320px] w-full mx-auto px-6 lg:px-10 pt-8 flex items-center justify-between">
        <span className="font-cinzel text-xs tracking-[0.28em] text-[#e5b95c]">
          OCTOPATH SENTINEL
        </span>
        <span className="text-xs text-[#cfc7b8]">
          复古像素画风 · 卡牌养成策略塔防
        </span>
      </header>

      {/* Center-Left Focal Hero Lockup */}
      <main className="relative z-10 max-w-[1320px] w-full mx-auto px-6 lg:px-10 py-12 my-auto">
        <div className="max-w-xl space-y-6">
          <div className="space-y-3">
            <p className="font-cinzel text-sm tracking-[0.26em] text-[#e5b95c]">
              CHRONICLES OF THE EIGHT WATCHTOWERS
            </p>
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-[#f7eedb] leading-[1.12] [text-wrap:balance]">
              八方守望
            </h1>
            <p className="text-xl text-[#d9c9a8] font-normal">
              星辉编年史
            </p>
          </div>

          <div className="octo-divider max-w-sm" />

          <p className="text-base leading-relaxed text-[#d4cdbf]">
            在灯火摇曳的复古 HD-2D 像素战场中，率领八大职业旅人迎击魔物狂潮。洞察弱点击碎护盾、积攒 BP 释放觉醒奥义，并在旅团营地中锻造圣物、升星养成你的专属守望卡组。
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              onClick={() => {
                sound.playUpgrade();
                onStart();
              }}
              className="px-8 py-3.5 bg-[#c8a45d] text-[#11131a] font-bold text-base tracking-wide hover:bg-[#e1bc70] transition-colors shadow-[0_8px_28px_rgba(200,164,93,0.3)] cursor-pointer whitespace-nowrap"
            >
              {hasProgress ? '继续守望旅程' : '踏上守望之旅'}
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Clean 3-Column Feature Strip */}
      <footer className="relative z-10 border-t border-[#c8a45d]/20 bg-[#0b0d13]/75 backdrop-blur-xs">
        <div className="max-w-[1320px] w-full mx-auto px-6 lg:px-10 py-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <p className="font-semibold text-[#f5e6c4]">01. 弱点破防机制</p>
            <p className="text-xs text-[#b8b0a0] mt-1 leading-relaxed">
              精准匹配剑、弓、火、冰、雷、光、暗七系弱点，击碎护盾触发眩晕与双倍伤害爆发。
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#f5e6c4]">02. BP 增幅与奥义</p>
            <p className="text-xs text-[#b8b0a0] mt-1 leading-relaxed">
              战斗中积攒最多 5 枚增幅点，关键时刻注入 3 BP 释放旅人奥义横扫强敌。
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#f5e6c4]">03. 深度卡牌养成</p>
            <p className="text-xs text-[#b8b0a0] mt-1 leading-relaxed">
              10 位旅人升级、5 星突破解锁觉醒天赋、双槽圣物锻造与 5 大编队羁绊自由构筑。
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
