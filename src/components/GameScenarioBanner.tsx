import { useState, type ReactNode } from 'react';
import { motion } from 'motion/react';

export type ScenarioSceneKey = 'palace' | 'bank' | 'congress' | 'diplomatic';

const SCENE_IMAGES: Record<ScenarioSceneKey, string> = {
  palace: '/src/assets/images/scene_palace_brasilia_1795820557783.jpg',
  bank: '/src/assets/images/scene_central_bank_1795820558600.jpg',
  congress: '/src/assets/images/scene_congress_chamber_1795820558905.jpg',
  diplomatic: '/src/assets/images/scene_diplomatic_warroom_1795820560288.jpg',
};

interface GameScenarioBannerProps {
  scene: ScenarioSceneKey;
  kicker: string;
  title: string;
  subtitle: string;
  rightContent?: ReactNode;
  footerContent?: ReactNode;
}

export function GameScenarioBanner({
  scene,
  kicker,
  title,
  subtitle,
  rightContent,
  footerContent,
}: GameScenarioBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label={title}
      className="relative overflow-hidden rounded-2xl border border-[#1E3A5F] bg-[#07162E] text-white shadow-md"
    >
      {/* Illustrated Scenario Backdrop */}
      {!imgFailed && (
        <img
          src={SCENE_IMAGES[scene]}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55 transition-transform duration-700"
        />
      )}

      {/* Measured Navy Scrim + Subtle Tactical Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07162E]/95 via-[#0A1E3D]/80 to-[#0A1E3D]/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Foreground HUD Content */}
      <div className="relative z-10 p-4 sm:p-5">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-medium tracking-wider text-amber-300/90">
              {kicker}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>

          {rightContent && <div className="shrink-0">{rightContent}</div>}
        </div>

        {footerContent && (
          <div className="mt-4 border-t border-white/15 pt-3.5">{footerContent}</div>
        )}
      </div>
    </motion.section>
  );
}
