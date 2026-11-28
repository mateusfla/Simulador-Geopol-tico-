import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Briefcase,
  Check,
  History,
  Search,
  UserCheck,
  UserCircle2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  AuthSessionContract,
  CharacterHistoryEventType,
  CharacterProfile,
  InstitutionalSeat,
  PageId,
  PlayerProfile,
} from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';

interface PlayerProfileViewProps {
  player: PlayerProfile;
  authContract: AuthSessionContract;
  profiles: CharacterProfile[];
  seats: InstitutionalSeat[];
  preselectedProfileId?: string | null;
  onUpdateDisplayName: (name: string) => void;
  onHireProfileToSeat: (
    candidateProfileId: string,
    targetSeatId: string
  ) => { ok: boolean; error?: string; message?: string };
  onFireSeatHolder: (
    seatId: string,
    reason?: string
  ) => { ok: boolean; error?: string; message?: string };
  onNavigate: (page: PageId) => void;
}

type ProfileFilterTab = 'todos' | 'ativo' | 'disponivel' | 'demitido';

function getHistoryTypeLabel(type: CharacterHistoryEventType): string {
  switch (type) {
    case 'nomeacao':
      return 'Posse / Nomeação';
    case 'demissao':
      return 'Demissão / Saída';
    case 'crise':
      return 'Crise';
    case 'financeiro':
      return 'Sistema Financeiro';
    case 'legislativo':
      return 'Legislativo';
    case 'judiciario':
      return 'Judiciário';
    case 'autonomo':
      return 'Ação IA';
    default:
      return 'Decreto / Ato';
  }
}

function getEmploymentBadge(status: CharacterProfile['employmentStatus']): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'ativo':
      return {
        label: 'Em Exercício',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      };
    case 'demitido':
      return {
        label: 'Demitido / Reserva',
        classes: 'border-rose-200 bg-rose-50 text-rose-900',
      };
    default:
      return {
        label: 'Disponível (Talento)',
        classes: 'border-sky-200 bg-sky-50 text-sky-900',
      };
  }
}

export function PlayerProfileView({
  player,
  authContract,
  profiles,
  seats,
  preselectedProfileId,
  onUpdateDisplayName,
  onHireProfileToSeat,
  onFireSeatHolder,
  onNavigate,
}: PlayerProfileViewProps) {
  const [nameInput, setNameInput] = useState(player.displayName);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [filterTab, setFilterTab] = useState<ProfileFilterTab>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    preselectedProfileId ?? 'prof-player-host'
  );
  const [hireTargetSeatId, setHireTargetSeatId] = useState<string>('seat-min-fazenda');
  const [fireReason, setFireReason] = useState('');
  const [rosterActionFeedback, setRosterActionFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setNameInput(player.displayName);
  }, [player.displayName]);

  useEffect(() => {
    if (preselectedProfileId && profiles.some((p) => p.id === preselectedProfileId)) {
      setSelectedProfileId(preselectedProfileId);
    }
  }, [preselectedProfileId, profiles]);

  const commanderProfile = useMemo(
    () => profiles.find((p) => p.id === 'prof-player-host') ?? profiles[0],
    [profiles]
  );

  const assignableSeats = useMemo(
    () => seats.filter((s) => s.id !== 'seat-presidencia'),
    [seats]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((p) => {
      const matchesTab = filterTab === 'todos' || p.employmentStatus === filterTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.specialty.toLowerCase().includes(q) ||
        p.ideologyOrStyle.toLowerCase().includes(q) ||
        (p.currentOfficeTitle?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [profiles, filterTab, searchQuery]);

  useEffect(() => {
    if (
      filteredProfiles.length > 0 &&
      !filteredProfiles.some((p) => p.id === selectedProfileId)
    ) {
      setSelectedProfileId(filteredProfiles[0].id);
    }
  }, [filteredProfiles, selectedProfileId]);

  const selectedProfile =
    filteredProfiles.find((p) => p.id === selectedProfileId) ??
    filteredProfiles[0] ??
    profiles.find((p) => p.id === selectedProfileId) ??
    commanderProfile;

  const handleSubmitName = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    gameAudio.playSelect();
    onUpdateDisplayName(trimmed);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleHire = () => {
    if (!selectedProfile) return;
    const res = onHireProfileToSeat(selectedProfile.id, hireTargetSeatId);
    if (!res.ok) {
      setRosterActionFeedback({
        type: 'error',
        text: res.error ?? 'Não foi possível concluir a contratação.',
      });
      return;
    }
    gameAudio.playSelect();
    setRosterActionFeedback({
      type: 'ok',
      text: res.message ?? `${selectedProfile.name} contratado com sucesso.`,
    });
    window.setTimeout(() => setRosterActionFeedback(null), 4500);
  };

  const handleFire = () => {
    if (!selectedProfile?.currentSeatId) return;
    const res = onFireSeatHolder(selectedProfile.currentSeatId, fireReason);
    if (!res.ok) {
      setRosterActionFeedback({
        type: 'error',
        text: res.error ?? 'Não foi possível demitir o titular.',
      });
      return;
    }
    gameAudio.playSelect();
    setFireReason('');
    setRosterActionFeedback({
      type: 'ok',
      text: res.message ?? `Demissão registrada no perfil evolutivo de ${selectedProfile.name}.`,
    });
    window.setTimeout(() => setRosterActionFeedback(null), 4500);
  };

  const counts = useMemo(
    () => ({
      todos: profiles.length,
      ativo: profiles.filter((p) => p.employmentStatus === 'ativo').length,
      disponivel: profiles.filter((p) => p.employmentStatus === 'disponivel').length,
      demitido: profiles.filter((p) => p.employmentStatus === 'demitido').length,
    }),
    [profiles]
  );

  return (
    <div className="space-y-6">
      {/* Header do Comandante + Métricas Evolutivas */}
      <header className="relative overflow-hidden rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center min-w-0">
            {!imageError ? (
              <img
                src={player.avatarUrl}
                alt={`Avatar de ${player.displayName}`}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="h-20 w-20 shrink-0 rounded-full border-2 border-amber-300/70 object-cover bg-[#132D54]"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#132D54] text-amber-300">
                <UserCircle2 className="h-10 w-10" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] font-medium tracking-wider text-amber-300">
                COMANDANTE &amp; CARREIRA EVOLUTIVA · {player.assignedCountry.toUpperCase()}
              </p>
              <h1 className="mt-1 truncate text-xl font-bold text-white sm:text-2xl">
                {player.displayName}
              </h1>
              <p className="mt-0.5 text-sm text-slate-200">{player.roleTitle}</p>
              <p className="mt-1 text-xs text-slate-300">
                Sessão: {authContract.provider} · Todo ato, crise, nomeação e demissão fica gravado nos perfis.
              </p>
            </div>
          </div>

          {commanderProfile && (
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-white/15 bg-[#051022]/85 px-4 py-3 sm:grid-cols-4 shrink-0">
              <div>
                <dt className="font-mono text-[10px] text-slate-300">DECISÕES</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                  {commanderProfile.decisionsCount}
                </dd>
              </div>
              <div className="border-l border-white/15 pl-3">
                <dt className="font-mono text-[10px] text-slate-300">CRISES CONTIDAS</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-300">
                  {commanderProfile.crisesResolvedCount}
                </dd>
              </div>
              <div className="border-l border-white/15 pl-3">
                <dt className="font-mono text-[10px] text-slate-300">COMPETÊNCIA</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                  {commanderProfile.competenceScore}/100
                </dd>
              </div>
              <div className="border-l border-white/15 pl-3">
                <dt className="font-mono text-[10px] text-slate-300">POPULARIDADE</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-sky-300">
                  {commanderProfile.popularityScore}/100
                </dd>
              </div>
            </dl>
          )}
        </div>
      </header>

      {/* Identidade do Jogador + Histórico Direto do Comandante */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="Configuração do nome do jogador"
          className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
        >
          <h2 className="text-base font-bold text-[#0A1E3D]">Identidade do Jogador</h2>
          <p className="mt-1 text-xs text-slate-600">
            Atualize seu nome em exercício na Presidência e nas matérias da imprensa.
          </p>

          <form onSubmit={handleSubmitName} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="player-display-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Nome do jogador
              </label>
              <input
                id="player-display-name"
                type="text"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                required
                maxLength={60}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#0A1E3D] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#132D54] whitespace-nowrap"
              >
                Salvar nome local
              </motion.button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onNavigate('presidencia');
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-50 whitespace-nowrap"
              >
                Ir para Presidência →
              </button>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Atualizado
                </span>
              )}
            </div>
          </form>
        </section>

        <section
          aria-label="Histórico recente do jogador"
          className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0A1E3D]">
                Histórico de Carreira do Jogador
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {commanderProfile?.history.length ?? 0} registros
            </span>
          </div>

          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {(commanderProfile?.history ?? []).slice(0, 10).map((evt) => (
              <div
                key={evt.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-[#0A1E3D]">
                    {evt.cycleLabel} · {getHistoryTypeLabel(evt.type)}
                  </span>
                  {evt.impactNote && (
                    <span
                      className={`font-mono font-semibold ${
                        evt.tone === 'positive'
                          ? 'text-emerald-700'
                          : evt.tone === 'negative'
                          ? 'text-rose-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {evt.impactNote}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-bold text-slate-900">{evt.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-600">{evt.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Centro de Perfis Evolutivos (Jogadores Reais & Personagens de IA + Contratação/Demissão) */}
      <section
        aria-label="Perfis evolutivos da República e banco de talentos de IA"
        className="rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">
              Perfis Evolutivos (Jogadores Reais &amp; Personagens de IA)
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Inspecione o histórico permanente de qualquer titular ou candidato de IA e decida contratações ou demissões conforme seu perfil.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar perfil por nome, cargo ou especialidade"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nome, especialidade ou cargo..."
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar perfis da República"
          className="mt-3 flex flex-wrap gap-1.5"
        >
          {(
            [
              { id: 'todos', label: `Todos (${counts.todos})` },
              { id: 'ativo', label: `Em Exercício (${counts.ativo})` },
              { id: 'disponivel', label: `IA Recrutável (${counts.disponivel})` },
              { id: 'demitido', label: `Demitidos / Reserva (${counts.demitido})` },
            ] as Array<{ id: ProfileFilterTab; label: string }>
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  gameAudio.playClick();
                  setFilterTab(tab.id);
                }}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0A1E3D] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {rosterActionFeedback && (
          <p
            role={rosterActionFeedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 text-xs font-semibold ${
              rosterActionFeedback.type === 'error' ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {rosterActionFeedback.text}
          </p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Lista Selecionável de Perfis */}
          <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1 lg:col-span-5">
            {filteredProfiles.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
                Nenhum personagem corresponde ao filtro atual.
              </div>
            ) : (
              filteredProfiles.map((prof) => {
                const isSelected = selectedProfile?.id === prof.id;
                const badge = getEmploymentBadge(prof.employmentStatus);
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playSelect();
                      setSelectedProfileId(prof.id);
                    }}
                    aria-pressed={isSelected}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#0A1E3D] bg-[#0A1E3D] text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {prof.isAi ? (
                          <Bot
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-amber-300' : 'text-[#0A1E3D]'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <UserCheck
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isSelected ? 'text-emerald-300' : 'text-emerald-700'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate text-xs font-bold">{prof.name}</span>
                      </div>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                          isSelected
                            ? 'border-white/25 bg-white/10 text-amber-200'
                            : badge.classes
                        }`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p
                      className={`mt-1 truncate text-[11px] ${
                        isSelected ? 'text-slate-200' : 'text-slate-600'
                      }`}
                    >
                      {prof.currentOfficeTitle ?? prof.specialty}
                    </p>
                    <p
                      className={`mt-1.5 font-mono text-[10px] tabular-nums ${
                        isSelected ? 'text-amber-200' : 'text-slate-500'
                      }`}
                    >
                      Comp. {prof.competenceScore} · Atos {prof.decisionsCount} · Crises{' '}
                      {prof.crisesResolvedCount}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Ficha Evolutiva Detalhada + Ações de Contratação/Demissão */}
          {selectedProfile && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold text-[#0A1E3D]">
                      {selectedProfile.isAi ? 'PERSONAGEM IA EVOLUTIVO' : 'JOGADOR REAL'}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="font-semibold text-slate-600">
                      {selectedProfile.ideologyOrStyle}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[#0A1E3D]">
                    {selectedProfile.name}
                  </h3>
                  <p className="text-xs text-slate-600">{selectedProfile.specialty}</p>
                </div>

                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                    getEmploymentBadge(selectedProfile.employmentStatus).classes
                  }`}
                >
                  {selectedProfile.currentOfficeTitle ??
                    getEmploymentBadge(selectedProfile.employmentStatus).label}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-700">{selectedProfile.bio}</p>

              {/* Métricas do Perfil */}
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <dt className="text-[10px] font-semibold text-slate-500">Competência</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {selectedProfile.competenceScore}/100
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <dt className="text-[10px] font-semibold text-slate-500">Lealdade</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {selectedProfile.loyaltyScore}/100
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <dt className="text-[10px] font-semibold text-slate-500">Popularidade</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {selectedProfile.popularityScore}/100
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <dt className="text-[10px] font-semibold text-slate-500">Decisões</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {selectedProfile.decisionsCount}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                  <dt className="text-[10px] font-semibold text-slate-500">Crises</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {selectedProfile.crisesResolvedCount}
                  </dd>
                </div>
              </dl>

              {/* Contratação ou Demissão conforme Perfil */}
              {selectedProfile.id !== 'prof-player-host' && (
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0A1E3D]">
                    <Briefcase className="h-4 w-4" aria-hidden="true" />
                    <span>Gestão de Cargo &amp; Movimentação</span>
                  </div>

                  {selectedProfile.employmentStatus === 'ativo' && selectedProfile.currentSeatId ? (
                    <div className="space-y-2">
                      <label htmlFor="fire-reason-input" className="sr-only">
                        Motivo da demissão (opcional)
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          id="fire-reason-input"
                          type="text"
                          value={fireReason}
                          onChange={(e) => setFireReason(e.target.value)}
                          placeholder="Motivo da demissão (opcional)..."
                          maxLength={90}
                          className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleFire}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
                        >
                          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Demitir do Cargo</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <select
                        aria-label="Selecionar cargo para contratação"
                        value={hireTargetSeatId}
                        onChange={(e) => setHireTargetSeatId(e.target.value)}
                        className="min-h-[40px] min-w-0 w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                      >
                        {assignableSeats.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.officeTitle} (Atual: {s.holderName})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleHire}
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0A1E3D] px-4 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Contratar para o Cargo</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Histórico Cronológico Permanente do Personagem */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Histórico Completo no Perfil ({selectedProfile.history.length})
                </h4>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {selectedProfile.history.map((evt) => (
                    <article
                      key={evt.id}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-bold text-[#0A1E3D]">
                          {evt.cycleLabel} · {getHistoryTypeLabel(evt.type)}
                        </span>
                        {evt.impactNote && (
                          <span
                            className={`font-mono font-semibold ${
                              evt.tone === 'positive'
                                ? 'text-emerald-700'
                                : evt.tone === 'negative'
                                ? 'text-rose-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {evt.impactNote}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-slate-900">{evt.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{evt.summary}</p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
