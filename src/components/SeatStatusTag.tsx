import { Bot, Clock, UserCheck, UserPlus } from 'lucide-react';
import type { InstitutionalSeat, SeatControllerType } from '../types/simulation';
import { gameAudio } from '../utils/gameAudio';
import { getControllerLabel } from '../utils/rosterHelpers';

export function SeatControllerBadge({
  type,
  inverted = false,
}: {
  type: SeatControllerType;
  inverted?: boolean;
}) {
  if (type === 'human') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold whitespace-nowrap ${
          inverted ? 'text-emerald-300' : 'text-emerald-700'
        }`}
      >
        <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{getControllerLabel(type)}</span>
      </span>
    );
  }

  if (type === 'invited') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold whitespace-nowrap ${
          inverted ? 'text-amber-300' : 'text-amber-700'
        }`}
      >
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{getControllerLabel(type)}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-[11px] font-semibold whitespace-nowrap ${
        inverted ? 'text-sky-200' : 'text-slate-600'
      }`}
    >
      <Bot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{getControllerLabel(type)}</span>
    </span>
  );
}

interface InstitutionSeatBannerCardProps {
  seat: InstitutionalSeat | undefined;
  onManageSeat: (seatId: string) => void;
}

export function InstitutionSeatCard({
  seat,
  onManageSeat,
}: InstitutionSeatBannerCardProps) {
  if (!seat) return null;

  return (
    <section
      aria-label={`Titularidade de ${seat.officeTitle}`}
      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-5"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <SeatControllerBadge type={seat.controllerType} />
          <span aria-hidden="true">·</span>
          <span>Titularidade do Cargo</span>
        </div>
        <p className="mt-1 text-sm font-bold text-[#0A1E3D]">
          {seat.holderName}
        </p>
        <p className="mt-0.5 text-xs text-slate-600">
          {seat.controllerType === 'ai'
            ? `${seat.aiProfileTitle} · Atua automaticamente até a nomeação de um jogador real.`
            : seat.controllerType === 'invited'
            ? `Convite pendente (${seat.inviteCode}) · ${seat.aiDefaultName} segue interino até a posse.`
            : `${seat.holderHandle ? `${seat.holderHandle} · ` : ''}Cargo operado por jogador vivo na sessão atual.`}
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          gameAudio.playClick();
          onManageSeat(seat.id);
        }}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0A1E3D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132D54] whitespace-nowrap"
      >
        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {seat.controllerType === 'ai' ? 'Convidar / Nomear' : 'Gerir titularidade'}
        </span>
      </button>
    </section>
  );
}
