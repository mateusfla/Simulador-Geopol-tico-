import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Briefcase,
  Check,
  Clock,
  Copy,
  KeyRound,
  RotateCcw,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import type {
  CharacterProfile,
  InstitutionalSeat,
  PageId,
  PlayerInvite,
  SeatControllerType,
} from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import {
  buildInviteShareUrl,
  computeRosterMetrics,
  filterSeats,
  getControllerLabel,
  getScopeLabel,
  type SeatFilterTab,
} from '../../utils/rosterHelpers';
import { GameScenarioBanner } from '../GameScenarioBanner';

interface PlayersAndSeatsViewProps {
  seats: InstitutionalSeat[];
  invites: PlayerInvite[];
  profiles: CharacterProfile[];
  hostName: string;
  preselectedSeatId?: string | null;
  onAppointPlayer: (params: {
    seatId: string;
    playerName: string;
    playerHandle?: string;
    mode: 'immediate' | 'invite';
  }) => PlayerInvite | null;
  onAcceptInvite: (inviteId: string) => void;
  onRedeemInviteCode: (code: string) => boolean;
  onHireProfileToSeat: (
    candidateProfileId: string,
    targetSeatId: string
  ) => { ok: boolean; error?: string; message?: string };
  onFireSeatHolder: (
    seatId: string,
    reason?: string
  ) => { ok: boolean; error?: string; message?: string };
  onInspectProfile: (profileId: string) => void;
  onRevertToAi: (seatId: string) => void;
  onResetRoster: () => void;
  onNavigate: (page: PageId) => void;
}

const FILTER_TABS: Array<{ id: SeatFilterTab; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'executivo', label: 'Gabinete' },
  { id: 'instituicao', label: 'Instituições' },
  { id: 'pais', label: 'Países' },
  { id: 'ai', label: 'Em IA' },
  { id: 'human', label: 'Jogadores Reais' },
  { id: 'invited', label: 'Pendentes' },
];

const listVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.035 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
  },
};

function ControllerBadge({ type }: { type: SeatControllerType }) {
  if (type === 'human') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-700">
        <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{getControllerLabel(type)}</span>
      </span>
    );
  }
  if (type === 'invited') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-700">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{getControllerLabel(type)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-600">
      <Bot className="h-3.5 w-3.5 shrink-0 text-[#0A1E3D]" aria-hidden="true" />
      <span>{getControllerLabel(type)}</span>
    </span>
  );
}

export function PlayersAndSeatsView({
  seats,
  invites,
  profiles,
  hostName,
  preselectedSeatId,
  onAppointPlayer,
  onAcceptInvite,
  onRedeemInviteCode,
  onHireProfileToSeat,
  onFireSeatHolder,
  onInspectProfile,
  onRevertToAi,
  onResetRoster,
  onNavigate,
}: PlayersAndSeatsViewProps) {
  const defaultSeat =
    seats.find((s) => s.id === preselectedSeatId) ??
    seats.find((s) => s.controllerType === 'ai') ??
    seats[0];

  const [selectedSeatId, setSelectedSeatId] = useState<string>(defaultSeat?.id ?? '');
  const [playerName, setPlayerName] = useState('');
  const [playerHandle, setPlayerHandle] = useState('');
  const [appointMode, setAppointMode] = useState<'immediate' | 'invite'>('immediate');
  const [lastCreatedInvite, setLastCreatedInvite] = useState<PlayerInvite | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<SeatFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [redeemFeedback, setRedeemFeedback] = useState<'ok' | 'invalid' | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const recruitableProfiles = profiles.filter((p) => p.employmentStatus !== 'ativo');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    recruitableProfiles[0]?.id ?? ''
  );
  const [hireFeedback, setHireFeedback] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (preselectedSeatId && seats.some((s) => s.id === preselectedSeatId)) {
      setSelectedSeatId(preselectedSeatId);
    }
  }, [preselectedSeatId, seats]);

  const metrics = computeRosterMetrics(seats);
  const filteredSeats = filterSeats(seats, activeTab, searchQuery);
  const selectedSeat = seats.find((s) => s.id === selectedSeatId) ?? seats[0];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSeatId || !playerName.trim()) {
      return;
    }
    gameAudio.playSelect();
    const created = onAppointPlayer({
      seatId: selectedSeatId,
      playerName: playerName.trim(),
      playerHandle: playerHandle.trim() || undefined,
      mode: appointMode,
    });
    if (created) {
      setLastCreatedInvite(created);
      setPlayerName('');
      setPlayerHandle('');
    }
  };

  const handleCopyInviteLink = async (code: string) => {
    gameAudio.playClick();
    const baseUrl =
      typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://simulador.local/';
    const shareUrl = buildInviteShareUrl(baseUrl, code);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Clipboard fallback handled cleanly by visual confirmation
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2200);
  };

  const handleRedeem = (event: React.FormEvent) => {
    event.preventDefault();
    if (!redeemCodeInput.trim()) return;
    const ok = onRedeemInviteCode(redeemCodeInput);
    if (ok) {
      gameAudio.playSelect();
      setRedeemFeedback('ok');
      setRedeemCodeInput('');
    } else {
      setRedeemFeedback('invalid');
    }
    window.setTimeout(() => setRedeemFeedback(null), 3000);
  };

  const handleFocusSeatInForm = (seatId: string) => {
    gameAudio.playClick();
    setSelectedSeatId(seatId);
    nameInputRef.current?.focus();
  };

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="diplomatic"
        kicker="GOVERNANÇA HÍBRIDA · JOGADORES REAIS + IA"
        title="Jogadores e Cargos"
        subtitle="Todos os postos iniciam conduzidos por Agentes de IA e passam a jogadores vivos conforme seus convites e nomeações."
        rightContent={
          <dl className="grid grid-cols-3 gap-3 rounded-xl border border-white/15 bg-[#051022]/80 px-4 py-2.5 backdrop-blur-xs">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">REAIS</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-300">
                {metrics.humanCount}
              </dd>
            </div>
            <div className="border-l border-white/15 pl-3">
              <dt className="font-mono text-[10px] text-slate-300">EM IA</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {metrics.aiCount}
              </dd>
            </div>
            <div className="border-l border-white/15 pl-3">
              <dt className="font-mono text-[10px] text-slate-300">CONVITES</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                {metrics.invitedCount}
              </dd>
            </div>
          </dl>
        }
        footerContent={
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-200">
                Ocupação humana da sessão ({metrics.humanCount} de {metrics.totalSeats} postos)
              </span>
              <span className="font-mono font-bold tabular-nums text-amber-300">
                {metrics.humanSharePercent}% Jogadores
                {metrics.invitedCount > 0
                  ? ` · ${Math.max(1, 100 - metrics.humanSharePercent - metrics.aiSharePercent)}% Convite`
                  : ''}{' '}
                · {metrics.aiSharePercent}% IA
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(4, metrics.humanSharePercent)}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300"
              />
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Painel Esquerdo: Formulário de Nomeação & Convite + Resgate */}
        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-20">
          <section
            aria-label="Convidar ou nomear jogador real"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Convidar ou Nomear Jogador
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Substitua um cargo em IA por um jogador convidado por você ({hostName}).
                </p>
              </div>
              <UserPlus className="h-5 w-5 shrink-0 text-[#0A1E3D]" aria-hidden="true" />
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="seat-select"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Cargo ou país de destino
                </label>
                <select
                  id="seat-select"
                  value={selectedSeatId}
                  onChange={(e) => setSelectedSeatId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                >
                  {seats.map((seat) => (
                    <option key={seat.id} value={seat.id}>
                      {seat.officeTitle} — {getControllerLabel(seat.controllerType)}
                    </option>
                  ))}
                </select>
                {selectedSeat && (
                  <p className="mt-1 text-[11px] text-slate-500">
                    Titular atual: <strong className="text-slate-700">{selectedSeat.holderName}</strong> ·{' '}
                    {selectedSeat.institutionLabel}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="invite-player-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nome do jogador real
                </label>
                <input
                  ref={nameInputRef}
                  id="invite-player-name"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Ex.: Marina Costa"
                  required
                  maxLength={50}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-player-handle"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Contato ou usuário (opcional)
                </label>
                <input
                  id="invite-player-handle"
                  type="text"
                  value={playerHandle}
                  onChange={(e) => setPlayerHandle(e.target.value)}
                  placeholder="Ex.: @marina ou marina@email.com"
                  maxLength={60}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Forma de ingresso no cargo
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setAppointMode('immediate');
                    }}
                    aria-pressed={appointMode === 'immediate'}
                    className={`min-h-[40px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      appointMode === 'immediate'
                        ? 'bg-[#0A1E3D] text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    Nomear direto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setAppointMode('invite');
                    }}
                    aria-pressed={appointMode === 'invite'}
                    className={`min-h-[40px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      appointMode === 'invite'
                        ? 'bg-[#0A1E3D] text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    Enviar convite
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {appointMode === 'immediate'
                    ? 'O jogador assume imediatamente no painel e substitui a IA.'
                    : 'Gera um código de convite; a IA segue no cargo até a confirmação.'}
                </p>
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0A1E3D] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#132D54] focus-visible:outline-2 focus-visible:outline-[#0A1E3D]"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {appointMode === 'immediate' ? 'Confirmar nomeação' : 'Gerar convite oficial'}
                </span>
              </motion.button>
            </form>

            {lastCreatedInvite && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-900">
                      {lastCreatedInvite.status === 'accepted'
                        ? 'Posse efetivada com sucesso'
                        : 'Convite gerado com sucesso'}
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-800">
                      {lastCreatedInvite.inviteeName} · {lastCreatedInvite.officeTitle}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-[#0A1E3D]">
                    {lastCreatedInvite.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyInviteLink(lastCreatedInvite.code)}
                  className="mt-2.5 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100"
                >
                  {copiedCode === lastCreatedInvite.code ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiar link de convite</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* Banco de Talentos IA (Contratação conforme Perfil) */}
          <section
            aria-label="Contratar personagem de IA conforme perfil"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0A1E3D]">
                  Contratar IA por Perfil &amp; Especialidade
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Substitua o titular de {selectedSeat?.officeTitle ?? 'um cargo'} por um personagem de IA disponível ou da reserva.
                </p>
              </div>
              <Briefcase className="h-4 w-4 shrink-0 text-[#0A1E3D]" aria-hidden="true" />
            </div>

            {recruitableProfiles.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Todos os perfis cadastrados estão em exercício no momento. Demita um titular ou abra a tela de Perfis para gerenciar.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                <select
                  aria-label="Escolher candidato de IA por perfil"
                  value={selectedCandidateId}
                  onChange={(e) => setSelectedCandidateId(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                >
                  {recruitableProfiles.map((cand) => (
                    <option key={cand.id} value={cand.id}>
                      {cand.name} — Comp. {cand.competenceScore}/100 ({cand.employmentStatus})
                    </option>
                  ))}
                </select>
                {(() => {
                  const chosen =
                    recruitableProfiles.find((c) => c.id === selectedCandidateId) ??
                    recruitableProfiles[0];
                  if (!chosen) return null;
                  return (
                    <p className="text-[11px] text-slate-600">
                      <strong className="text-[#0A1E3D]">{chosen.specialty}</strong> ·{' '}
                      {chosen.ideologyOrStyle} · {chosen.history.length} registro(s) no histórico.
                    </p>
                  );
                })()}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const candId = selectedCandidateId || recruitableProfiles[0]?.id;
                      if (!candId || !selectedSeatId) return;
                      const res = onHireProfileToSeat(candId, selectedSeatId);
                      if (res.ok) {
                        gameAudio.playSelect();
                        setHireFeedback(res.message ?? 'Contratação efetivada.');
                      } else {
                        setHireFeedback(res.error ?? 'Não foi possível contratar.');
                      }
                      window.setTimeout(() => setHireFeedback(null), 4000);
                    }}
                    className="min-h-[40px] flex-1 rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                  >
                    Contratar p/ cargo selecionado
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const candId = selectedCandidateId || recruitableProfiles[0]?.id;
                      if (candId) {
                        gameAudio.playClick();
                        onInspectProfile(candId);
                      }
                    }}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 whitespace-nowrap"
                  >
                    Ver ficha
                  </button>
                </div>
                {hireFeedback && (
                  <p role="status" className="text-xs font-semibold text-emerald-700">
                    {hireFeedback}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Resgatar Convite + Restaurar IA */}
          <section
            aria-label="Resgatar código de convite"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0A1E3D]">
                Resgatar Código de Convite
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Simule a entrada de um jogador convidado inserindo um código pendente.
            </p>

            <form onSubmit={handleRedeem} className="mt-3 flex gap-2">
              <label htmlFor="redeem-code-input" className="sr-only">
                Código do convite
              </label>
              <input
                id="redeem-code-input"
                type="text"
                value={redeemCodeInput}
                onChange={(e) => setRedeemCodeInput(e.target.value)}
                placeholder="Ex.: SG-MINF-101"
                className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs uppercase text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-[#0A1E3D] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[42px] shrink-0 rounded-lg bg-[#0A1E3D] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#132D54] whitespace-nowrap"
              >
                Entrar
              </button>
            </form>

            {redeemFeedback === 'ok' && (
              <p role="status" className="mt-2 text-xs font-semibold text-emerald-700">
                Convite confirmado! O jogador assumiu o cargo.
              </p>
            )}
            {redeemFeedback === 'invalid' && (
              <p role="status" className="mt-2 text-xs font-semibold text-rose-700">
                Código não encontrado entre os convites pendentes.
              </p>
            )}

            <div className="mt-4 border-t border-slate-100 pt-3.5">
              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    setConfirmingReset(true);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-[#0A1E3D]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restaurar todos os cargos para IA inicial</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100 p-2.5">
                  <span className="text-xs font-semibold text-slate-800">
                    Confirmar retorno ao estado inicial?
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playSelect();
                        onResetRoster();
                        setLastCreatedInvite(null);
                        setConfirmingReset(false);
                      }}
                      className="min-h-[34px] rounded-md bg-[#0A1E3D] px-3 text-xs font-bold text-white"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="min-h-[34px] rounded-md bg-white px-3 text-xs font-semibold text-slate-700 border border-slate-200"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Painel Direito: Quadro Vivo de Cargos & Convites */}
        <section
          aria-label="Quadro de cargos e titulares"
          className="space-y-4 lg:col-span-7"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="relative">
              <label htmlFor="seats-search" className="sr-only">
                Buscar cargo, instituição, jogador ou agente de IA
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="seats-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cargo, ministério, país, jogador ou agente de IA..."
                className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E3D] focus:bg-white focus:outline-none"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filtrar cargos por tipo ou ocupação"
              className="mt-3 flex flex-wrap gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      gameAudio.playClick();
                      setActiveTab(tab.id);
                    }}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0A1E3D] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredSeats.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <p className="text-sm font-semibold text-slate-800">
                Nenhum cargo corresponde ao filtro selecionado.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setSearchQuery('');
                }}
                className="mt-3 min-h-[40px] rounded-lg bg-[#0A1E3D] px-4 text-xs font-semibold text-white"
              >
                Mostrar todos os cargos
              </button>
            </div>
          ) : (
            <motion.div
              key={`${activeTab}-${filteredSeats.length}`}
              variants={listVariants}
              initial="hidden"
              animate="visible"
              className="space-y-3"
            >
              {filteredSeats.map((seat) => {
                const pendingInvite = invites.find(
                  (inv) => inv.seatId === seat.id && inv.status === 'pending'
                );
                const holderProfile = profiles.find(
                  (p) =>
                    p.id === seat.activeProfileId ||
                    (p.currentSeatId === seat.id && p.employmentStatus === 'ativo')
                );

                return (
                  <motion.article
                    key={seat.id}
                    variants={itemVariants}
                    className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                      seat.controllerType === 'human'
                        ? 'border-emerald-200 bg-white'
                        : seat.controllerType === 'invited'
                        ? 'border-amber-300 bg-amber-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <ControllerBadge type={seat.controllerType} />
                          <span aria-hidden="true">·</span>
                          <span>{getScopeLabel(seat.scope)}</span>
                          {holderProfile && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-[#0A1E3D]">
                                Comp. {holderProfile.competenceScore} · Atos {holderProfile.decisionsCount}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 text-base font-bold text-[#0A1E3D]">
                          {seat.officeTitle}
                        </h3>
                        <p className="text-xs text-slate-500">{seat.institutionLabel}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {holderProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playClick();
                              onInspectProfile(holderProfile.id);
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0A1E3D] transition-colors hover:bg-slate-50 whitespace-nowrap"
                          >
                            <span>Perfil &amp; Histórico</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playClick();
                            onNavigate(seat.linkedPage);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
                        >
                          <span>Abrir tela</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {seat.holderName}
                        </p>
                        {seat.controllerType === 'ai' ? (
                          <p className="mt-0.5 text-xs text-slate-600 truncate">
                            {seat.aiProfileTitle} · {seat.aiPriority}
                          </p>
                        ) : seat.controllerType === 'invited' ? (
                          <p className="mt-0.5 text-xs text-amber-800">
                            Código <span className="font-mono font-bold">{seat.inviteCode}</span> · IA{' '}
                            {seat.aiDefaultName} mantém interinidade
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-emerald-800">
                            {seat.holderHandle ? `${seat.holderHandle} · ` : ''}
                            {seat.updatedAtLabel}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {seat.controllerType === 'ai' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleFocusSeatInForm(seat.id)}
                              className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#132D54] whitespace-nowrap"
                            >
                              Nomear / Convidar
                            </button>
                            {seat.id !== 'seat-presidencia' && (
                              <button
                                type="button"
                                onClick={() => {
                                  gameAudio.playClick();
                                  onFireSeatHolder(seat.id, 'Substituição administrativa no quadro.');
                                }}
                                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
                              >
                                <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Demitir</span>
                              </button>
                            )}
                          </>
                        )}

                        {seat.controllerType === 'invited' && pendingInvite && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playSelect();
                                onAcceptInvite(pendingInvite.id);
                              }}
                              className="min-h-[40px] rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                            >
                              Confirmar entrada
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyInviteLink(pendingInvite.code)}
                              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                            >
                              {copiedCode === pendingInvite.code ? 'Copiado!' : 'Copiar link'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playClick();
                                onRevertToAi(seat.id);
                              }}
                              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 whitespace-nowrap"
                            >
                              Cancelar (IA)
                            </button>
                          </>
                        )}

                        {seat.controllerType === 'human' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleFocusSeatInForm(seat.id)}
                              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 whitespace-nowrap"
                            >
                              Substituir
                            </button>
                            {seat.id !== 'seat-presidencia' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.playClick();
                                    onFireSeatHolder(seat.id, 'Exoneração direta pelo comando.');
                                  }}
                                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
                                >
                                  <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Demitir</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    gameAudio.playClick();
                                    onRevertToAi(seat.id);
                                  }}
                                  className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                                >
                                  Devolver à IA
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </section>
      </div>
    </div>
  );
}
