import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Briefcase,
  Building2,
  Clock,
  Compass,
  Cpu,
  FileText,
  Gavel,
  Globe2,
  Inbox,
  Landmark,
  Megaphone,
  Minus,
  Newspaper,
  Plus,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserMinus,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  CabinetDispatchStatus,
  CrisisCategory,
  DecreeFocusId,
  DirectiveIntensity,
  DirectiveKind,
  ExecutiveExecutionMode,
  GovernmentIndex,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  MinistryAutonomyMode,
  NewsArticle,
  NewsImpactTag,
  PageId,
  PolicyLever,
  PolicyPillarId,
  PresidentialInstrument,
  PresidentialPlanId,
  PresidentialState,
  SupremePresidentialActionId,
} from '../types/simulation';
import {
  getCrisisCategoryLabel,
  getCrisisSeverityLabel,
} from '../utils/crisisAndProfileEngine';
import {
  getFreeActCost,
  INITIAL_POLICY_LEVERS,
  interpretFreePresidentialAct,
  PRESIDENTIAL_INSPIRATIONS,
  PRESIDENTIAL_INSTRUMENTS,
} from '../utils/decreeInterpreter';
import {
  type CentralBankAction,
  getResolvedFinancialState,
  type TreasuryAction,
} from '../utils/financialSystemEngine';
import { gameAudio } from '../utils/gameAudio';
import { resolveNewsImage } from '../utils/newsImageHelper';
import {
  getDirectiveKindLabel,
  getDirectiveStatusLabel,
  getLegislativeQuorumSummary,
  PRESIDENTIAL_STRATEGIC_PLANS,
} from '../utils/presidentialEngine';
import type { GameClockSnapshot } from '../utils/simulationClock';
import { SeatControllerBadge } from './SeatStatusTag';

interface PresidentialCommandDeckProps {
  presidentialState: PresidentialState;
  clockSnapshot: GameClockSnapshot;
  seats: InstitutionalSeat[];
  governmentIndices: GovernmentIndex[];
  indicators: MacroIndicator[];
  blocs: LegislativeBloc[];
  news: NewsArticle[];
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
  onManageSeat: (seatId: string) => void;
  onNavigate: (page: PageId) => void;
}

type DeckTabId =
  | 'decretos'
  | 'crises'
  | 'politicas'
  | 'gabinete'
  | 'financeiro'
  | 'repercussao';

const POLICY_PILLARS: Array<{ id: PolicyPillarId; label: string; subtitle: string }> = [
  { id: 'economia', label: 'Economia & Crédito', subtitle: 'Tributos, consumo, desburocratização e BNDES' },
  { id: 'estado', label: 'Estado & Segurança', subtitle: 'Banco Central, contas públicas, defesa e pacto federativo' },
  { id: 'sociedade', label: 'Sociedade & Renda', subtitle: 'Infraestrutura, saúde, educação e previdência' },
  { id: 'diplomacia', label: 'Comércio & Clima', subtitle: 'Mercosul, tarifas, corredores e pacto ambiental' },
];

function ImpactStrip({ impacts }: { impacts?: NewsImpactTag[] }) {
  if (!impacts || impacts.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {impacts.map((imp, idx) => (
        <span
          key={`${imp.label}-${idx}`}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
            imp.tone === 'positive'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : imp.tone === 'negative'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <span>{imp.label}:</span>
          <span>{imp.delta}</span>
        </span>
      ))}
    </div>
  );
}

function getDispatchStatusBadge(status: CabinetDispatchStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'executado-ia':
      return {
        label: 'Executado pela IA',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      };
    case 'aguardando-titular':
      return {
        label: 'Aguardando Titular Real',
        classes: 'border-amber-300 bg-amber-50 text-amber-900',
      };
    case 'executado-titular':
      return {
        label: 'Executado pelo Titular',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      };
    case 'contestado-titular':
      return {
        label: 'Contestado pelo Titular',
        classes: 'border-rose-200 bg-rose-50 text-rose-900',
      };
    default:
      return {
        label: 'Avocado pelo Planalto',
        classes: 'border-sky-200 bg-sky-50 text-sky-900',
      };
  }
}

export function PresidentialCommandDeck({
  presidentialState,
  clockSnapshot,
  seats,
  governmentIndices,
  indicators,
  blocs,
  news,
  onSelectPlan,
  onUpdateCustomDoctrine,
  onUpdateMinistry,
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
  onManageSeat,
  onNavigate,
}: PresidentialCommandDeckProps) {
  const [activeTab, setActiveTab] = useState<DeckTabId>('decretos');
  const [crisisFeedback, setCrisisFeedback] = useState<string | null>(null);
  const [crisisError, setCrisisError] = useState<string | null>(null);

  // --- Open Government Doctrine (No Forced Directed Track) ---
  const [doctrineOpen, setDoctrineOpen] = useState(false);
  const [doctrineTitle, setDoctrineTitle] = useState(
    presidentialState.customDoctrineTitle ?? 'Condução Livre e Pragmática'
  );
  const [doctrineNotes, setDoctrineNotes] = useState(
    presidentialState.customDoctrineNotes ??
      'Planalto opera sem eixo rígido, combinando decisões livres com resposta em tempo real das instituições.'
  );
  const [doctrineNotice, setDoctrineNotice] = useState<string | null>(null);

  useEffect(() => {
    if (presidentialState.customDoctrineTitle) {
      setDoctrineTitle(presidentialState.customDoctrineTitle);
    }
    if (presidentialState.customDoctrineNotes) {
      setDoctrineNotes(presidentialState.customDoctrineNotes);
    }
  }, [presidentialState.customDoctrineTitle, presidentialState.customDoctrineNotes]);

  // --- Tab 1: Free-Form Decree / Act + Live AI Interpreter State ---
  const [instrument, setInstrument] = useState<PresidentialInstrument>('decreto-autonomo');
  const [intensity, setIntensity] = useState<DirectiveIntensity>('estrategico');
  const [executionMode, setExecutionMode] = useState<ExecutiveExecutionMode>('coordenado');
  const [targetSeatId, setTargetSeatId] = useState<string>('auto');
  const [actTitle, setActTitle] = useState('');
  const [actCommandText, setActCommandText] = useState('');
  const [budgetAmountInput, setBudgetAmountInput] = useState<string>('');
  const [deadlineMonthsInput, setDeadlineMonthsInput] = useState<string>('');
  const [showInspirations, setShowInspirations] = useState(false);
  const [actError, setActError] = useState<string | null>(null);
  const [actSuccess, setActSuccess] = useState<string | null>(null);

  // --- Tab 2: Democracy 4 Policy Levers ---
  const policyLevers = useMemo<PolicyLever[]>(
    () =>
      presidentialState.policyLevers && presidentialState.policyLevers.length > 0
        ? presidentialState.policyLevers
        : INITIAL_POLICY_LEVERS,
    [presidentialState.policyLevers]
  );
  const [selectedPillar, setSelectedPillar] = useState<PolicyPillarId>('economia');
  const [leverDrafts, setLeverDrafts] = useState<Record<string, number>>({});
  const [leverFeedback, setLeverFeedback] = useState<string | null>(null);

  // --- Tab 3: Cabinet, All Republic Seats & Supreme Powers ---
  const executiveAndInstitutionSeats = seats.filter(
    (s) => s.id !== 'seat-presidencia' && s.scope !== 'pais'
  );
  const ministrySeats = seats.filter((s) => s.id.startsWith('seat-min-'));
  const [selectedCabinetSeatId, setSelectedCabinetSeatId] = useState(
    ministrySeats[0]?.id ?? 'seat-min-fazenda'
  );
  const [goalDraft, setGoalDraft] = useState('');
  const [cabinetFeedback, setCabinetFeedback] = useState<string | null>(null);
  const [newSecretariatName, setNewSecretariatName] = useState('');
  const [speechTopic, setSpeechTopic] = useState('');
  const [summitCountry, setSummitCountry] = useState('Argentina');

  // --- Tab 4: Financial System Feedback ---
  const [financeFeedback, setFinanceFeedback] = useState<string | null>(null);

  const selectedCabinetSeat =
    executiveAndInstitutionSeats.find((s) => s.id === selectedCabinetSeatId) ??
    executiveAndInstitutionSeats[0];
  const selectedMinistryConfig = presidentialState.ministryConfigs.find(
    (c) => c.seatId === selectedCabinetSeat?.id
  );

  useEffect(() => {
    setGoalDraft(selectedMinistryConfig?.strategicGoal ?? '');
  }, [selectedCabinetSeat?.id, selectedMinistryConfig?.strategicGoal]);

  const parsedBudgetBillions = budgetAmountInput ? Number(budgetAmountInput) : undefined;
  const parsedDeadlineMonths = deadlineMonthsInput ? Number(deadlineMonthsInput) : undefined;

  // Live AI Semantic Interpretation Preview
  const freeActCost = getFreeActCost(instrument, intensity);
  const liveInterpretation = useMemo(
    () =>
      interpretFreePresidentialAct({
        title: actTitle || 'Ato Executivo em Redação',
        commandText:
          actCommandText ||
          'Reduz tributos sobre produção e amplia investimentos estratégicos em logística.',
        instrument,
        intensity,
        executionMode,
        requestedTargetSeatId: targetSeatId,
        seats,
        blocs,
        countries: [],
        budgetAmountBillions:
          parsedBudgetBillions && Number.isFinite(parsedBudgetBillions)
            ? parsedBudgetBillions
            : undefined,
        deadlineMonths:
          parsedDeadlineMonths && Number.isFinite(parsedDeadlineMonths)
            ? parsedDeadlineMonths
            : undefined,
      }),
    [
      actTitle,
      actCommandText,
      instrument,
      intensity,
      executionMode,
      targetSeatId,
      seats,
      blocs,
      parsedBudgetBillions,
      parsedDeadlineMonths,
    ]
  );

  const dispatches = presidentialState.cabinetDispatches ?? [];
  const pendingHumanDispatches = dispatches.filter((d) => d.status === 'aguardando-titular');
  const activeCrises = presidentialState.activeCrises ?? [];
  const resolvedCrises = presidentialState.resolvedCrises ?? [];
  const finState = getResolvedFinancialState(presidentialState);

  const baseBlocSeats = blocs.find((b) => b.id === 'bloc-1')?.seats ?? 214;
  const totalCongressSeats = blocs.reduce((sum, b) => sum + b.seats, 0) || 513;
  const quorum = getLegislativeQuorumSummary(baseBlocSeats, totalCongressSeats);
  const stabilityScore =
    governmentIndices.find((idx) => idx.id === 'estabilidade')?.valuePercent ?? 78;
  const taxaJurosLabel =
    indicators.find((i) => i.id === 'taxa-juros')?.value ?? '10,50% a.a.';
  const inflacaoLabel =
    indicators.find((i) => i.id === 'inflacao')?.value ?? '4,50%';
  const arrecadacaoLabel =
    indicators.find((i) => i.id === 'arrecadacao-publica')?.value ?? 'R$ 2,41 tri';
  const dividaLabel =
    indicators.find((i) => i.id === 'divida-publica')?.value ?? '74,20% do PIB';

  const capitalPercent = Math.round(
    (presidentialState.politicalCapital / presidentialState.maxPoliticalCapital) * 100
  );

  const recentAiAndConsequenceNews = news
    .filter((item) => item.origin === 'ia' || item.origin === 'presidencia' || item.origin === 'jogador')
    .slice(0, 6);

  const handleLoadInspiration = (inspId: string) => {
    const found = PRESIDENTIAL_INSPIRATIONS.find((i) => i.id === inspId);
    if (!found) return;
    gameAudio.playClick();
    setInstrument(found.instrument);
    setActTitle(found.title);
    setActCommandText(found.commandText);
    setTargetSeatId('auto');
    setActError(null);
  };

  const handleSaveDoctrine = (event: React.FormEvent) => {
    event.preventDefault();
    gameAudio.playSelect();
    onUpdateCustomDoctrine(doctrineTitle, doctrineNotes);
    setDoctrineOpen(false);
    setDoctrineNotice(`Orientação "${doctrineTitle.trim() || 'Mandato Livre'}" publicada no Palácio.`);
    window.setTimeout(() => setDoctrineNotice(null), 4000);
  };

  const handleFreeActSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setActError(null);
    setActSuccess(null);

    const res = onIssueFreeAct({
      title: actTitle,
      commandText: actCommandText,
      instrument,
      intensity,
      executionMode,
      targetSeatId,
      budgetAmountBillions:
        parsedBudgetBillions && parsedBudgetBillions > 0 ? parsedBudgetBillions : undefined,
      deadlineMonths:
        parsedDeadlineMonths && parsedDeadlineMonths > 0 ? parsedDeadlineMonths : undefined,
    });

    if (!res.ok) {
      setActError(res.error ?? 'Não foi possível publicar o ato.');
      return;
    }

    gameAudio.playSelect();
    setActSuccess(
      liveInterpretation.awaitsHumanMinister
        ? `Ato interpretado pela IA e encaminhado à Caixa de Despachos de ${liveInterpretation.resolvedHolderName} (Jogador Real).`
        : `Ato interpretado e executado pela IA em ${liveInterpretation.resolvedTargetOffice}, com notícia e impactos publicados.`
    );
    setActTitle('');
    setActCommandText('');
    setBudgetAmountInput('');
    setDeadlineMonthsInput('');
    window.setTimeout(() => setActSuccess(null), 5000);
  };

  const handleSanctionLever = (lever: PolicyLever) => {
    const draft = leverDrafts[lever.id] ?? lever.valuePercent;
    const res = onAdjustPolicyLever(lever.id, draft);
    if (!res.ok) {
      setLeverFeedback(res.error ?? 'Não foi possível ajustar política.');
      return;
    }
    gameAudio.playSelect();
    setLeverFeedback(`Política "${lever.label}" sancionada para ${draft}% com reação da IA.`);
    window.setTimeout(() => setLeverFeedback(null), 4000);
  };

  const handleSanctionAllPendingLevers = () => {
    const changed = policyLevers.filter((l) => {
      const draft = leverDrafts[l.id];
      return typeof draft === 'number' && draft !== l.valuePercent;
    });
    if (changed.length === 0) return;

    let applied = 0;
    let lastErr: string | undefined;
    for (const lever of changed) {
      const draft = leverDrafts[lever.id] ?? lever.valuePercent;
      const res = onAdjustPolicyLever(lever.id, draft);
      if (res.ok) {
        applied += 1;
      } else {
        lastErr = res.error;
        break;
      }
    }
    if (applied > 0) {
      gameAudio.playSelect();
      setLeverFeedback(
        `${applied} alavanca(s) sancionada(s) em pacote${lastErr ? ` (interrompido: ${lastErr})` : ' com repercussão imediata.'}`
      );
    } else if (lastErr) {
      setLeverFeedback(lastErr);
    }
    window.setTimeout(() => setLeverFeedback(null), 4500);
  };

  const handleDispatchResolution = (
    dispatchId: string,
    action: 'executar' | 'contestar' | 'avocar-planalto'
  ) => {
    const res = onResolveCabinetDispatch(dispatchId, action);
    if (!res.ok) {
      setCabinetFeedback(res.error ?? 'Erro ao processar despacho.');
      return;
    }
    gameAudio.playSelect();
    setCabinetFeedback(
      action === 'executar'
        ? 'Despacho executado pelo titular real com bônus de estabilidade e notícia publicada.'
        : action === 'contestar'
        ? 'Titular contestou o despacho; o Planalto pode revisar ou avocar diretamente.'
        : 'Planalto avocou e executou imediatamente o decreto sobre a pasta.'
    );
    window.setTimeout(() => setCabinetFeedback(null), 4500);
  };

  const handleSupremeAction = (actionId: SupremePresidentialActionId, customLabel?: string) => {
    const res = onExecuteSupremeAction(actionId, customLabel);
    if (!res.ok) {
      setCabinetFeedback(res.error ?? 'Capital político insuficiente.');
      return;
    }
    gameAudio.playSelect();
    if (actionId === 'criar-secretaria') setNewSecretariatName('');
    if (actionId === 'pronunciamento-cadeia') setSpeechTopic('');
    setCabinetFeedback(res.message ?? 'Prerrogativa presidencial executada.');
    window.setTimeout(() => setCabinetFeedback(null), 4500);
  };

  const handleMinistryUpdateWithNotice = (
    seatId: string,
    updates: {
      autonomyMode?: MinistryAutonomyMode;
      budgetSharePercent?: number;
      strategicGoal?: string;
    },
    notice: string
  ) => {
    onUpdateMinistry(seatId, updates);
    setCabinetFeedback(notice);
    window.setTimeout(() => setCabinetFeedback(null), 3500);
  };

  const handleFinancialCommand = (
    type: 'bc' | 'tesouro',
    payload: CentralBankAction | TreasuryAction
  ) => {
    const res =
      type === 'bc'
        ? onCentralBankOperation(payload as CentralBankAction)
        : onTreasuryOperation(payload as TreasuryAction);
    if (!res.ok) {
      setFinanceFeedback(res.error ?? 'Operação financeira não concluída.');
      return;
    }
    gameAudio.playSelect();
    setFinanceFeedback(res.message ?? 'Operação financeira executada.');
    window.setTimeout(() => setFinanceFeedback(null), 4500);
  };

  const handleTriggerCrisis = (category: CrisisCategory | 'auto') => {
    setCrisisError(null);
    const res = onGenerateCrisis(category);
    gameAudio.playSelect();
    setCrisisFeedback(
      res.message ?? 'Novo cenário de crise gerado com impactos imediatos e notícias publicadas.'
    );
    window.setTimeout(() => setCrisisFeedback(null), 5000);
  };

  const handleChooseCrisisOption = (crisisId: string, optionId: string) => {
    setCrisisError(null);
    const res = onResolveCrisis(crisisId, optionId);
    if (!res.ok) {
      setCrisisError(res.error ?? 'Não foi possível executar a resposta à crise.');
      return;
    }
    gameAudio.playSelect();
    setCrisisFeedback(res.message ?? 'Crise contida e registrada no histórico dos perfis.');
    window.setTimeout(() => setCrisisFeedback(null), 5000);
  };

  const allDispatchTargets = seats.filter((seat) => seat.id !== 'seat-presidencia');
  const pendingLeversCount = policyLevers.filter((l) => {
    const d = leverDrafts[l.id];
    return typeof d === 'number' && d !== l.valuePercent;
  }).length;

  return (
    <div className="space-y-6">
      {/* 1. Comando Livre da Presidência (Sem Eixo Direcionado Fixo) */}
      <section
        aria-label="Comando presidencial e orientação livre de governo"
        className="rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-5 text-white shadow-sm"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-amber-300">
              PALÁCIO DO PLANALTO · {clockSnapshot.cycleLabel.toUpperCase()}
            </p>
            <h2 className="mt-1 text-lg font-bold text-white">
              Mesa Suprema da Presidência &amp; Comando Livre
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Autonomia total de governo: decida qualquer rumo econômico, institucional, social ou diplomático sem ficar preso a trilhas fixas.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-3 shrink-0">
            <div className="rounded-xl border border-white/15 bg-[#051022]/85 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-4 text-[11px]">
                <span className="text-slate-300">Capital Político</span>
                <span className="font-mono font-bold tabular-nums text-amber-300">
                  {presidentialState.politicalCapital} / {presidentialState.maxPoliticalCapital}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={false}
                  animate={{ width: `${capitalPercent}%` }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-300"
                />
              </div>
            </div>

            <div
              aria-label="Relógio automático do ciclo"
              className="rounded-xl border border-white/15 bg-[#051022]/85 px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Clock className="h-3 w-3 text-amber-300" aria-hidden="true" />
                  <span>Ciclo (1 mês = 1 ano)</span>
                </span>
                <span className="font-mono font-bold tabular-nums text-emerald-300">
                  Próx. {clockSnapshot.nextMonthRemainingLabel}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${Math.max(4, clockSnapshot.monthProgressPercent)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-slate-300">
                  {clockSnapshot.simulatedMonthInYear}/12
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Orientação / Doutrina Livre Editável */}
        <div className="mt-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Doutrina atual:</span>
              <strong className="text-amber-300">
                {presidentialState.customDoctrineTitle ?? 'Condução Livre e Pragmática'}
              </strong>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="text-slate-300 truncate max-w-xl">
                {presidentialState.customDoctrineNotes ??
                  'Decisões abertas em tempo real com resposta autônoma das instituições.'}
              </span>
            </div>
            {doctrineNotice && (
              <p role="status" className="mt-1 text-xs font-semibold text-emerald-300">
                {doctrineNotice}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                setDoctrineOpen((prev) => !prev);
              }}
              className="min-h-[38px] rounded-lg border border-amber-300/60 bg-amber-400/15 px-3 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap"
            >
              {doctrineOpen ? 'Fechar editor de rumo' : 'Definir rumo livre'}
            </button>

            {PRESIDENTIAL_STRATEGIC_PLANS.map((plan) => {
              const active = presidentialState.activePlanId === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playSelect();
                    onSelectPlan(plan.id);
                  }}
                  aria-pressed={active}
                  title={plan.subtitle}
                  className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-white bg-white text-[#07162E]'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {plan.focusLabel.split('+')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>

        {doctrineOpen && (
          <form
            onSubmit={handleSaveDoctrine}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/15 bg-[#051022]/85 p-3.5 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-4">
              <label htmlFor="doctrine-title-input" className="block text-[11px] font-semibold text-slate-300">
                Nome livre da doutrina ou mandato
              </label>
              <input
                id="doctrine-title-input"
                type="text"
                value={doctrineTitle}
                onChange={(e) => setDoctrineTitle(e.target.value)}
                maxLength={70}
                placeholder="Ex.: Soberania Energética & Crédito Barato"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/20 bg-[#0A1E3D] px-3 text-xs text-white placeholder:text-slate-400 focus:border-amber-300 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-6">
              <label htmlFor="doctrine-notes-input" className="block text-[11px] font-semibold text-slate-300">
                Diretriz estratégica livre para o governo e ministérios
              </label>
              <input
                id="doctrine-notes-input"
                type="text"
                value={doctrineNotes}
                onChange={(e) => setDoctrineNotes(e.target.value)}
                maxLength={140}
                placeholder="Descreva livremente sua filosofia de governo..."
                className="mt-1 min-h-[40px] w-full rounded-lg border border-white/20 bg-[#0A1E3D] px-3 text-xs text-white placeholder:text-slate-400 focus:border-amber-300 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="min-h-[40px] w-full rounded-lg bg-amber-400 px-3 text-xs font-bold text-[#07162E] hover:bg-amber-300 whitespace-nowrap"
              >
                Aplicar rumo livre
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 2. Radar Rápido dos Poderes & Finanças da República */}
      <section aria-label="Articulação com os Poderes">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0A1E3D]">Congresso Nacional</span>
              <Landmark className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
              {quorum.baseSeats} / {quorum.totalSeats}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {quorum.votesNeededForMajority > 0
                ? `Faltam ${quorum.votesNeededForMajority} votos para maioria simples.`
                : 'Maioria simples consolidada.'}
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onNavigate('congresso');
              }}
              className="mt-2 min-h-[32px] text-xs font-bold text-[#0A1E3D] hover:underline"
            >
              Votar e articular →
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0A1E3D]">Corte Constitucional</span>
              <Scale className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
              {stabilityScore} / 100
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Segurança jurídica e estabilidade federativa.
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onNavigate('judiciario');
              }}
              className="mt-2 min-h-[32px] text-xs font-bold text-[#0A1E3D] hover:underline"
            >
              Julgar pautas →
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0A1E3D]">Banco Central</span>
              <Compass className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
              {taxaJurosLabel}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Inflação {inflacaoLabel} · Reservas US$ {finState.internationalReservesBillionsUsd} bi
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onNavigate('banco-central');
              }}
              className="mt-2 min-h-[32px] text-xs font-bold text-[#0A1E3D] hover:underline"
            >
              Mesa monetária →
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0A1E3D]">Tesouro &amp; Risco</span>
              <ShieldCheck className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
              {arrecadacaoLabel}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Dívida {dividaLabel} · Risco {finState.countryRiskBps} bps
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                onNavigate('tesouro');
              }}
              className="mt-2 min-h-[32px] text-xs font-bold text-[#0A1E3D] hover:underline"
            >
              Abrir Tesouro →
            </button>
          </div>
        </div>
      </section>

      {/* 3. Barra Tática de Navegação da Mesa Presidencial (6 módulos) */}
      <div
        role="tablist"
        aria-label="Módulos da Presidência"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 sm:grid-cols-3 lg:grid-cols-6"
      >
        {(
          [
            {
              id: 'decretos',
              label: 'Decreto & IA',
              title: 'Decreto Livre & IA',
              icon: Sparkles,
              count: null,
            },
            {
              id: 'crises',
              label: 'Crises (IA)',
              title: 'Gerenciamento de Crises',
              icon: AlertTriangle,
              count: activeCrises.length > 0 ? activeCrises.length : null,
            },
            {
              id: 'politicas',
              label: 'Políticas',
              title: 'Políticas de Estado',
              icon: SlidersHorizontal,
              count: policyLevers.length,
            },
            {
              id: 'gabinete',
              label: 'Gabinete',
              title: 'Gabinete & Despachos',
              icon: Inbox,
              count: pendingHumanDispatches.length > 0 ? pendingHumanDispatches.length : null,
            },
            {
              id: 'financeiro',
              label: 'Financeiro',
              title: 'Sistema Financeiro',
              icon: Wallet,
              count: finState.operations.length > 0 ? finState.operations.length : null,
            },
            {
              id: 'repercussao',
              label: 'Diário & IA',
              title: 'Diário & Repercussão',
              icon: Newspaper,
              count: presidentialState.directives.length,
            },
          ] as Array<{
            id: DeckTabId;
            label: string;
            title: string;
            icon: typeof Sparkles;
            count: number | null;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              title={tab.title}
              onClick={() => {
                gameAudio.playClick();
                setActiveTab(tab.id);
              }}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0A1E3D] text-white'
                  : tab.id === 'crises' && activeCrises.length > 0
                  ? 'bg-rose-50 text-rose-900 hover:bg-rose-100'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active
                      ? 'text-amber-300'
                      : tab.id === 'crises' && activeCrises.length > 0
                      ? 'text-rose-700'
                      : 'text-slate-500'
                  }`}
                >
                  ({tab.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* TAB CRISE: GERENCIAMENTO DE CRISES CONDUZIDO POR IA                   */}
      {/* ===================================================================== */}
      {activeTab === 'crises' && (
        <div className="space-y-6">
          <section
            aria-label="Gerenciamento de Crises e Cenários de Instabilidade"
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Sala de Situação &amp; Gerenciamento de Crises (IA)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  A IA gera cenários de instabilidade nacional (greves, desastres, escândalos e choques cambiais) com impacto imediato nos indicadores, notícias e histórico dos titulares.
                </p>
              </div>
              <dl className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <dt className="text-[10px] font-semibold uppercase text-slate-500">Crises Ativas</dt>
                  <dd className="font-mono text-base font-bold tabular-nums text-rose-700">
                    {activeCrises.length}
                  </dd>
                </div>
                <div className="border-l border-slate-200 pl-4">
                  <dt className="text-[10px] font-semibold uppercase text-slate-500">Contidas</dt>
                  <dd className="font-mono text-base font-bold tabular-nums text-emerald-700">
                    {resolvedCrises.length}
                  </dd>
                </div>
                <div className="border-l border-slate-200 pl-4">
                  <dt className="text-[10px] font-semibold uppercase text-slate-500">Risco-País</dt>
                  <dd className="font-mono text-base font-bold tabular-nums text-[#0A1E3D]">
                    {finState.countryRiskBps} bps
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTriggerCrisis('auto')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0A1E3D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#132D54] whitespace-nowrap"
              >
                <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Gerar Cenário de Crise com IA</span>
              </button>
              <button
                type="button"
                onClick={() => handleTriggerCrisis('greve')}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Simular Greve Nacional
              </button>
              <button
                type="button"
                onClick={() => handleTriggerCrisis('desastre')}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Simular Desastre / Energia
              </button>
              <button
                type="button"
                onClick={() => handleTriggerCrisis('escandalo')}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Simular Escândalo Político
              </button>
              <button
                type="button"
                onClick={() => handleTriggerCrisis('crise-economica')}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                Simular Choque Cambial
              </button>
            </div>

            {crisisError && (
              <p role="alert" className="mt-3 text-xs font-semibold text-rose-700">
                {crisisError}
              </p>
            )}
            {crisisFeedback && (
              <p role="status" className="mt-3 text-xs font-semibold text-emerald-700">
                {crisisFeedback}
              </p>
            )}
          </section>

          {activeCrises.length === 0 ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <ShieldCheck className="mx-auto h-7 w-7 text-emerald-600" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-bold text-[#0A1E3D]">
                Nenhuma crise ativa neste momento
              </h3>
              <p className="mx-auto mt-1 max-w-xl text-xs text-slate-600">
                Os indicadores nacionais seguem sob monitoramento. Clique em &ldquo;Gerar Cenário de Crise com IA&rdquo; acima para testar a resposta imediata do governo, da imprensa e dos ministérios.
              </p>
            </section>
          ) : (
            <div className="space-y-4">
              {activeCrises.map((crisis) => (
                <article
                  key={crisis.id}
                  aria-label={`Crise ativa ${crisis.code}`}
                  className="rounded-2xl border border-rose-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0A1E3D]">{crisis.code}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-700">
                        {getCrisisCategoryLabel(crisis.category)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{crisis.createdAtLabel}</span>
                    </div>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${
                        crisis.severity === 'critica'
                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                          : 'border-amber-300 bg-amber-50 text-amber-900'
                      }`}
                    >
                      Severidade {getCrisisSeverityLabel(crisis.severity)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-[#0A1E3D]">{crisis.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">{crisis.summary}</p>
                  <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong className="text-[#0A1E3D]">Leitura IA:</strong> {crisis.aiContextNote}{' '}
                    <span className="font-semibold text-slate-900">
                      Pasta afetada: {crisis.affectedOfficeTitle} ({crisis.affectedHolderName}).
                    </span>
                  </p>

                  <ImpactStrip impacts={crisis.initialImpacts} />

                  <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {crisis.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChooseCrisisOption(crisis.id, opt.id)}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-slate-100"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0A1E3D]">{opt.label}</span>
                            <span className="font-mono text-[11px] font-bold tabular-nums text-amber-800 shrink-0">
                              -{opt.politicalCost} cap.
                              {opt.budgetCostBillions ? ` · R$ ${opt.budgetCostBillions} bi` : ''}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                            {opt.description}
                          </p>
                        </div>
                        <p className="mt-2 font-mono text-[10px] font-semibold tabular-nums text-slate-700">
                          Estab. {opt.indexRecovery.estabilidade >= 0 ? '+' : ''}
                          {opt.indexRecovery.estabilidade}% · Aprov.{' '}
                          {opt.indexRecovery.aprovacao >= 0 ? '+' : ''}
                          {opt.indexRecovery.aprovacao}% · Risco {opt.riskBpsDelta} bps
                        </p>
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          {resolvedCrises.length > 0 && (
            <section
              aria-label="Histórico de crises contidas"
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0A1E3D]">
                  Histórico de Crises Contidas
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {resolvedCrises.length} registros
                </span>
              </div>
              <div className="mt-3 space-y-2.5">
                {resolvedCrises.slice(0, 6).map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0A1E3D]">
                        {item.code} · {getCrisisCategoryLabel(item.category)}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-emerald-700">
                        Contida em {item.resolvedAtLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Solução aplicada: <strong>{item.chosenOptionLabel}</strong> ({item.resolvedByName})
                    </p>
                    <ImpactStrip impacts={item.resolutionImpacts} />
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: DECRETO LIVRE & INTERPRETAÇÃO AUTOMÁTICA PELA IA                */}
      {/* ===================================================================== */}
      {activeTab === 'decretos' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Coluna Esquerda: Redator Livre sem trilhas presas */}
          <section
            aria-label="Redator livre de decreto e comandos presidenciais"
            className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Redação Livre de Decreto, MP ou Ordem Presidencial
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Qualquer decisão que você imaginar é válida: redija livremente com orçamento ou prazo opcionais. A IA interpreta e executa ou despacha ao titular real.
                </p>
              </div>
              <FileText className="h-5 w-5 shrink-0 text-[#0A1E3D]" aria-hidden="true" />
            </div>

            <form onSubmit={handleFreeActSubmit} className="mt-4 space-y-4">
              {/* Instrumento Jurídico */}
              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Instrumento Constitucional / Executivo
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {PRESIDENTIAL_INSTRUMENTS.map((item) => {
                    const selected = instrument === item.id;
                    const cost = getFreeActCost(item.id, intensity);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          setInstrument(item.id);
                        }}
                        aria-pressed={selected}
                        className={`min-h-[44px] rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[#0A1E3D] bg-[#0A1E3D] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block truncate">{item.shortLabel}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            selected ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          -{cost} cap.
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Destinatário (inclui Ato Global p/ Todos Ministérios) + Autoridade */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="free-act-target-select"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Órgão, pasta ou país destinatário
                  </label>
                  <select
                    id="free-act-target-select"
                    value={targetSeatId}
                    onChange={(e) => setTargetSeatId(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  >
                    <option value="auto">Detecção automática pela IA (recomendado)</option>
                    <option value="all-cabinet">Conselho de Ministros (Todos os Ministérios)</option>
                    {allDispatchTargets.map((seat) => (
                      <option key={seat.id} value={seat.id}>
                        {seat.officeTitle} — {seat.holderName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700">
                    Autoridade sobre titular humano
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playClick();
                        setExecutionMode('coordenado');
                      }}
                      aria-pressed={executionMode === 'coordenado'}
                      className={`min-h-[36px] rounded-md px-2 text-[11px] font-semibold transition-colors truncate ${
                        executionMode === 'coordenado'
                          ? 'bg-[#0A1E3D] text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      Encaminhar ao Titular
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playClick();
                        setExecutionMode('intervencao-direta');
                      }}
                      aria-pressed={executionMode === 'intervencao-direta'}
                      className={`min-h-[36px] rounded-md px-2 text-[11px] font-semibold transition-colors truncate ${
                        executionMode === 'intervencao-direta'
                          ? 'bg-[#0A1E3D] text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      Execução Direta Suprema
                    </button>
                  </div>
                </div>
              </div>

              {/* Dosagem + Cláusulas Reais Opcionais (Orçamento R$ bi & Prazo) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-6">
                  <span className="block text-xs font-semibold text-slate-700">
                    Escala de Impacto
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                    {(
                      [
                        { id: 'moderado', label: 'Moderado' },
                        { id: 'estrategico', label: 'Estratégico' },
                        { id: 'estruturante', label: 'Estruturante' },
                      ] as Array<{ id: DirectiveIntensity; label: string }>
                    ).map((opt) => {
                      const selected = intensity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playClick();
                            setIntensity(opt.id);
                          }}
                          aria-pressed={selected}
                          className={`min-h-[36px] rounded-md px-2 text-xs font-semibold transition-colors ${
                            selected
                              ? 'bg-[#0A1E3D] text-white'
                              : 'text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="free-act-budget-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Dotação (R$ bi, opcional)
                  </label>
                  <input
                    id="free-act-budget-input"
                    type="number"
                    min={0}
                    max={500}
                    value={budgetAmountInput}
                    onChange={(e) => setBudgetAmountInput(e.target.value)}
                    placeholder="Ex.: 25"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor="free-act-deadline-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Prazo (meses, opcional)
                  </label>
                  <input
                    id="free-act-deadline-input"
                    type="number"
                    min={1}
                    max={48}
                    value={deadlineMonthsInput}
                    onChange={(e) => setDeadlineMonthsInput(e.target.value)}
                    placeholder="Ex.: 12"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs tabular-nums text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="free-act-title-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Título oficial do decreto, MP ou ordem
                </label>
                <input
                  id="free-act-title-input"
                  type="text"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="Escreva qualquer título para o seu ato presidencial..."
                  maxLength={90}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="free-act-command-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Texto normativo livre (ordene exatamente o que desejar)
                </label>
                <textarea
                  id="free-act-command-input"
                  rows={4}
                  value={actCommandText}
                  onChange={(e) => setActCommandText(e.target.value)}
                  placeholder="Descreva livremente qualquer política: impostos, juros, crédito, ferrovias, energia, previdência, fronteiras, privatizações, programas sociais, acordos externos ou ordens aos poderes. A IA interpretará na hora..."
                  maxLength={520}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0A1E3D] focus:outline-none"
                />
              </div>

              {/* Exemplos opcionais discretos */}
              <div className="border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    setShowInspirations((prev) => !prev);
                  }}
                  className="text-xs font-semibold text-[#0A1E3D] hover:underline"
                >
                  {showInspirations
                    ? 'Ocultar rascunhos de exemplo'
                    : 'Precisa de referência? Carregar rascunho editável opcional'}
                </button>
                {showInspirations && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PRESIDENTIAL_INSPIRATIONS.map((insp) => (
                      <button
                        key={insp.id}
                        type="button"
                        onClick={() => handleLoadInspiration(insp.id)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#0A1E3D] transition-colors hover:border-[#0A1E3D] hover:bg-slate-100"
                      >
                        {insp.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {actError && (
                <p role="alert" className="text-xs font-semibold text-rose-700">
                  {actError}
                </p>
              )}

              {actSuccess && (
                <p role="status" className="text-xs font-semibold text-emerald-700">
                  {actSuccess}
                </p>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0A1E3D] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#132D54]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Assinar e enviar para interpretação da IA (-{freeActCost} capital)</span>
              </motion.button>
            </form>
          </section>

          {/* Coluna Direita: Radar de Interpretação Prévia da IA & Fluxo Sequencial */}
          <aside
            aria-label="Interpretação prévia da IA e cadeia causal"
            className="space-y-4 lg:col-span-5"
          >
            <div className="rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-5 text-white">
              <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-white">
                    Interpretação Prévia da IA (Ao Vivo)
                  </h3>
                </div>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                    liveInterpretation.constitutionalRisk === 'Elevado'
                      ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                      : liveInterpretation.constitutionalRisk === 'Moderado'
                      ? 'border-amber-300/50 bg-amber-400/20 text-amber-200'
                      : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  Risco: {liveInterpretation.constitutionalRisk}
                </span>
              </div>

              <div className="mt-3 space-y-2.5 text-xs">
                <div>
                  <span className="text-slate-400">Domínios detectados no texto:</span>
                  <p className="mt-0.5 font-semibold text-amber-300">
                    {liveInterpretation.detectedDomains.join(' · ')}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400">Destinatário e fluxo:</span>
                  <p className="mt-0.5 font-semibold text-white">
                    {liveInterpretation.resolvedTargetOffice} —{' '}
                    <span className="text-sky-300">{liveInterpretation.resolvedHolderName}</span>
                  </p>
                </div>

                <p className="leading-relaxed text-slate-200">
                  {liveInterpretation.aiInterpretationSummary}
                </p>

                <div className="rounded-xl border border-white/15 bg-[#051022]/80 p-3">
                  <p className="font-mono text-[10px] font-bold tracking-wider text-amber-300">
                    SEQUÊNCIA PREVISTA APÓS ASSINATURA
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-200">
                    {liveInterpretation.aiSequentialSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>

                {liveInterpretation.estimatedImpacts.length > 0 && (
                  <div className="pt-1">
                    <span className="text-slate-400">Impactos e consequências previstas:</span>
                    <ImpactStrip impacts={liveInterpretation.estimatedImpacts} />
                  </div>
                )}

                {Object.keys(liveInterpretation.policyDeltas).length > 0 && (
                  <p className="text-[11px] text-slate-300">
                    Políticas de Estado movidas:{' '}
                    <strong className="text-white">
                      {Object.keys(liveInterpretation.policyDeltas).length} alavanca(s)
                    </strong>
                  </p>
                )}
              </div>
            </div>

            {pendingHumanDispatches.length > 0 && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-amber-950">
                    {pendingHumanDispatches.length} despacho(s) aguardando titular real no gabinete
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setActiveTab('gabinete');
                    }}
                    className="text-xs font-bold text-[#0A1E3D] underline"
                  >
                    Abrir Caixa →
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: POLÍTICAS DE ESTADO (16 ALAVANCAS MODELO DEMOCRACY 4)          */}
      {/* ===================================================================== */}
      {activeTab === 'politicas' && (
        <section
          aria-label="Alavancas nacionais estilo Democracy 4"
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-bold text-[#0A1E3D]">
                Políticas de Estado &amp; Alavancas Nacionais (16 eixos)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Ajuste quantos controles desejar em qualquer direção e sancione individualmente ou em pacote completo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {POLICY_PILLARS.map((pillar) => {
                const selected = selectedPillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setSelectedPillar(pillar.id);
                    }}
                    aria-pressed={selected}
                    className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#0A1E3D] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}

              {pendingLeversCount > 0 && (
                <button
                  type="button"
                  onClick={handleSanctionAllPendingLevers}
                  className="min-h-[38px] rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800 whitespace-nowrap"
                >
                  Sancionar pacote ({pendingLeversCount})
                </button>
              )}
            </div>
          </div>

          {leverFeedback && (
            <p role="status" className="text-xs font-semibold text-emerald-700">
              {leverFeedback}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {policyLevers
              .filter((lever) => lever.pillar === selectedPillar)
              .map((lever) => {
                const draft = leverDrafts[lever.id] ?? lever.valuePercent;
                const changed = draft !== lever.valuePercent;
                const cost = Math.abs(draft - lever.valuePercent) >= 15 ? 8 : 5;
                return (
                  <article
                    key={lever.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0A1E3D]">{lever.label}</h3>
                        <span className="font-mono text-sm font-bold tabular-nums text-[#0A1E3D]">
                          {draft}%
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {lever.description}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        Conexões: <strong className="text-slate-700">{lever.affectedLabels.join(' · ')}</strong>
                      </p>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Diminuir ${lever.label}`}
                          onClick={() => {
                            gameAudio.playClick();
                            setLeverDrafts((prev) => ({
                              ...prev,
                              [lever.id]: Math.max(0, draft - 5),
                            }));
                          }}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <input
                          type="range"
                          aria-label={lever.label}
                          min={0}
                          max={100}
                          value={draft}
                          onChange={(e) =>
                            setLeverDrafts((prev) => ({
                              ...prev,
                              [lever.id]: Number(e.target.value),
                            }))
                          }
                          className="flex-1 accent-[#0A1E3D]"
                        />
                        <button
                          type="button"
                          aria-label={`Aumentar ${lever.label}`}
                          onClick={() => {
                            gameAudio.playClick();
                            setLeverDrafts((prev) => ({
                              ...prev,
                              [lever.id]: Math.min(100, draft + 5),
                            }));
                          }}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[10px] font-medium tabular-nums text-slate-500">
                        <span>{lever.minLabel}</span>
                        <span>Atual: {lever.valuePercent}%</span>
                        <span>{lever.maxLabel}</span>
                      </div>

                      <button
                        type="button"
                        disabled={!changed}
                        onClick={() => handleSanctionLever(lever)}
                        className={`min-h-[40px] w-full rounded-lg px-3 text-xs font-bold transition-colors ${
                          changed
                            ? 'bg-[#0A1E3D] text-white hover:bg-[#132D54]'
                            : 'cursor-not-allowed bg-slate-200 text-slate-500'
                        }`}
                      >
                        {changed
                          ? `Sancionar para ${draft}% (-${cost} capital)`
                          : 'Deslize para alterar'}
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: GABINETE, PRERROGATIVAS REAIS & CAIXA DE DESPACHOS             */}
      {/* ===================================================================== */}
      {activeTab === 'gabinete' && (
        <div className="space-y-6">
          {/* Atos Privativos do Chefe de Estado (8 opções abertas) */}
          <section
            aria-label="Prerrogativas supremas do Presidente"
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Prerrogativas Exclusivas da Presidência da República
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Comandos imediatos de Chefe de Estado sobre o Congresso, segurança nacional, diplomacia bilateral, crédito público e estrutura do Executivo.
                </p>
              </div>
              <Gavel className="h-5 w-5 text-[#0A1E3D]" aria-hidden="true" />
            </div>

            {cabinetFeedback && (
              <p role="status" className="mt-3 text-xs font-semibold text-emerald-700">
                {cabinetFeedback}
              </p>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              <button
                type="button"
                onClick={() => handleSupremeAction('convocar-conselho')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-white"
              >
                <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                  -12 CAPITAL · +3% ESTABILIDADE · +4 VOTOS
                </span>
                <span className="mt-1 block text-sm font-bold text-slate-900">
                  Convocar Conselho da República
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  Reúne chefes dos Poderes para pacto federativo e ampliação da base.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSupremeAction('urgencia-constitucional')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-white"
              >
                <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                  -14 CAPITAL · SANCIONA PAUTAS EM TRAMITAÇÃO
                </span>
                <span className="mt-1 block text-sm font-bold text-slate-900">
                  Decretar Urgência Constitucional
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  Acelera e aprova imediatamente até 2 projetos pendentes no Congresso.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSupremeAction('auditoria-gastos')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-white"
              >
                <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                  -10 CAPITAL · -0,25 P.P. DÍVIDA · +2 CONFIANÇA
                </span>
                <span className="mt-1 block text-sm font-bold text-slate-900">
                  Ordenar Auditoria Extraordinária
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  Revisa contratos de todos os ministérios e estatais com corte de desperdício.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSupremeAction('mobilizacao-glo')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-white"
              >
                <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                  -14 CAPITAL · +4% ESTABILIDADE · +1% APROVAÇÃO
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <ShieldAlert className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
                  <span>Mobilização de Segurança &amp; Fronteiras</span>
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  Aciona forças federais para controle de fronteiras, portos e infraestrutura crítica.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSupremeAction('credito-emergencial')}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-[#0A1E3D] hover:bg-white"
              >
                <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                  -12 CAPITAL · +0,14 TRI PIB · +6 PTS CRÉDITO
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
                  <span>Liberar Crédito Produtivo (R$ 20 bi)</span>
                </span>
                <span className="mt-0.5 block text-xs text-slate-600">
                  Autoriza linha de fomento extraordinário para indústria, energia e agronegócio.
                </span>
              </button>

              {/* Cúpula Bilateral com qualquer país */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div>
                  <span className="block font-mono text-[10px] font-bold text-[#0A1E3D]">
                    -10 CAPITAL · +0,08 TRI PIB · +2 CONFIANÇA
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <Globe2 className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
                    <span>Cúpula Bilateral Sul-Americana</span>
                  </span>
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  <select
                    aria-label="País para cúpula bilateral"
                    value={summitCountry}
                    onChange={(e) => setSummitCountry(e.target.value)}
                    className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-900"
                  >
                    <option value="Argentina">Argentina</option>
                    <option value="Chile">Chile</option>
                    <option value="Uruguai">Uruguai</option>
                    <option value="Paraguai">Paraguai</option>
                    <option value="Colômbia">Colômbia</option>
                    <option value="Peru">Peru</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleSupremeAction('cupula-bilateral', summitCountry)}
                    className="min-h-[38px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                  >
                    Convocar
                  </button>
                </div>
              </div>
            </div>

            {/* Pronunciamento em Cadeia Nacional + Criar Secretaria */}
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0A1E3D] shrink-0">
                  <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Cadeia Nacional:</span>
                </div>
                <input
                  type="text"
                  aria-label="Tema do pronunciamento em cadeia nacional"
                  value={speechTopic}
                  onChange={(e) => setSpeechTopic(e.target.value)}
                  placeholder="Tema livre do pronunciamento à população..."
                  maxLength={80}
                  className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSupremeAction('pronunciamento-cadeia', speechTopic)}
                  className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3.5 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                >
                  Transmitir (-8 cap.)
                </button>
              </div>

              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0A1E3D] shrink-0">
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Criar Secretaria:</span>
                </div>
                <input
                  type="text"
                  aria-label="Nome da nova secretaria extraordinária"
                  value={newSecretariatName}
                  onChange={(e) => setNewSecretariatName(e.target.value)}
                  placeholder="Ex.: Secretaria de IA, Reindustrialização e Clima"
                  maxLength={70}
                  className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSupremeAction('criar-secretaria', newSecretariatName)}
                  className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3.5 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
                >
                  Criar pasta (-12 cap.)
                </button>
              </div>
            </div>

            {presidentialState.extraSecretariats &&
              presidentialState.extraSecretariats.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-[#0A1E3D]">Secretarias ativas:</span>
                  {presidentialState.extraSecretariats.map((sec) => (
                    <span
                      key={sec}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#0A1E3D]"
                    >
                      {sec}
                    </span>
                  ))}
                </div>
              )}
          </section>

          {/* Comando de Todos os Cargos da República (Ministérios + Poderes) */}
          <section
            aria-label="Comando direto sobre todos os cargos e ministérios"
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Controle Geral de Cargos, Ministérios e Instituições
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Altere metas, orçamento, nomeie jogadores reais, devolva cargos à IA ou assuma intervenção direta sobre qualquer titular.
                </p>
              </div>
              {selectedCabinetSeat && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playClick();
                    onManageSeat(selectedCabinetSeat.id);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A1E3D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132D54] whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Nomear / Convidar</span>
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:col-span-7">
                {executiveAndInstitutionSeats.map((item) => {
                  const isSelected = selectedCabinetSeat?.id === item.id;
                  const cfg = presidentialState.ministryConfigs.find((c) => c.seatId === item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        gameAudio.playSelect();
                        setSelectedCabinetSeatId(item.id);
                      }}
                      aria-pressed={isSelected}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#0A1E3D] bg-[#0A1E3D] text-white'
                          : 'border-slate-200 bg-slate-50/70 text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold leading-snug">{item.officeTitle}</p>
                        <SeatControllerBadge type={item.controllerType} inverted={isSelected} />
                      </div>
                      <p
                        className={`mt-1 text-xs font-semibold ${
                          isSelected ? 'text-amber-200' : 'text-slate-800'
                        }`}
                      >
                        {item.holderName}
                      </p>
                      <p
                        className={`mt-1 font-mono text-[11px] tabular-nums ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {cfg ? `Orçamento: ${cfg.budgetSharePercent}%` : item.institutionLabel}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedCabinetSeat && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <Briefcase className="h-4 w-4 shrink-0 text-[#0A1E3D]" aria-hidden="true" />
                      <h3 className="truncate text-sm font-bold text-[#0A1E3D]">
                        {selectedCabinetSeat.officeTitle}
                      </h3>
                    </div>
                    <SeatControllerBadge type={selectedCabinetSeat.controllerType} />
                  </div>

                  <p className="mt-2.5 text-xs text-slate-600">
                    Titular atual: <strong className="text-slate-900">{selectedCabinetSeat.holderName}</strong>
                  </p>

                  {selectedMinistryConfig ? (
                    <div className="mt-3 space-y-3.5">
                      <div>
                        <label
                          htmlFor="ministry-goal-input"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Meta Estratégica da Pasta (alteração direta)
                        </label>
                        <div className="mt-1 flex gap-1.5">
                          <input
                            id="ministry-goal-input"
                            type="text"
                            value={goalDraft}
                            onChange={(e) => setGoalDraft(e.target.value)}
                            maxLength={90}
                            className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#0A1E3D] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playClick();
                              handleMinistryUpdateWithNotice(
                                selectedCabinetSeat.id,
                                { strategicGoal: goalDraft },
                                'Meta ministerial atualizada e publicada no boletim.'
                              );
                            }}
                            className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-semibold text-white hover:bg-[#132D54] whitespace-nowrap"
                          >
                            Aplicar meta
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            Fatia Orçamentária
                          </span>
                          <span className="font-mono font-bold tabular-nums text-[#0A1E3D]">
                            {selectedMinistryConfig.budgetSharePercent}%
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Reduzir orçamento de ${selectedCabinetSeat.officeTitle}`}
                            onClick={() => {
                              gameAudio.playClick();
                              handleMinistryUpdateWithNotice(
                                selectedCabinetSeat.id,
                                { budgetSharePercent: selectedMinistryConfig.budgetSharePercent - 5 },
                                'Orçamento reduzido e publicado no jornal.'
                              );
                            }}
                            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-[#0A1E3D] transition-all"
                              style={{ width: `${selectedMinistryConfig.budgetSharePercent}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            aria-label={`Aumentar orçamento de ${selectedCabinetSeat.officeTitle}`}
                            onClick={() => {
                              gameAudio.playClick();
                              handleMinistryUpdateWithNotice(
                                selectedCabinetSeat.id,
                                { budgetSharePercent: selectedMinistryConfig.budgetSharePercent + 5 },
                                'Orçamento ampliado e publicado no jornal.'
                              );
                            }}
                            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-slate-700">
                          Regime de Condução
                        </span>
                        <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-200/70 p-1">
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playClick();
                              handleMinistryUpdateWithNotice(
                                selectedCabinetSeat.id,
                                {
                                  autonomyMode:
                                    selectedCabinetSeat.controllerType === 'human'
                                      ? 'comando-jogador'
                                      : 'ia-autonoma',
                                },
                                'Autonomia ministerial restabelecida.'
                              );
                            }}
                            aria-pressed={
                              selectedMinistryConfig.autonomyMode !== 'supervisao-presidencial'
                            }
                            className={`min-h-[40px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              selectedMinistryConfig.autonomyMode !== 'supervisao-presidencial'
                                ? 'bg-[#0A1E3D] text-white'
                                : 'text-slate-700 hover:text-slate-900'
                            }`}
                          >
                            {selectedCabinetSeat.controllerType === 'human'
                              ? 'Autonomia Titular'
                              : 'IA Autônoma'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              gameAudio.playClick();
                              handleMinistryUpdateWithNotice(
                                selectedCabinetSeat.id,
                                { autonomyMode: 'supervisao-presidencial' },
                                'Intervenção Direta do Planalto ativada.'
                              );
                            }}
                            aria-pressed={
                              selectedMinistryConfig.autonomyMode === 'supervisao-presidencial'
                            }
                            className={`min-h-[40px] rounded-md px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                              selectedMinistryConfig.autonomyMode === 'supervisao-presidencial'
                                ? 'bg-[#0A1E3D] text-white'
                                : 'text-slate-700 hover:text-slate-900'
                            }`}
                          >
                            Intervenção Direta
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      Prioridade atual: <strong>{selectedCabinetSeat.aiPriority}</strong>. Você pode despachar um decreto ou ordem livre diretamente para este cargo ou gerenciar seu titular.
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playClick();
                        setTargetSeatId(selectedCabinetSeat.id);
                        setInstrument('ordem-ministerial');
                        setActiveTab('decretos');
                      }}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0A1E3D] px-3 text-xs font-semibold text-white hover:bg-[#132D54] whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Redigir ordem ao cargo</span>
                    </button>

                    {selectedCabinetSeat.id !== 'seat-presidencia' && onFireSeatHolder && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          const res = onFireSeatHolder(
                            selectedCabinetSeat.id,
                            'Exoneração determinada no Gabinete Presidencial.'
                          );
                          setCabinetFeedback(
                            res.ok
                              ? res.message ?? 'Titular exonerado com registro no perfil.'
                              : res.error ?? 'Não foi possível exonerar.'
                          );
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap"
                      >
                        <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Demitir titular</span>
                      </button>
                    )}

                    {selectedCabinetSeat.controllerType !== 'ai' ? (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          onRevertSeatToAi(selectedCabinetSeat.id);
                          setCabinetFeedback(
                            `${selectedCabinetSeat.officeTitle} revertido para condução interina por IA.`
                          );
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <span>Devolver à IA</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          onManageSeat(selectedCabinetSeat.id);
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A1E3D] hover:bg-slate-100 whitespace-nowrap"
                      >
                        <span>Contratar / Nomear</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Caixa de Despachos do Gabinete */}
          <section
            aria-label="Caixa de despachos do gabinete e sequência da IA"
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Caixa de Despachos do Gabinete (IA Sequencial &amp; Jogadores Reais)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Acompanhe como a IA deu sequência aos decretos ou decida despachos aguardando jogadores físicos titulares.
                </p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                {dispatches.length} despachos
              </span>
            </div>

            {dispatches.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                Nenhum despacho livre enviado ainda nesta sessão. Use a aba &ldquo;Decreto Livre &amp; IA&rdquo; para publicar o primeiro decreto.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {dispatches.map((item) => {
                  const badge = getDispatchStatusBadge(item.status);
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#0A1E3D]">
                          {item.code} · {item.targetOfficeTitle} ({item.holderName})
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.aiInterpretation}
                      </p>

                      <ul className="mt-2 space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700">
                        {item.aiSequentialSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>

                      <ImpactStrip impacts={item.impacts} />

                      {item.status === 'aguardando-titular' && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleDispatchResolution(item.id, 'executar')}
                            className="min-h-[38px] rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            Executar no Gabinete (+2% Estab.)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDispatchResolution(item.id, 'contestar')}
                            className="min-h-[38px] rounded-lg border border-rose-300 bg-white px-3 text-xs font-bold text-rose-800 hover:bg-rose-50"
                          >
                            Contestar / Devolver
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDispatchResolution(item.id, 'avocar-planalto')}
                            className="min-h-[38px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54]"
                          >
                            Avocar pelo Planalto (Execução Direta)
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: SISTEMA FINANCEIRO & ORÇAMENTO (INTEGRAÇÃO BC + TESOURO)       */}
      {/* ===================================================================== */}
      {activeTab === 'financeiro' && (
        <section
          aria-label="Conselho financeiro nacional"
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0A1E3D]">
                Sistema Financeiro Nacional &amp; Conselho Fiscal-Monetário
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Acompanhe juros, risco-país, base monetária, reservas cambiais e execute comandos financeiros coordenados com Banco Central e Tesouro Nacional.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onNavigate('banco-central');
                }}
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-50 whitespace-nowrap"
              >
                Abrir Banco Central →
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onNavigate('tesouro');
                }}
                className="min-h-[38px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54] whitespace-nowrap"
              >
                Abrir Tesouro Nacional →
              </button>
            </div>
          </div>

          {financeFeedback && (
            <p role="status" className="text-xs font-semibold text-emerald-700">
              {financeFeedback}
            </p>
          )}

          {/* Indicadores financeiros ao vivo */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Taxa Selic</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                {finState.selicRatePercent.toFixed(2).replace('.', ',')}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Risco-País</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                {finState.countryRiskBps} bps
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Reservas Int.</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                US$ {finState.internationalReservesBillionsUsd} bi
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Crédito &amp; Liq.</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                {finState.creditExpansionIndex} / 100
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Base Monetária</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                R$ {finState.monetaryBaseBillions} bi
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[11px] font-medium text-slate-500">Despesa União</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
                R$ {(finState.publicExpenditureBillions / 1000).toFixed(2).replace('.', ',')} tri
              </p>
            </div>
          </div>

          {/* Mesa rápida monetária e fiscal */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#0A1E3D]">
                  Diretrizes Monetárias &amp; Cambiais (Banco Central)
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">{finState.lastCopomDecisionLabel}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleFinancialCommand('bc', { type: 'selic-ajuste', deltaBps: -25 })}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Cortar Selic (-0,25 p.p.)
                </button>
                <button
                  type="button"
                  onClick={() => handleFinancialCommand('bc', { type: 'selic-ajuste', deltaBps: 25 })}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Elevar Selic (+0,25 p.p.)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('bc', {
                      type: 'leilao-cambial',
                      direction: 'vender-dolares',
                      amountBillionsUsd: 5,
                    })
                  }
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Leilão Câmbio (US$ 5 bi)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('bc', { type: 'emissao-monetaria', amountBillions: 25 })
                  }
                  className="min-h-[40px] rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-950 hover:bg-amber-100"
                >
                  Emissão Monetária (R$ 25 bi)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#0A1E3D]">
                  Operações Fiscais &amp; Dívida Soberana (Tesouro Nacional)
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Títulos emitidos no ciclo: R$ {finState.sovereignBondsIssuedBillions} bi · Compulsório: {finState.compulsoryReservePercent}%
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('tesouro', {
                      type: 'emitir-titulos',
                      amountBillions: 25,
                      purpose: 'infraestrutura',
                    })
                  }
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Emitir Títulos (R$ 25 bi)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('tesouro', {
                      type: 'contingenciamento',
                      deltaExpenditureBillions: -30,
                    })
                  }
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Contingenciar (-R$ 30 bi)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('tesouro', {
                      type: 'contingenciamento',
                      deltaExpenditureBillions: 30,
                    })
                  }
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-[#0A1E3D] hover:bg-slate-100"
                >
                  Liberar Verba (+R$ 30 bi)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleFinancialCommand('tesouro', {
                      type: 'amortizacao-divida',
                      amountBillions: 20,
                    })
                  }
                  className="min-h-[40px] rounded-lg bg-[#0A1E3D] px-3 text-xs font-bold text-white hover:bg-[#132D54]"
                >
                  Amortizar Dívida (R$ 20 bi)
                </button>
              </div>
            </div>
          </div>

          {/* Histórico de Operações Financeiras */}
          {finState.operations.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Registro do Sistema Financeiro
              </h3>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {finState.operations.slice(0, 4).map((op) => (
                  <article key={op.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <p className="font-mono text-[11px] font-semibold text-slate-500">
                      {op.institution} · {op.createdAtLabel}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#0A1E3D]">{op.title}</p>
                    <ImpactStrip impacts={op.impacts} />
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: DIÁRIO OFICIAL & REPERCUSSÃO NA IMPRENSA                       */}
      {/* ===================================================================== */}
      {activeTab === 'repercussao' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <section
            aria-label="Reações das IAs e consequências"
            className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0A1E3D]">
                  Repercussão na Imprensa &amp; Reações da IA
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  onNavigate('noticias');
                }}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-[#0A1E3D] hover:underline whitespace-nowrap"
              >
                <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Abrir jornal →</span>
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {recentAiAndConsequenceNews.map((item) => {
                const img = resolveNewsImage(item);
                return (
                  <article
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="hidden h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#0A1E3D] sm:block">
                      <img
                        src={img.src}
                        alt={img.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-bold text-[#0A1E3D]">
                          {item.origin === 'ia' ? 'Reação IA' : item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.actorLabel ?? item.sourceDesk}</span>
                      </div>
                      <h3 className="mt-0.5 text-xs font-bold text-slate-900">{item.title}</h3>
                      <ImpactStrip impacts={item.impacts} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section
            aria-label="Atos e diretrizes da Presidência"
            className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6"
          >
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-[#0A1E3D]">
                Diário Oficial — Atos e Decretos
              </h2>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
                {presidentialState.directives.length}{' '}
                {presidentialState.directives.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>

            <div className="mt-3.5 space-y-3">
              {presidentialState.directives.slice(0, 8).map((dir) => (
                <article
                  key={dir.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0A1E3D]">
                      {dir.code} · {getDirectiveKindLabel(dir.kind)}
                    </span>
                    <span
                      className={`font-semibold ${
                        dir.status === 'aguardando-titular'
                          ? 'text-amber-700'
                          : dir.status === 'em-tramitacao'
                          ? 'text-sky-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {getDirectiveStatusLabel(dir.status)}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-slate-900">{dir.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{dir.summary}</p>
                  <ImpactStrip impacts={dir.impacts} />
                  <p className="mt-2 text-[11px] font-medium text-slate-500">
                    Destino: {dir.targetLabel} · {dir.createdAtLabel}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
