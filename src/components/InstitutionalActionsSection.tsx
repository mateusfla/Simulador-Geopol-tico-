import { Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { InstitutionalAction } from '../types/simulation';
import { gameAudio } from '../utils/gameAudio';

interface InstitutionalActionsSectionProps {
  title: string;
  actions: InstitutionalAction[];
  onBlockedAction: (action: InstitutionalAction) => void;
}

export function InstitutionalActionsSection({
  title,
  actions,
  onBlockedAction,
}: InstitutionalActionsSectionProps) {
  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-[#0A1E3D]">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Decisões estratégicas planejadas para desbloqueio nas próximas etapas do jogo.
          </p>
        </div>
        <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-500">
          INDISPONÍVEL NA VERSÃO BASE
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {actions.map((action) => (
          <div
            key={action.id}
            className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 transition-colors hover:border-slate-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{action.label}</h3>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
                  <Sparkles className="h-3 w-3 text-amber-600" aria-hidden="true" />
                  Versão futura
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {action.description}
              </p>
              <p className="mt-2 text-[11px] font-medium text-slate-500">
                Módulo previsto: {action.futureModule}
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                gameAudio.playLocked();
                onBlockedAction(action);
              }}
              title={`${action.label} — disponível em versões futuras`}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-all hover:border-[#0A1E3D]/40 hover:bg-slate-100 hover:text-[#0A1E3D] focus-visible:outline-2 focus-visible:outline-[#0A1E3D]"
            >
              <Lock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{action.label}</span>
            </motion.button>
          </div>
        ))}
      </div>
    </section>
  );
}
