import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ACTIVE_COUNTRY_META,
  BRASIL_MACRO_INDICATORS,
  LEGISLATIVE_BLOCS,
} from '../../data/southAmericaData';
import type {
  CongressionalBillItem,
  CrisisCategory,
  DecreeFocusId,
  DirectiveIntensity,
  DirectiveKind,
  ExecutiveDirective,
  ExecutiveExecutionMode,
  FinancialSystemState,
  GovernmentIndex,
  InstitutionalSeat,
  JudicialCaseItem,
  LegislativeBloc,
  MacroIndicator,
  MinistryAutonomyMode,
  NewsArticle,
  PageId,
  PresidentialInstrument,
  PresidentialPlanId,
  PresidentialState,
  SupremePresidentialActionId,
} from '../../types/simulation';
import {
  type CentralBankAction,
  INITIAL_CONGRESSIONAL_BILLS,
  INITIAL_FINANCIAL_SYSTEM_STATE,
  INITIAL_JUDICIAL_CASES,
  type TreasuryAction,
} from '../../utils/financialSystemEngine';
import { gameAudio } from '../../utils/gameAudio';
import { getLegislativeQuorumSummary } from '../../utils/presidentialEngine';
import type { GameClockSnapshot } from '../../utils/simulationClock';
import { calculateFiscalBalance } from '../../utils/simulationHelpers';
import {
  AnimatedDonutChart,
  AnimatedDualLineChart,
  ParliamentaryHemicycleChart,
} from '../charts/AnimatedGameCharts';
import { FeaturedNewsDeck, GovernmentIndicesGrid } from '../DashboardHighlights';
import { GameScenarioBanner } from '../GameScenarioBanner';
import { PresidentialCommandDeck } from '../PresidentialCommandDeck';
import { InstitutionSeatCard, SeatControllerBadge } from '../SeatStatusTag';

interface InstitutionViewProps {
  seats: InstitutionalSeat[];
  onManageSeat: (seatId: string) => void;
}

interface CabinetViewProps extends InstitutionViewProps {
  governmentIndices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  news: NewsArticle[];
  presidentialState: PresidentialState;
  clockSnapshot: GameClockSnapshot;
  onSelectPlan: (planId: PresidentialPlanId) => void;
  onUpdateCustomDoctrine: (title: string, notes: string) => void;
  onUpdateMinistry: (
    seatId: string,
    updates: {
      autonomyMode?: MinistryAutonomyMode;
      budgetSharePercent?: number;
      strategicGoal?: string;
    }
  ) => void;
  onIssueDirective: (params: {
    kind: DirectiveKind;
    targetSeatId: string;
    decreeFocusId?: DecreeFocusId;
    intensity?: DirectiveIntensity;
    executionMode?: ExecutiveExecutionMode;
    title: string;
    summary: string;
  }) => { ok: boolean; error?: string };
  onIssueFreeAct: (params: {
    title: string;
    commandText: string;
    instrument: PresidentialInstrument;
    intensity: DirectiveIntensity;
    executionMode: ExecutiveExecutionMode;
    targetSeatId: string;
    budgetAmountBillions?: number;
    deadlineMonths?: number;
  }) => { ok: boolean; error?: string };
  onResolveCabinetDispatch: (
    dispatchId: string,
    action: 'executar' | 'contestar' | 'avocar-planalto'
  ) => { ok: boolean; error?: string };
  onAdjustPolicyLever: (
    leverId: string,
    targetPercent: number
  ) => { ok: boolean; error?: string };
  onExecuteSupremeAction: (
    actionId: SupremePresidentialActionId,
    customLabel?: string
  ) => { ok: boolean; error?: string; message?: string };
  onCentralBankOperation: (
    action: CentralBankAction
  ) => { ok: boolean; error?: string; message?: string };
  onTreasuryOperation: (
    action: TreasuryAction
  ) => { ok: boolean; error?: string; message?: string };
  onGenerateCrisis: (category: CrisisCategory | 'auto') => { ok: boolean; message?: string };
  onResolveCrisis: (
    crisisId: string,
    optionId: string
  ) => { ok: boolean; error?: string; message?: string };
  onFireSeatHolder?: (
    seatId: string,
    reason?: string
  ) => { ok: boolean; error?: string; message?: string };
  onRevertSeatToAi: (seatId: string) => void;
  onNavigate: (page: PageId) => void;
}

interface CongressViewProps extends InstitutionViewProps {
  presidentialDirectives?: ExecutiveDirective[];
  blocs?: LegislativeBloc[];
  congressionalBills?: CongressionalBillItem[];
  politicalCapital?: number;
  onLegislativeAction?: (
    action:
      | { type: 'votar-projeto'; billId: string; supportBoost?: boolean }
      | { type: 'propor-projeto'; title: string; originLabel?: string }
      | { type: 'convocar-sessao' }
  ) => { ok: boolean; error?: string; message?: string };
}

interface JudiciarioViewProps extends InstitutionViewProps {
  governmentIndices?: GovernmentIndex[];
  judicialCases?: JudicialCaseItem[];
  onJudicialAction?: (
    action:
      | { type: 'julgar-caso'; caseId: string; decision: 'constitucional' | 'cautelar' }
      | { type: 'protocolar-consulta'; topic: string }
  ) => { ok: boolean; error?: string; message?: string };
}

interface BancoCentralViewProps extends InstitutionViewProps {
  indicators?: MacroIndicator[];
  financialSystem?: FinancialSystemState;
  onCentralBankOperation?: (
    action: CentralBankAction
  ) => { ok: boolean; error?: string; message?: string };
}

interface TesouroViewProps extends InstitutionViewProps {
  indicators?: MacroIndicator[];
  financialSystem?: FinancialSystemState;
  onTreasuryOperation?: (
    action: TreasuryAction
  ) => { ok: boolean; error?: string; message?: string };
}

export function PresidenciaView({
  seats,
  onManageSeat,
  governmentIndices,
  indicators,
  blocs,
  news,
  presidentialState,
  clockSnapshot,
  onSelectPlan,
  onUpdateCustomDoctrine,
  onUpdateMinistry,
  onIssueDirective,
  onIssueFreeAct,
  onResolveCabinetDispatch,
  onAdjustPolicyLever,
  onExecuteSupremeAction,
  onCentralBankOperation,
  onTreasuryOperation,
  onGenerateCrisis,
  onResolveCrisis,
  onFireSeatHolder,
  onRevertSeatToAi,
  onNavigate,
}: CabinetViewProps) {
  const presidencySeat = seats.find((s) => s.id === 'seat-presidencia');

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="palace"
        kicker={`GABINETE EXECUTIVO · ${clockSnapshot.cycleLabel.toUpperCase()}`}
        title="Presidência da República"
        subtitle={`Chefia de Estado e Sistemas Executivos do Brasil · Ano ${clockSnapshot.simulatedYear}`}
        footerContent={
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">CHEFE DE ESTADO</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                <span>{presidencySeat?.holderName ?? ACTIVE_COUNTRY_META.headOfState}</span>
                {presidencySeat && (
                  <SeatControllerBadge type={presidencySeat.controllerType} inverted />
                )}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">REGIME</dt>
              <dd className="mt-0.5 text-sm font-bold text-white">
                {ACTIVE_COUNTRY_META.regime}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">ESCALA DO CICLO</dt>
              <dd className="mt-0.5 text-sm font-bold text-amber-300">
                1 mês real = 1 ano no jogo
              </dd>
            </div>
          </dl>
        }
      />

      {/* Índices do Governo no Gabinete */}
      <GovernmentIndicesGrid indices={governmentIndices} title="Índices do Gabinete" />

      {/* Sistemas Presidenciais Completos (Comando Livre, Políticas D4, Gabinete, Financeiro) */}
      <PresidentialCommandDeck
        presidentialState={presidentialState}
        clockSnapshot={clockSnapshot}
        seats={seats}
        governmentIndices={governmentIndices}
        indicators={indicators}
        blocs={blocs}
        news={news}
        onSelectPlan={onSelectPlan}
        onUpdateCustomDoctrine={onUpdateCustomDoctrine}
        onUpdateMinistry={onUpdateMinistry}
        onIssueDirective={onIssueDirective}
        onIssueFreeAct={onIssueFreeAct}
        onResolveCabinetDispatch={onResolveCabinetDispatch}
        onAdjustPolicyLever={onAdjustPolicyLever}
        onExecuteSupremeAction={onExecuteSupremeAction}
        onCentralBankOperation={onCentralBankOperation}
        onTreasuryOperation={onTreasuryOperation}
        onGenerateCrisis={onGenerateCrisis}
        onResolveCrisis={onResolveCrisis}
        onFireSeatHolder={onFireSeatHolder}
        onRevertSeatToAi={onRevertSeatToAi}
        onManageSeat={onManageSeat}
        onNavigate={onNavigate}
      />

      {/* Notícias em Destaque no Gabinete */}
      <FeaturedNewsDeck articles={news} onOpenNews={() => onNavigate('noticias')} />
    </div>
  );
}

export function CongressoView({
  seats,
  onManageSeat,
  presidentialDirectives = [],
  blocs = LEGISLATIVE_BLOCS,
  congressionalBills = INITIAL_CONGRESSIONAL_BILLS,
  politicalCapital = 100,
  onLegislativeAction,
}: CongressViewProps) {
  const [newBillTitle, setNewBillTitle] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const congressSeat = seats.find((s) => s.id === 'seat-congresso');
  const totalSeats = blocs.reduce((sum, bloc) => sum + bloc.seats, 0) || 513;
  const baseSeats = blocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
  const quorum = getLegislativeQuorumSummary(baseSeats, totalSeats);

  const executiveBills = presidentialDirectives
    .filter((d) => d.kind === 'proposta-congresso')
    .map((d) => ({
      id: d.id,
      code: d.code,
      title: d.title,
      origin: 'Mensagem Presidencial',
      stage: d.status === 'em-vigor' ? ('Aprovada em Plenário' as const) : ('Em tramitação' as const),
      isExecutive: true,
    }));

  const blocColors: Record<string, string> = {
    'bloc-1': '#2563EB',
    'bloc-2': '#F59E0B',
    'bloc-3': '#10B981',
  };

  const hemicycleBlocs = blocs.map((b) => ({
    id: b.id,
    name: b.name,
    seats: b.seats,
    color: blocColors[b.id] ?? '#0A1E3D',
  }));

  const runAction = (
    action:
      | { type: 'votar-projeto'; billId: string; supportBoost?: boolean }
      | { type: 'propor-projeto'; title: string; originLabel?: string }
      | { type: 'convocar-sessao' }
  ) => {
    if (!onLegislativeAction) return;
    setErrorMsg(null);
    const res = onLegislativeAction(action);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Ação legislativa não concluída.');
      return;
    }
    gameAudio.playSelect();
    if (action.type === 'propor-projeto') {
      setNewBillTitle('');
    }
    setFeedback(res.message ?? 'Deliberação registrada no Congresso.');
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleSubmitBill = (event: React.FormEvent) => {
    event.preventDefault();
    runAction({
      type: 'propor-projeto',
      title: newBillTitle,
      originLabel: congressSeat?.holderName ?? 'Mesa Diretora',
    });
  };

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="congress"
        kicker="PODER LEGISLATIVO · PLENÁRIO ATIVO"
        title="Congresso Nacional"
        subtitle={`${totalSeats} assentos representados na legislatura atual · Maioria simples: ${quorum.simpleMajority} votos.`}
        footerContent={
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">BASE GOVERNISTA</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                {baseSeats} / {totalSeats}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">QUÓRUM PEC (3/5)</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {quorum.constitutionalQuorum} votos
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">CAPITAL DISPONÍVEL</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {politicalCapital} pts
              </dd>
            </div>
          </dl>
        }
      />

      <InstitutionSeatCard seat={congressSeat} onManageSeat={onManageSeat} />

      <ParliamentaryHemicycleChart blocs={hemicycleBlocs} />

      <section aria-label="Bancadas parlamentares" className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">Bancadas &amp; Articulação de Plenário</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {quorum.votesNeededForMajority > 0
                ? `Faltam ${quorum.votesNeededForMajority} votos para maioria simples.`
                : 'Maioria simples consolidada em plenário.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => runAction({ type: 'convocar-sessao' })}
            className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3.5 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap shrink-0"
          >
            Convocar Sessão Extraordinária (-8 cap.)
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {blocs.map((bloc) => {
            const share = Math.round((bloc.seats / totalSeats) * 100);
            return (
              <div key={bloc.id} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    {bloc.name}{' '}
                    <span className="font-normal text-xs text-slate-500">· {bloc.stance}</span>
                  </p>
                  <p className="font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                    {bloc.seats} ({share}%)
                  </p>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${share}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-[#0A1E3D]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Pauta e votação do plenário" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">Mesa Diretora &amp; Pauta de Votações</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Protocole novos projetos ou leve matérias em tramitação à votação nominal imediata.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
            {congressionalBills.length + executiveBills.length} matérias
          </span>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p role="status" className="text-xs font-semibold text-emerald-700">
            {feedback}
          </p>
        )}

        <form onSubmit={handleSubmitBill} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            aria-label="Ementa do novo projeto legislativo"
            value={newBillTitle}
            onChange={(e) => setNewBillTitle(e.target.value)}
            placeholder="Protocolar novo PL (ex.: Reforma do Crédito Agrícola e Ferroviário)"
            maxLength={100}
            className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-[#0A1E3D] px-4 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap shrink-0"
          >
            Protocolar PL
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {congressionalBills.map((bill) => (
            <div
              key={bill.id}
              className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0A1E3D]">{bill.code}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{bill.origin}</span>
                  {typeof bill.votesFor === 'number' && typeof bill.votesAgainst === 'number' && (
                    <span className="font-mono font-semibold tabular-nums text-slate-700">
                      ({bill.votesFor} x {bill.votesAgainst})
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{bill.title}</p>
              </div>

              {bill.stage === 'Em pauta' ? (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      runAction({ type: 'votar-projeto', billId: bill.id, supportBoost: false })
                    }
                    className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100 whitespace-nowrap"
                  >
                    Votar em Plenário
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runAction({ type: 'votar-projeto', billId: bill.id, supportBoost: true })
                    }
                    className="min-h-[38px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                  >
                    Articular Maioria (-10 cap.)
                  </button>
                </div>
              ) : (
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
                    bill.stage === 'Aprovada em Plenário'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  {bill.stage}
                </span>
              )}
            </div>
          ))}

          {executiveBills.map((bill) => (
            <div
              key={bill.id}
              className="flex flex-col gap-1 py-3 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {bill.code} · {bill.origin}
                </span>
                <p className="text-sm font-bold text-slate-900">{bill.title}</p>
              </div>
              <span className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-900 whitespace-nowrap shrink-0">
                {bill.stage}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function JudiciarioView({
  seats,
  onManageSeat,
  governmentIndices = [],
  judicialCases = INITIAL_JUDICIAL_CASES,
  onJudicialAction,
}: JudiciarioViewProps) {
  const [newTopic, setNewTopic] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const judiciarioSeat = seats.find((s) => s.id === 'seat-judiciario');
  const stabilityScore =
    governmentIndices.find((idx) => idx.id === 'estabilidade')?.valuePercent ?? 78;

  const runJudicial = (
    action:
      | { type: 'julgar-caso'; caseId: string; decision: 'constitucional' | 'cautelar' }
      | { type: 'protocolar-consulta'; topic: string }
  ) => {
    if (!onJudicialAction) return;
    setErrorMsg(null);
    const res = onJudicialAction(action);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Não foi possível registrar decisão judicial.');
      return;
    }
    gameAudio.playSelect();
    if (action.type === 'protocolar-consulta') {
      setNewTopic('');
    }
    setFeedback(res.message ?? 'Julgamento registrado no plenário da Corte.');
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleSubmitCase = (event: React.FormEvent) => {
    event.preventDefault();
    runJudicial({ type: 'protocolar-consulta', topic: newTopic });
  };

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="congress"
        kicker="PODER JUDICIÁRIO · PLENÁRIO CONSTITUCIONAL"
        title="Corte Constitucional"
        subtitle="Guarda constitucional, controle de atos do Executivo e previsibilidade jurídica."
        footerContent={
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">PRESIDÊNCIA</dt>
              <dd className="mt-0.5 text-sm font-bold text-white">
                {judiciarioSeat?.holderName ?? 'Min. Cláudia Silveira'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">PLENÁRIO</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-white">11 magistrados</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">PREVISIBILIDADE</dt>
              <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-300">{stabilityScore} / 100</dd>
            </div>
          </dl>
        }
      />

      <InstitutionSeatCard seat={judiciarioSeat} onManageSeat={onManageSeat} />

      <section aria-label="Pauta constitucional e decisões" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">Processos em Pauta &amp; Controle Constitucional</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Julgue ações pendentes ou protocole novas consultas constitucionais com reflexo direto na estabilidade institucional.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
            {judicialCases.length} processos
          </span>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p role="status" className="text-xs font-semibold text-emerald-700">
            {feedback}
          </p>
        )}

        <form onSubmit={handleSubmitCase} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            aria-label="Tema de nova consulta ou ADI"
            value={newTopic}
            onChange={(e) => setNewTopic(e.target.value)}
            placeholder="Protocolar ADI ou consulta constitucional (ex.: Limites do Teto Orçamentário)"
            maxLength={100}
            className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-[#0A1E3D] px-4 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap shrink-0"
          >
            Protocolar ADI
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {judicialCases.map((item) => {
            const isPending = item.status === 'Em relatoria' || item.status === 'Em pauta';
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-bold text-[#0A1E3D]">{item.code}</span>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">{item.topic}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{item.summary}</p>
                </div>

                {isPending ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        runJudicial({ type: 'julgar-caso', caseId: item.id, decision: 'constitucional' })
                      }
                      className="min-h-[38px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                    >
                      Declarar Constitucional
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runJudicial({ type: 'julgar-caso', caseId: item.id, decision: 'cautelar' })
                      }
                      className="min-h-[38px] rounded-lg border border-rose-300 bg-white px-3 text-xs font-bold text-rose-800 hover:bg-rose-50 whitespace-nowrap"
                    >
                      Conceder Cautelar
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-md border px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
                      item.status === 'Declarada Constitucional'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {item.status}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function BancoCentralView({
  seats,
  onManageSeat,
  indicators = BRASIL_MACRO_INDICATORS,
  financialSystem = INITIAL_FINANCIAL_SYSTEM_STATE,
  onCentralBankOperation,
}: BancoCentralViewProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bcSeat = seats.find((s) => s.id === 'seat-bc');
  const interestInd = indicators.find((i) => i.id === 'taxa-juros');
  const inflationInd = indicators.find((i) => i.id === 'inflacao');
  const fxInd = indicators.find((i) => i.id === 'cotacao-moeda');

  const runBcOp = (action: CentralBankAction) => {
    if (!onCentralBankOperation) return;
    setErrorMsg(null);
    const res = onCentralBankOperation(action);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Operação monetária não concluída.');
      return;
    }
    gameAudio.playSelect();
    setFeedback(res.message ?? 'Operação executada pelo Banco Central.');
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const bcOps = financialSystem.operations.filter((o) => o.institution === 'Banco Central');

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="bank"
        kicker="AUTORIDADE MONETÁRIA · COPOM & CÂMBIO"
        title="Banco Central do Brasil"
        subtitle="Estabilidade de preços, taxa Selic, reservas cambiais e liquidez bancária."
        footerContent={
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">TAXA BÁSICA (SELIC)</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                {financialSystem.selicRatePercent.toFixed(2).replace('.', ',')}% a.a.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">INFLAÇÃO ATUAL</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {inflationInd?.value ?? '4,50%'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">RESERVAS</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                US$ {financialSystem.internationalReservesBillionsUsd} bi
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">CÂMBIO</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {fxInd?.value ?? 'R$ 5,00 / US$ 1'}
              </dd>
            </div>
          </dl>
        }
      />

      <InstitutionSeatCard seat={bcSeat} onManageSeat={onManageSeat} />

      {/* Mesa Operacional do Sistema Financeiro / BC */}
      <section aria-label="Mesa do COPOM e operações monetárias" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">
              Mesa do COPOM, Câmbio &amp; Liquidez Bancária
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {financialSystem.lastCopomDecisionLabel} · Todas as operações atualizam gráficos, risco-país e boletins de imprensa.
            </p>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#0A1E3D]">
            Risco-País: {financialSystem.countryRiskBps} bps
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Compulsório</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.compulsoryReservePercent}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Base Monetária</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              R$ {financialSystem.monetaryBaseBillions} bi
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Crédito &amp; Liquidez</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.creditExpansionIndex} / 100
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Risco Soberano</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.countryRiskBps} bps
            </p>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p role="status" className="text-xs font-semibold text-emerald-700">
            {feedback}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Decisão de Taxa Básica (Selic)</h3>
            <p className="text-xs text-slate-600">
              Cortes aceleram PIB e crédito com pressão inflacionária; altas ancoram inflação e apreciam o câmbio.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => runBcOp({ type: 'selic-ajuste', deltaBps: -50 })}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                -0,50 p.p.
              </button>
              <button
                type="button"
                onClick={() => runBcOp({ type: 'selic-ajuste', deltaBps: -25 })}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                -0,25 p.p.
              </button>
              <button
                type="button"
                onClick={() => runBcOp({ type: 'selic-ajuste', deltaBps: 25 })}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                +0,25 p.p.
              </button>
              <button
                type="button"
                onClick={() => runBcOp({ type: 'selic-ajuste', deltaBps: 50 })}
                className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-2 text-xs font-bold text-white hover:bg-[#132D54]"
              >
                +0,50 p.p.
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Leilão Cambial &amp; Reservas</h3>
            <p className="text-xs text-slate-600">
              Atue no mercado à vista/swap usando reservas internacionais (US$ {financialSystem.internationalReservesBillionsUsd} bi).
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  runBcOp({ type: 'leilao-cambial', direction: 'vender-dolares', amountBillionsUsd: 5 })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                Vender US$ 5 bi
              </button>
              <button
                type="button"
                onClick={() =>
                  runBcOp({ type: 'leilao-cambial', direction: 'vender-dolares', amountBillionsUsd: 10 })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                Vender US$ 10 bi
              </button>
              <button
                type="button"
                onClick={() =>
                  runBcOp({ type: 'leilao-cambial', direction: 'comprar-reservas', amountBillionsUsd: 5 })
                }
                className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-2.5 text-xs font-bold text-white hover:bg-[#132D54]"
              >
                Comprar US$ 5 bi
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Compulsório Bancário</h3>
            <p className="text-xs text-slate-600">
              Regule a fração dos depósitos retida no Banco Central para expandir ou conter o crédito privado.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runBcOp({ type: 'compulsorio', deltaPercent: -2 })}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                Reduzir Compulsório (-2%)
              </button>
              <button
                type="button"
                onClick={() => runBcOp({ type: 'compulsorio', deltaPercent: 2 })}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                Elevar Compulsório (+2%)
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Emissão Monetária Controlada</h3>
            <p className="text-xs text-slate-700">
              Expande liquidez e PIB no curto prazo, porém gera forte alta na inflação, desvalorização do real e aumento do risco-país.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runBcOp({ type: 'emissao-monetaria', amountBillions: 25 })}
                className="min-h-[40px] rounded-lg border border-amber-300 bg-white px-3 text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                Emitir R$ 25 bi
              </button>
              <button
                type="button"
                onClick={() => runBcOp({ type: 'emissao-monetaria', amountBillions: 50 })}
                className="min-h-[40px] rounded-lg bg-amber-500 px-3 text-xs font-bold text-[#07162E] hover:bg-amber-400"
              >
                Emitir R$ 50 bi
              </button>
            </div>
          </div>
        </div>

        {bcOps.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Últimas Operações Monetárias
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {bcOps.slice(0, 4).map((op) => (
                <div key={op.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="font-mono text-[10px] text-slate-500">{op.createdAtLabel}</p>
                  <p className="text-xs font-bold text-[#0A1E3D]">{op.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <AnimatedDualLineChart
        title="Histórico Monetário (Juros vs. Inflação)"
        primaryLabel="Taxa básica (%)"
        primaryColor="#0A1E3D"
        primarySeries={interestInd?.series ?? []}
        secondaryLabel="Inflação (%)"
        secondaryColor="#0EA5E9"
        secondarySeries={inflationInd?.series ?? []}
      />
    </div>
  );
}

export function TesouroView({
  seats,
  onManageSeat,
  indicators = BRASIL_MACRO_INDICATORS,
  financialSystem = INITIAL_FINANCIAL_SYSTEM_STATE,
  onTreasuryOperation,
}: TesouroViewProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tesouroSeat = seats.find((s) => s.id === 'seat-tesouro');
  const revInd = indicators.find((i) => i.id === 'arrecadacao-publica');
  const debtInd = indicators.find((i) => i.id === 'divida-publica');
  const revenue = revInd ? Math.round(revInd.numericValue * 1000) : 2410;
  const expenditure = financialSystem.publicExpenditureBillions;
  const { balanceBillions, statusLabel } = calculateFiscalBalance(revenue, expenditure);

  const runTreasuryOp = (action: TreasuryAction) => {
    if (!onTreasuryOperation) return;
    setErrorMsg(null);
    const res = onTreasuryOperation(action);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Operação fiscal não concluída.');
      return;
    }
    gameAudio.playSelect();
    setFeedback(res.message ?? 'Operação executada pelo Tesouro Nacional.');
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const treasuryOps = financialSystem.operations.filter((o) => o.institution === 'Tesouro Nacional');

  const allocations = [
    { id: 'prev', label: 'Previdência e Assistência Social', percent: 39, valueLabel: '39% do orçamento', color: '#0A1E3D' },
    { id: 'saude', label: 'Saúde e Educação Federativa', percent: 24, valueLabel: '24% do orçamento', color: '#2563EB' },
    { id: 'divida', label: 'Encargos da Dívida Pública', percent: 19, valueLabel: '19% do orçamento', color: '#F59E0B' },
    { id: 'infra', label: 'Infraestrutura, Defesa e Custeio', percent: 18, valueLabel: '18% do orçamento', color: '#10B981' },
  ];

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="bank"
        kicker="FINANÇAS PÚBLICAS · DÍVIDA SOBERANA & ORÇAMENTO"
        title="Tesouro Nacional"
        subtitle="Arrecadação primária, emissão de títulos públicos, contingenciamento e dívida soberana."
        footerContent={
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">ARRECADAÇÃO</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {revInd?.value ?? 'R$ 2,41 tri'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">DESPESA PRIMÁRIA</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                R$ {(expenditure / 1000).toFixed(2).replace('.', ',')} tri
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">RESULTADO ({statusLabel.toUpperCase()})</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                R$ {balanceBillions.toFixed(0)} bi
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">DÍVIDA PÚBLICA</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {debtInd?.value ?? '74,20% do PIB'}
              </dd>
            </div>
          </dl>
        }
      />

      <InstitutionSeatCard seat={tesouroSeat} onManageSeat={onManageSeat} />

      <section aria-label="Gestão fiscal e dívida soberana" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-[#0A1E3D]">
              Mesa de Gestão Fiscal &amp; Dívida Soberana
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Emita títulos soberanos, contingencie ou libere dotações orçamentárias e execute amortizações da dívida.
            </p>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-[#0A1E3D]">
            Títulos emitidos: R$ {financialSystem.sovereignBondsIssuedBillions} bi · Risco: {financialSystem.countryRiskBps} bps
          </span>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}
        {feedback && (
          <p role="status" className="text-xs font-semibold text-emerald-700">
            {feedback}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Emissão de Títulos Públicos</h3>
            <p className="text-xs text-slate-600">
              Capte recursos para obras de infraestrutura (+PIB) ou execute rolagem ordenada de vencimentos da dívida (+Confiança).
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'emitir-titulos', amountBillions: 25, purpose: 'infraestrutura' })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                R$ 25 bi (Infra)
              </button>
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'emitir-titulos', amountBillions: 50, purpose: 'infraestrutura' })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
              >
                R$ 50 bi (Infra)
              </button>
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'emitir-titulos', amountBillions: 25, purpose: 'rolagem-divida' })
                }
                className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-2.5 text-xs font-bold text-white hover:bg-[#132D54]"
              >
                Rolar R$ 25 bi
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A1E3D]">Execução Orçamentária &amp; Amortização</h3>
            <p className="text-xs text-slate-600">
              Contingencie verbas para derrubar risco-país ou desbloqueie recursos e amortize passivos com reservas.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'contingenciamento', deltaExpenditureBillions: -30 })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100 whitespace-nowrap"
              >
                Contingenciar -30 bi
              </button>
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'contingenciamento', deltaExpenditureBillions: 30 })
                }
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100 whitespace-nowrap"
              >
                Liberar +30 bi
              </button>
              <button
                type="button"
                onClick={() =>
                  runTreasuryOp({ type: 'amortizacao-divida', amountBillions: 20 })
                }
                className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-2.5 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
              >
                Amortizar 20 bi
              </button>
            </div>
          </div>
        </div>

        {treasuryOps.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Últimas Operações do Tesouro
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {treasuryOps.slice(0, 4).map((op) => (
                <div key={op.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                  <p className="font-mono text-[10px] text-slate-500">{op.createdAtLabel}</p>
                  <p className="text-xs font-bold text-[#0A1E3D]">{op.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <AnimatedDonutChart
        title="Distribuição Orçamentária da União"
        centerLabel="Despesa"
        centerValue="100%"
        segments={allocations}
      />
    </div>
  );
}
