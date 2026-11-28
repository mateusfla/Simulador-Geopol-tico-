import { Compass, Landmark, LayoutDashboard, Map, Menu } from 'lucide-react';
import { motion } from 'motion/react';
import type { PageId } from '../types/simulation';
import { gameAudio } from '../utils/gameAudio';

interface MobileCommandBarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenDrawer: () => void;
}

export function MobileCommandBar({
  activePage,
  onNavigate,
  onOpenDrawer,
}: MobileCommandBarProps) {
  const quickTabs: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'panorama', label: 'Panorama', icon: LayoutDashboard },
    { id: 'presidencia', label: 'Governo', icon: Compass },
    { id: 'banco-central', label: 'BC', icon: Landmark },
    { id: 'mapa', label: 'Mapa', icon: Map },
  ];

  return (
    <nav
      aria-label="Atalhos rápidos móveis"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#1E3A5F] bg-[#07162E]/95 backdrop-blur-md pb-safe lg:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center px-1">
        {quickTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activePage === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                gameAudio.playClick();
                onNavigate(tab.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-12 flex-col items-center justify-center rounded-lg px-1 transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                isActive ? 'text-amber-300' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="mt-1 text-[10px] font-semibold tracking-tight truncate">
                {tab.label}
              </span>
            </motion.button>
          );
        })}

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            gameAudio.playClick();
            onOpenDrawer();
          }}
          aria-label="Abrir menu completo"
          className="flex h-12 flex-col items-center justify-center rounded-lg px-1 text-slate-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-semibold tracking-tight truncate">
            Menu
          </span>
        </motion.button>
      </div>
    </nav>
  );
}
