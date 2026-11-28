import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { NAV_ITEMS } from './NavigationConfig';
import type { PageId, PlayerProfile } from '../types/simulation';
import { gameAudio } from '../utils/gameAudio';

interface DrawerMenuProps {
  activePage: PageId;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  player: PlayerProfile;
}

const SECTION_GROUPS: Array<'Visão Geral' | 'Instituições' | 'Economia e Sociedade' | 'Região e Conta'> = [
  'Visão Geral',
  'Instituições',
  'Economia e Sociedade',
  'Região e Conta',
];

export function DrawerMenu({
  activePage,
  isOpen,
  onClose,
  onNavigate,
  player,
}: DrawerMenuProps) {
  const handleSelect = (id: PageId) => {
    gameAudio.playClick();
    onNavigate(id);
    onClose();
  };

  const renderNavContent = (instanceId: string) => (
    <div className="flex h-full flex-col bg-[#07162E] text-white">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5 pt-safe">
        <div className="min-w-0">
          <p className="font-display text-xs font-bold tracking-wider text-white truncate">
            SIMULADOR GEOPOLÍTICO
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            gameAudio.playClick();
            onClose();
          }}
          aria-label="Fechar menu lateral"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Menu principal"
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-2.5"
      >
        {SECTION_GROUPS.map((section, groupIdx) => {
          const items = NAV_ITEMS.filter((item) => item.section === section);
          return (
            <ul
              key={section}
              className={`space-y-0.5 ${groupIdx > 0 ? 'border-t border-white/10 pt-2.5' : ''}`}
            >
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-white lg:min-h-[38px] ${
                        isActive
                          ? 'text-[#07162E] font-semibold'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`nav-active-${instanceId}`}
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-white shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#07162E]' : 'text-amber-300/85'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="relative z-10 truncate">{item.label}</span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          );
        })}
      </nav>

      <div className="border-t border-white/10 bg-[#051022] px-3 py-2.5 pb-safe">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => handleSelect('perfil')}
          className="flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        >
          <img
            src={player.avatarUrl}
            alt={`Avatar de ${player.displayName}`}
            referrerPolicy="no-referrer"
            className="h-8 w-8 shrink-0 rounded-full object-cover border border-amber-300/40 bg-[#132D54]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{player.displayName}</p>
            <p className="text-[11px] text-slate-400 truncate">{player.assignedCountry}</p>
          </div>
        </motion.button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sleek game command rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col border-r border-[#132D54]">
        {renderNavContent('desktop')}
      </aside>

      {/* Mobile slide-over interactive drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!isOpen}
      >
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
          onClick={onClose}
        />
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-68 max-w-[82vw] shadow-2xl transition-transform duration-200 ease-out pl-safe ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderNavContent('mobile')}
        </aside>
      </div>
    </>
  );
}
