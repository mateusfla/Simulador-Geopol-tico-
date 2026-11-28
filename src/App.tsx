/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Menu, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DrawerMenu } from './components/DrawerMenu';
import { MobileCommandBar } from './components/MobileCommandBar';
import { NAV_ITEMS } from './components/NavigationConfig';
import { CountriesView } from './components/views/CountriesView';
import {
  EconomiaView,
  EmpresasView,
  SociedadeView,
} from './components/views/EconomyAndSocietyViews';
import {
  BancoCentralView,
  CongressoView,
  JudiciarioView,
  PresidenciaView,
  TesouroView,
} from './components/views/InstitutionsViews';
import { NewsView } from './components/views/NewsView';
import { PanoramaView } from './components/views/PanoramaView';
import { PlayerProfileView } from './components/views/PlayerProfileView';
import { PlayersAndSeatsView } from './components/views/PlayersAndSeatsView';
import { SouthAmericaMapView } from './components/views/SouthAmericaMapView';
import {
  BRASIL_MACRO_INDICATORS,
  GOVERNMENT_INDICES,
  INITIAL_CHARACTER_PROFILES,
  INITIAL_INSTITUTIONAL_SEATS,
  INITIAL_PLAYER_PROFILE,
  INITIAL_PRESIDENTIAL_STATE,
  LEGISLATIVE_BLOCS,
  NEWS_ARTICLES,
  SOUTH_AMERICA_COUNTRIES,
} from './data/southAmericaData';
import { simulationRepository } from './services/simulationRepository';
import type {
  AuthSessionContract,
  CharacterHistoryEventType,
  CharacterProfile,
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
  NationSnapshot,
  NewsArticle,
  PageId,
  PlayerInvite,
  PlayerProfile,
  PresidentialInstrument,
  PresidentialPlanId,
  PresidentialState,
  SupremePresidentialActionId,
} from './types/simulation';
import {
  fireSeatHolder,
  generateAiCrisisScenario,
  hireCharacterToSeat,
  recordCharacterHistoryEvent,
  resolveCrisisScenario,
  upsertHumanPlayerProfileOnAppointment,
} from './utils/crisisAndProfileEngine';
import {
  type CentralBankAction,
  executeCentralBankOperation,
  executeJudicialRuling,
  executeLegislativeFloorAction,
  executeTreasuryOperation,
  getResolvedFinancialState,
  INITIAL_CONGRESSIONAL_BILLS,
  INITIAL_JUDICIAL_CASES,
  type TreasuryAction,
} from './utils/financialSystemEngine';
import { gameAudio } from './utils/gameAudio';
import {
  applyPolicyLeverAdjustment,
  executeSupremePresidentialAction,
  issueFreePresidentialAct,
  issuePresidentialDirective,
  resolveCabinetDispatch,
  setPresidentialPlan,
  updateCustomDoctrine,
  updateMinistryConfig,
} from './utils/presidentialEngine';
import {
  acceptInviteByCode,
  acceptInviteForSeat,
  appointPlayerToSeat,
  revertSeatToAi,
} from './utils/rosterHelpers';
import {
  computeGameClockSnapshot,
  processAutomaticClockProgression,
} from './utils/simulationClock';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('panorama');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  const [indicators, setIndicators] = useState<MacroIndicator[]>(BRASIL_MACRO_INDICATORS);
  const [countries, setCountries] = useState<NationSnapshot[]>(SOUTH_AMERICA_COUNTRIES);
  const [blocs, setBlocs] = useState<LegislativeBloc[]>(LEGISLATIVE_BLOCS);
  const [news, setNews] = useState<NewsArticle[]>(NEWS_ARTICLES);
  const [player, setPlayer] = useState<PlayerProfile>(INITIAL_PLAYER_PROFILE);
  const [seats, setSeats] = useState<InstitutionalSeat[]>(INITIAL_INSTITUTIONAL_SEATS);
  const [invites, setInvites] = useState<PlayerInvite[]>([]);
  const [characterProfiles, setCharacterProfiles] = useState<CharacterProfile[]>(
    INITIAL_CHARACTER_PROFILES
  );
  const [governmentIndices, setGovernmentIndices] = useState<GovernmentIndex[]>(GOVERNMENT_INDICES);
  const [presidentialState, setPresidentialState] = useState<PresidentialState>(
    INITIAL_PRESIDENTIAL_STATE
  );
  const [clockNowMs, setClockNowMs] = useState<number>(() => Date.now());

  const [preselectedSeatId, setPreselectedSeatId] = useState<string | null>(null);
  const [preselectedProfileId, setPreselectedProfileId] = useState<string | null>(null);
  const [authContract, setAuthContract] = useState<AuthSessionContract>({
    isAuthenticated: false,
    userId: null,
    provider: 'local-demo',
  });

  const [selectedCountryId, setSelectedCountryId] = useState<string>('brasil');
  const [navTransitionId, setNavTransitionId] = useState(0);
  const [showNavProgress, setShowNavProgress] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function hydrateFromRepository() {
      const [
        loadedIndicators,
        loadedCountries,
        loadedBlocs,
        loadedNews,
        loadedPlayer,
        loadedSeats,
        loadedInvites,
        loadedProfiles,
        loadedPresidency,
        loadedIndices,
        loadedAuth,
      ] = await Promise.all([
        simulationRepository.getMacroIndicators(),
        simulationRepository.getSouthAmericanCountries(),
        simulationRepository.getLegislativeBlocs(),
        simulationRepository.getNewsArticles(),
        simulationRepository.getPlayerProfile(),
        simulationRepository.getInstitutionalSeats(),
        simulationRepository.getPlayerInvites(),
        simulationRepository.getCharacterProfiles(),
        simulationRepository.getPresidentialState(),
        simulationRepository.getGovernmentIndices(),
        simulationRepository.getAuthSessionContract(),
      ]);

      if (!mounted) return;

      const syncedProfiles = loadedProfiles.map((prof) =>
        prof.id === 'prof-player-host' ? { ...prof, name: loadedPlayer.displayName } : prof
      );

      const nowMs = Date.now();
      const clockProgress = processAutomaticClockProgression({
        state: loadedPresidency,
        seats: loadedSeats,
        indices: loadedIndices,
        indicators: loadedIndicators,
        blocs: loadedBlocs,
        countries: loadedCountries,
        profiles: syncedProfiles,
        nowMs,
      });

      const mergedNews =
        clockProgress.bulletins.length > 0
          ? [...clockProgress.bulletins, ...loadedNews]
          : loadedNews;

      setIndicators(clockProgress.indicators);
      setCountries(clockProgress.countries);
      setBlocs(clockProgress.blocs);
      setNews(mergedNews);
      setPlayer(loadedPlayer);
      setSeats(loadedSeats);
      setInvites(loadedInvites);
      setCharacterProfiles(clockProgress.profiles ?? syncedProfiles);
      setPresidentialState(clockProgress.state);
      setGovernmentIndices(clockProgress.indices);
      setAuthContract(loadedAuth);
      setClockNowMs(nowMs);
      setHydrated(true);

      if (clockProgress.changed) {
        void simulationRepository.savePresidentialState(clockProgress.state);
        void simulationRepository.saveGovernmentIndices(clockProgress.indices);
        if (clockProgress.profiles) {
          void simulationRepository.saveCharacterProfiles(clockProgress.profiles);
        }
        if (clockProgress.bulletins.length > 0) {
          void simulationRepository.saveNewsArticles(mergedNews);
        }
      }

      if (typeof window !== 'undefined') {
        const inviteParam = new URLSearchParams(window.location.search).get('convite');
        if (inviteParam) {
          const redeemed = acceptInviteByCode(loadedSeats, loadedInvites, inviteParam);
          if (redeemed.createdInvite) {
            const syncedHuman = upsertHumanPlayerProfileOnAppointment({
              profiles: clockProgress.profiles ?? syncedProfiles,
              seats: redeemed.seats,
              seatId: redeemed.createdInvite.seatId,
              playerName: redeemed.createdInvite.inviteeName,
              playerHandle: redeemed.createdInvite.inviteeContact,
              cycleLabel: clockProgress.state.cycleLabel,
              appointedBy: loadedPlayer.displayName,
            });
            setSeats(syncedHuman.seats);
            setInvites(redeemed.invites);
            setCharacterProfiles(syncedHuman.profiles);
            void simulationRepository.saveInstitutionalSeats(syncedHuman.seats);
            void simulationRepository.savePlayerInvites(redeemed.invites);
            void simulationRepository.saveCharacterProfiles(syncedHuman.profiles);
            if (redeemed.bulletin) {
              const nextNews = [redeemed.bulletin, ...mergedNews];
              setNews(nextNews);
              void simulationRepository.saveNewsArticles(nextNews);
            }
          }
          setActivePage('jogadores');
        }
      }
    }

    void hydrateFromRepository();
    return () => {
      mounted = false;
    };
  }, []);

  // Automatic Real-Time Clock Progression (1 real month = 1 game year)
  useEffect(() => {
    if (!hydrated) return undefined;
    const interval = window.setInterval(() => {
      const nowMs = Date.now();
      setClockNowMs(nowMs);
      const tick = processAutomaticClockProgression({
        state: presidentialState,
        seats,
        indices: governmentIndices,
        indicators,
        blocs,
        countries,
        profiles: characterProfiles,
        nowMs,
      });

      if (tick.changed) {
        setPresidentialState(tick.state);
        setGovernmentIndices(tick.indices);
        setIndicators(tick.indicators);
        setBlocs(tick.blocs);
        setCountries(tick.countries);
        if (tick.profiles) {
          setCharacterProfiles(tick.profiles);
          void simulationRepository.saveCharacterProfiles(tick.profiles);
        }
        void simulationRepository.savePresidentialState(tick.state);
        void simulationRepository.saveGovernmentIndices(tick.indices);
        void simulationRepository.saveMacroIndicators(tick.indicators);
        void simulationRepository.saveLegislativeBlocs(tick.blocs);
        void simulationRepository.saveSouthAmericanCountries(tick.countries);
        if (tick.bulletins.length > 0) {
          setNews((prev) => {
            const next = [...tick.bulletins, ...prev];
            void simulationRepository.saveNewsArticles(next);
            return next;
          });
        }
      }
    }, 15000);

    return () => window.clearInterval(interval);
  }, [
    hydrated,
    presidentialState,
    seats,
    governmentIndices,
    indicators,
    blocs,
    countries,
    characterProfiles,
  ]);

  const clockSnapshot = computeGameClockSnapshot(
    presidentialState.simulationEpochIso,
    clockNowMs
  );

  const currentNavItem = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0];

  useEffect(() => {
    if (!showNavProgress) return undefined;
    const timeout = window.setTimeout(() => {
      setShowNavProgress(false);
    }, 580);
    return () => window.clearTimeout(timeout);
  }, [showNavProgress, navTransitionId]);

  const handleNavigate = (page: PageId) => {
    if (page !== activePage) {
      setNavTransitionId((prev) => prev + 1);
      setShowNavProgress(true);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleManageSeat = (seatId: string) => {
    setPreselectedSeatId(seatId);
    handleNavigate('jogadores');
  };

  const handleInspectProfile = (profileId: string) => {
    setPreselectedProfileId(profileId);
    handleNavigate('perfil');
  };

  const prependBulletins = (bulletins: NewsArticle[]) => {
    if (bulletins.length === 0) return;
    setNews((prev) => {
      const next = [...bulletins, ...prev];
      void simulationRepository.saveNewsArticles(next);
      return next;
    });
  };

  const logProfileDecision = (params: {
    seatId?: string;
    profileId?: string;
    fallbackName?: string;
    type: CharacterHistoryEventType;
    title: string;
    summary: string;
    officeTitle: string;
    impactNote?: string;
    tone?: 'positive' | 'negative' | 'neutral';
    competenceDelta?: number;
    popularityDelta?: number;
  }) => {
    setCharacterProfiles((prev) => {
      const next = recordCharacterHistoryEvent(prev, {
        ...params,
        cycleLabel: presidentialState.cycleLabel,
      });
      void simulationRepository.saveCharacterProfiles(next);
      return next;
    });
  };

  const applyRosterResult = (result: ReturnType<typeof appointPlayerToSeat>) => {
    setSeats(result.seats);
    setInvites(result.invites);
    void simulationRepository.saveInstitutionalSeats(result.seats);
    void simulationRepository.savePlayerInvites(result.invites);
    if (result.bulletin) {
      prependBulletins([result.bulletin]);
    }
  };

  const handleAppointPlayer = (params: {
    seatId: string;
    playerName: string;
    playerHandle?: string;
    mode: 'immediate' | 'invite';
  }): PlayerInvite | null => {
    const result = appointPlayerToSeat(seats, invites, {
      ...params,
      invitedBy: player.displayName,
    });
    if (!result.createdInvite) return null;

    if (params.mode === 'immediate') {
      const synced = upsertHumanPlayerProfileOnAppointment({
        profiles: characterProfiles,
        seats: result.seats,
        seatId: params.seatId,
        playerName: params.playerName,
        playerHandle: params.playerHandle,
        cycleLabel: presidentialState.cycleLabel,
        appointedBy: player.displayName,
      });
      setSeats(synced.seats);
      setInvites(result.invites);
      const updatedWithHost = recordCharacterHistoryEvent(synced.profiles, {
        seatId: 'seat-presidencia',
        fallbackName: player.displayName,
        cycleLabel: presidentialState.cycleLabel,
        type: 'nomeacao',
        title: `Nomeou ${params.playerName} (Jogador Real)`,
        summary: `Empossou ${params.playerName} em ${result.createdInvite.officeTitle}.`,
        officeTitle: 'Presidência da República',
        impactNote: 'Novo jogador ativo',
        tone: 'positive',
      });
      setCharacterProfiles(updatedWithHost);
      void simulationRepository.saveInstitutionalSeats(synced.seats);
      void simulationRepository.savePlayerInvites(result.invites);
      void simulationRepository.saveCharacterProfiles(updatedWithHost);
      if (result.bulletin) {
        prependBulletins([result.bulletin]);
      }
    } else {
      applyRosterResult(result);
    }
    return result.createdInvite;
  };

  const handleAcceptInvite = (inviteId: string) => {
    const result = acceptInviteForSeat(seats, invites, inviteId);
    if (!result.createdInvite) return;
    const synced = upsertHumanPlayerProfileOnAppointment({
      profiles: characterProfiles,
      seats: result.seats,
      seatId: result.createdInvite.seatId,
      playerName: result.createdInvite.inviteeName,
      playerHandle: result.createdInvite.inviteeContact,
      cycleLabel: presidentialState.cycleLabel,
      appointedBy: player.displayName,
    });
    setSeats(synced.seats);
    setInvites(result.invites);
    setCharacterProfiles(synced.profiles);
    void simulationRepository.saveInstitutionalSeats(synced.seats);
    void simulationRepository.savePlayerInvites(result.invites);
    void simulationRepository.saveCharacterProfiles(synced.profiles);
    if (result.bulletin) {
      prependBulletins([result.bulletin]);
    }
  };

  const handleRedeemInviteCode = (code: string): boolean => {
    const result = acceptInviteByCode(seats, invites, code);
    if (!result.createdInvite) return false;
    const synced = upsertHumanPlayerProfileOnAppointment({
      profiles: characterProfiles,
      seats: result.seats,
      seatId: result.createdInvite.seatId,
      playerName: result.createdInvite.inviteeName,
      playerHandle: result.createdInvite.inviteeContact,
      cycleLabel: presidentialState.cycleLabel,
      appointedBy: player.displayName,
    });
    setSeats(synced.seats);
    setInvites(result.invites);
    setCharacterProfiles(synced.profiles);
    void simulationRepository.saveInstitutionalSeats(synced.seats);
    void simulationRepository.savePlayerInvites(result.invites);
    void simulationRepository.saveCharacterProfiles(synced.profiles);
    if (result.bulletin) {
      prependBulletins([result.bulletin]);
    }
    return true;
  };

  const handleRevertToAi = (seatId: string) => {
    const targetSeat = seats.find((s) => s.id === seatId);
    const result = revertSeatToAi(seats, invites, seatId);
    applyRosterResult(result);
    if (targetSeat) {
      logProfileDecision({
        seatId: 'seat-presidencia',
        fallbackName: player.displayName,
        type: 'nomeacao',
        title: `Reverteu ${targetSeat.officeTitle} para IA`,
        summary: `${targetSeat.aiDefaultName} reassumiu a condução interina do cargo.`,
        officeTitle: 'Presidência da República',
        impactNote: 'Gestão IA retomada',
        tone: 'neutral',
      });
    }
  };

  const handleHireProfileToSeat = (candidateProfileId: string, targetSeatId: string) => {
    const res = hireCharacterToSeat({
      seats,
      profiles: characterProfiles,
      indices: governmentIndices,
      candidateProfileId,
      targetSeatId,
      cycleLabel: presidentialState.cycleLabel,
      appointedBy: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setSeats(res.seats);
    setCharacterProfiles(res.profiles);
    setGovernmentIndices(res.indices);
    void simulationRepository.saveInstitutionalSeats(res.seats);
    void simulationRepository.saveCharacterProfiles(res.profiles);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);

    const hired = res.profiles.find((p) => p.id === candidateProfileId);
    const seat = res.seats.find((s) => s.id === targetSeatId);
    return {
      ok: true,
      message: `${hired?.name ?? 'Candidato'} contratado para ${seat?.officeTitle ?? 'cargo'} com notícia publicada.`,
    };
  };

  const handleFireSeatHolder = (seatId: string, reason?: string) => {
    const targetSeat = seats.find((s) => s.id === seatId);
    const res = fireSeatHolder({
      seats,
      profiles: characterProfiles,
      indices: governmentIndices,
      seatId,
      cycleLabel: presidentialState.cycleLabel,
      dismissedBy: player.displayName,
      reason,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setSeats(res.seats);
    setCharacterProfiles(res.profiles);
    setGovernmentIndices(res.indices);
    void simulationRepository.saveInstitutionalSeats(res.seats);
    void simulationRepository.saveCharacterProfiles(res.profiles);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);
    return {
      ok: true,
      message: `${targetSeat?.holderName ?? 'Titular'} demitido de ${targetSeat?.officeTitle ?? 'cargo'}. Histórico preservado no perfil.`,
    };
  };

  const handleResetRoster = () => {
    void simulationRepository.resetRosterToDefault().then((defaults) => {
      setSeats(defaults.seats);
      setInvites(defaults.invites);
      setNews(defaults.news);
      setCharacterProfiles(defaults.profiles);
    });
  };

  const handleGenerateCrisis = (category: CrisisCategory | 'auto') => {
    const res = generateAiCrisisScenario({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      profiles: characterProfiles,
      requestedCategory: category,
    });
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setCharacterProfiles(res.profiles);
    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveCharacterProfiles(res.profiles);
    prependBulletins(res.bulletins);
    return {
      ok: true,
      message: `Crise ${res.crisis.code} ("${res.crisis.title}") deflagrada com impacto imediato em indicadores e notícias.`,
    };
  };

  const handleResolveCrisis = (crisisId: string, optionId: string) => {
    const res = resolveCrisisScenario({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      profiles: characterProfiles,
      crisisId,
      optionId,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setCharacterProfiles(res.profiles);
    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveCharacterProfiles(res.profiles);
    prependBulletins(res.bulletins);
    return { ok: true, message: res.message };
  };

  const handleSelectPresidentialPlan = (planId: PresidentialPlanId) => {
    const res = setPresidentialPlan(
      presidentialState,
      governmentIndices,
      seats,
      planId,
      player.displayName
    );
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);
    if (res.bulletins.length > 0) {
      logProfileDecision({
        seatId: 'seat-presidencia',
        fallbackName: player.displayName,
        type: 'decreto',
        title: `Definiu eixo estratégico "${planId}"`,
        summary: res.bulletins[0]?.summary ?? 'Mudança de eixo estratégico do governo.',
        officeTitle: 'Presidência da República',
        impactNote: 'Rumo atualizado',
        tone: 'positive',
      });
    }
  };

  const handleUpdateMinistry = (
    seatId: string,
    updates: {
      autonomyMode?: MinistryAutonomyMode;
      budgetSharePercent?: number;
      strategicGoal?: string;
    }
  ) => {
    const res = updateMinistryConfig(
      presidentialState,
      seats,
      governmentIndices,
      seatId,
      updates,
      player.displayName
    );
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);

    const targetSeat = seats.find((s) => s.id === seatId);
    if (targetSeat) {
      logProfileDecision({
        seatId: 'seat-presidencia',
        fallbackName: player.displayName,
        type: 'decreto',
        title: `Ajustou gestão de ${targetSeat.officeTitle}`,
        summary: updates.strategicGoal
          ? `Nova meta ministerial: ${updates.strategicGoal}`
          : updates.autonomyMode
          ? `Regime alterado para ${updates.autonomyMode}.`
          : `Fatia orçamentária ajustada para ${updates.budgetSharePercent}%.`,
        officeTitle: 'Presidência da República',
        impactNote: 'Gabinete reconfigurado',
        tone: 'neutral',
      });
    }
  };

  const handleIssueDirective = (params: {
    kind: DirectiveKind;
    targetSeatId: string;
    decreeFocusId?: DecreeFocusId;
    intensity?: DirectiveIntensity;
    executionMode?: ExecutiveExecutionMode;
    title: string;
    summary: string;
  }) => {
    const res = issuePresidentialDirective({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      blocs,
      countries,
      directive: params,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setBlocs(res.blocs);
    setCountries(res.countries);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveLegislativeBlocs(res.blocs);
    void simulationRepository.saveSouthAmericanCountries(res.countries);
    prependBulletins(res.bulletins);
    logProfileDecision({
      seatId: 'seat-presidencia',
      fallbackName: player.displayName,
      type: 'decreto',
      title: `Expediu ${params.title}`,
      summary: params.summary,
      officeTitle: 'Presidência da República',
      impactNote: 'Diretriz oficial',
      tone: 'positive',
      competenceDelta: 1,
    });
    return { ok: true };
  };

  const handleUpdateCustomDoctrine = (title: string, notes: string) => {
    const res = updateCustomDoctrine({
      state: presidentialState,
      indices: governmentIndices,
      seats,
      title,
      notes,
      presidentName: player.displayName,
    });
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);
    logProfileDecision({
      seatId: 'seat-presidencia',
      fallbackName: player.displayName,
      type: 'decreto',
      title: `Publicou doutrina livre "${title}"`,
      summary: notes,
      officeTitle: 'Presidência da República',
      impactNote: 'Mandato orientado',
      tone: 'positive',
    });
  };

  const handleIssueFreeAct = (params: {
    title: string;
    commandText: string;
    instrument: PresidentialInstrument;
    intensity: DirectiveIntensity;
    executionMode: ExecutiveExecutionMode;
    targetSeatId: string;
    budgetAmountBillions?: number;
    deadlineMonths?: number;
  }) => {
    const res = issueFreePresidentialAct({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      blocs,
      countries,
      act: params,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setBlocs(res.blocs);
    setCountries(res.countries);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveLegislativeBlocs(res.blocs);
    void simulationRepository.saveSouthAmericanCountries(res.countries);
    prependBulletins(res.bulletins);

    setCharacterProfiles((prev) => {
      let updated = recordCharacterHistoryEvent(prev, {
        seatId: 'seat-presidencia',
        fallbackName: player.displayName,
        cycleLabel: presidentialState.cycleLabel,
        type: 'decreto',
        title: `Assinou ato livre: ${params.title}`,
        summary: params.commandText,
        officeTitle: 'Presidência da República',
        impactNote: `Instrumento: ${params.instrument}`,
        tone: 'positive',
        competenceDelta: 1,
      });
      if (params.targetSeatId !== 'auto' && params.targetSeatId !== 'all-cabinet') {
        const target = seats.find((s) => s.id === params.targetSeatId);
        if (target) {
          updated = recordCharacterHistoryEvent(updated, {
            profileId: target.activeProfileId,
            seatId: target.id,
            fallbackName: target.holderName,
            cycleLabel: presidentialState.cycleLabel,
            type: 'decreto',
            title: `Recebeu ato presidencial: ${params.title}`,
            summary: `Ordem direcionada à pasta por ${player.displayName}.`,
            officeTitle: target.officeTitle,
            impactNote: target.controllerType === 'ai' ? 'Executado pela IA' : 'Em despacho',
            tone: 'neutral',
          });
        }
      }
      void simulationRepository.saveCharacterProfiles(updated);
      return updated;
    });

    return { ok: true };
  };

  const handleResolveCabinetDispatch = (
    dispatchId: string,
    action: 'executar' | 'contestar' | 'avocar-planalto'
  ) => {
    const dispatch = (presidentialState.cabinetDispatches ?? []).find(
      (d) => d.id === dispatchId
    );
    const res = resolveCabinetDispatch({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      blocs,
      countries,
      dispatchId,
      action,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setBlocs(res.blocs);
    setCountries(res.countries);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveLegislativeBlocs(res.blocs);
    void simulationRepository.saveSouthAmericanCountries(res.countries);
    prependBulletins(res.bulletins);

    if (dispatch) {
      logProfileDecision({
        seatId: action === 'avocar-planalto' ? 'seat-presidencia' : dispatch.targetSeatId,
        fallbackName: action === 'avocar-planalto' ? player.displayName : dispatch.holderName,
        type: 'decreto',
        title:
          action === 'executar'
            ? `Executou despacho ${dispatch.code}`
            : action === 'contestar'
            ? `Contestou despacho ${dispatch.code}`
            : `Avocou despacho ${dispatch.code}`,
        summary: dispatch.title,
        officeTitle:
          action === 'avocar-planalto' ? 'Presidência da República' : dispatch.targetOfficeTitle,
        impactNote: action === 'contestar' ? 'Divergência registrada' : 'Despacho concluído',
        tone: action === 'contestar' ? 'negative' : 'positive',
        competenceDelta: action === 'contestar' ? 0 : 1,
      });
    }
    return { ok: true };
  };

  const handleAdjustPolicyLever = (leverId: string, targetPercent: number) => {
    const res = applyPolicyLeverAdjustment({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      leverId,
      targetPercent,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    prependBulletins(res.bulletins);

    const lever = presidentialState.policyLevers.find((l) => l.id === leverId);
    logProfileDecision({
      seatId: 'seat-presidencia',
      fallbackName: player.displayName,
      type: 'decreto',
      title: `Sancionou política "${lever?.label ?? leverId}" em ${targetPercent}%`,
      summary: lever?.description ?? 'Ajuste direto de alavanca de Estado.',
      officeTitle: 'Presidência da República',
      impactNote: `${targetPercent}% sancionado`,
      tone: 'positive',
    });
    return { ok: true };
  };

  const handleExecuteSupremeAction = (
    actionId: SupremePresidentialActionId,
    customLabel?: string
  ) => {
    const res = executeSupremePresidentialAction({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      blocs,
      actionId,
      customLabel,
      presidentName: player.displayName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setBlocs(res.blocs);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveLegislativeBlocs(res.blocs);
    prependBulletins(res.bulletins);
    logProfileDecision({
      seatId: 'seat-presidencia',
      fallbackName: player.displayName,
      type: 'decreto',
      title: `Executou prerrogativa suprema: ${customLabel?.trim() || actionId}`,
      summary: res.message ?? 'Poder privativo do Chefe de Estado acionado.',
      officeTitle: 'Presidência da República',
      impactNote: 'Ato privativo',
      tone: 'positive',
      competenceDelta: 1,
    });
    return { ok: true, message: res.message };
  };

  const handleCentralBankOperation = (action: CentralBankAction) => {
    const bcSeat = seats.find((s) => s.id === 'seat-bc');
    const res = executeCentralBankOperation({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      action,
      actorName: bcSeat?.holderName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    prependBulletins(res.bulletins);
    logProfileDecision({
      profileId: bcSeat?.activeProfileId,
      seatId: 'seat-bc',
      fallbackName: bcSeat?.holderName,
      type: 'financeiro',
      title: `Operação Monetária: ${action.type}`,
      summary: res.message ?? 'Decisão do Banco Central aplicada ao sistema financeiro.',
      officeTitle: bcSeat?.officeTitle ?? 'Presidência do Banco Central',
      impactNote: 'Mercado atualizado',
      tone: 'neutral',
      competenceDelta: 1,
    });
    return { ok: true, message: res.message };
  };

  const handleTreasuryOperation = (action: TreasuryAction) => {
    const tesouroSeat = seats.find((s) => s.id === 'seat-tesouro');
    const res = executeTreasuryOperation({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      action,
      actorName: tesouroSeat?.holderName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    prependBulletins(res.bulletins);
    logProfileDecision({
      profileId: tesouroSeat?.activeProfileId,
      seatId: 'seat-tesouro',
      fallbackName: tesouroSeat?.holderName,
      type: 'financeiro',
      title: `Operação Fiscal do Tesouro: ${action.type}`,
      summary: res.message ?? 'Movimentação fiscal executada pelo Tesouro Nacional.',
      officeTitle: tesouroSeat?.officeTitle ?? 'Secretaria do Tesouro Nacional',
      impactNote: 'Contas públicas',
      tone: 'neutral',
      competenceDelta: 1,
    });
    return { ok: true, message: res.message };
  };

  const handleLegislativeAction = (
    action:
      | { type: 'votar-projeto'; billId: string; supportBoost?: boolean }
      | { type: 'propor-projeto'; title: string; originLabel?: string }
      | { type: 'convocar-sessao' }
  ) => {
    const congressSeat = seats.find((s) => s.id === 'seat-congresso');
    const res = executeLegislativeFloorAction({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      indicators,
      blocs,
      action,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);
    setIndicators(res.indicators);
    setBlocs(res.blocs);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    void simulationRepository.saveMacroIndicators(res.indicators);
    void simulationRepository.saveLegislativeBlocs(res.blocs);
    prependBulletins(res.bulletins);
    logProfileDecision({
      profileId: congressSeat?.activeProfileId,
      seatId: 'seat-congresso',
      fallbackName: congressSeat?.holderName,
      type: 'legislativo',
      title:
        action.type === 'propor-projeto'
          ? `Protocolou PL: ${action.title}`
          : action.type === 'convocar-sessao'
          ? 'Convocou sessão extraordinária no Congresso'
          : 'Conduziu votação em plenário',
      summary: res.message ?? 'Tramitação legislativa processada.',
      officeTitle: congressSeat?.officeTitle ?? 'Presidência do Congresso Nacional',
      impactNote: 'Plenário registrado',
      tone: 'positive',
      competenceDelta: 1,
    });
    return { ok: true, message: res.message };
  };

  const handleJudicialAction = (
    action:
      | { type: 'julgar-caso'; caseId: string; decision: 'constitucional' | 'cautelar' }
      | { type: 'protocolar-consulta'; topic: string }
  ) => {
    const judSeat = seats.find((s) => s.id === 'seat-judiciario');
    const res = executeJudicialRuling({
      state: presidentialState,
      seats,
      indices: governmentIndices,
      action,
    });
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setPresidentialState(res.state);
    setGovernmentIndices(res.indices);

    void simulationRepository.savePresidentialState(res.state);
    void simulationRepository.saveGovernmentIndices(res.indices);
    prependBulletins(res.bulletins);
    logProfileDecision({
      profileId: judSeat?.activeProfileId,
      seatId: 'seat-judiciario',
      fallbackName: judSeat?.holderName,
      type: 'judiciario',
      title:
        action.type === 'protocolar-consulta'
          ? `Recebeu consulta constitucional: ${action.topic}`
          : `Proferiu decisão (${action.decision})`,
      summary: res.message ?? 'Deliberação constitucional registrada.',
      officeTitle: judSeat?.officeTitle ?? 'Presidência da Corte Constitucional',
      impactNote: 'Jurisprudência atualizada',
      tone: 'neutral',
      competenceDelta: 1,
    });
    return { ok: true, message: res.message };
  };

  const handleUpdateDisplayName = (displayName: string) => {
    const updatedProfile = { ...player, displayName };
    setPlayer(updatedProfile);
    void simulationRepository.savePlayerProfile(updatedProfile);

    const updatedSeats = seats.map((seat) =>
      seat.id === 'seat-presidencia' && seat.controllerType === 'human'
        ? { ...seat, holderName: displayName }
        : seat
    );
    setSeats(updatedSeats);
    void simulationRepository.saveInstitutionalSeats(updatedSeats);

    setCharacterProfiles((prev) => {
      const next = prev.map((p) =>
        p.id === 'prof-player-host' ? { ...p, name: displayName } : p
      );
      void simulationRepository.saveCharacterProfiles(next);
      return next;
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    gameAudio.setEnabled(next);
    if (next) {
      gameAudio.playClick();
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'panorama':
        return (
          <PanoramaView
            indicators={indicators}
            governmentIndices={governmentIndices}
            news={news}
            seats={seats}
            cycleLabel={clockSnapshot.cycleLabel}
            onNavigate={handleNavigate}
          />
        );
      case 'jogadores':
        return (
          <PlayersAndSeatsView
            seats={seats}
            invites={invites}
            profiles={characterProfiles}
            hostName={player.displayName}
            preselectedSeatId={preselectedSeatId}
            onAppointPlayer={handleAppointPlayer}
            onAcceptInvite={handleAcceptInvite}
            onRedeemInviteCode={handleRedeemInviteCode}
            onHireProfileToSeat={handleHireProfileToSeat}
            onFireSeatHolder={handleFireSeatHolder}
            onInspectProfile={handleInspectProfile}
            onRevertToAi={handleRevertToAi}
            onResetRoster={handleResetRoster}
            onNavigate={handleNavigate}
          />
        );
      case 'presidencia':
        return (
          <PresidenciaView
            seats={seats}
            onManageSeat={handleManageSeat}
            governmentIndices={governmentIndices}
            indicators={indicators}
            blocs={blocs}
            news={news}
            presidentialState={presidentialState}
            clockSnapshot={clockSnapshot}
            onSelectPlan={handleSelectPresidentialPlan}
            onUpdateCustomDoctrine={handleUpdateCustomDoctrine}
            onUpdateMinistry={handleUpdateMinistry}
            onIssueDirective={handleIssueDirective}
            onIssueFreeAct={handleIssueFreeAct}
            onResolveCabinetDispatch={handleResolveCabinetDispatch}
            onAdjustPolicyLever={handleAdjustPolicyLever}
            onExecuteSupremeAction={handleExecuteSupremeAction}
            onCentralBankOperation={handleCentralBankOperation}
            onTreasuryOperation={handleTreasuryOperation}
            onGenerateCrisis={handleGenerateCrisis}
            onResolveCrisis={handleResolveCrisis}
            onFireSeatHolder={handleFireSeatHolder}
            onRevertSeatToAi={handleRevertToAi}
            onNavigate={handleNavigate}
          />
        );
      case 'congresso':
        return (
          <CongressoView
            seats={seats}
            onManageSeat={handleManageSeat}
            presidentialDirectives={presidentialState.directives}
            blocs={blocs}
            congressionalBills={
              presidentialState.congressionalBills ?? INITIAL_CONGRESSIONAL_BILLS
            }
            politicalCapital={presidentialState.politicalCapital}
            onLegislativeAction={handleLegislativeAction}
          />
        );
      case 'judiciario':
        return (
          <JudiciarioView
            seats={seats}
            onManageSeat={handleManageSeat}
            governmentIndices={governmentIndices}
            judicialCases={presidentialState.judicialCases ?? INITIAL_JUDICIAL_CASES}
            onJudicialAction={handleJudicialAction}
          />
        );
      case 'banco-central':
        return (
          <BancoCentralView
            seats={seats}
            onManageSeat={handleManageSeat}
            indicators={indicators}
            financialSystem={getResolvedFinancialState(presidentialState)}
            onCentralBankOperation={handleCentralBankOperation}
          />
        );
      case 'tesouro':
        return (
          <TesouroView
            seats={seats}
            onManageSeat={handleManageSeat}
            indicators={indicators}
            financialSystem={getResolvedFinancialState(presidentialState)}
            onTreasuryOperation={handleTreasuryOperation}
          />
        );
      case 'economia':
        return (
          <EconomiaView
            financialSystem={getResolvedFinancialState(presidentialState)}
            indicators={indicators}
          />
        );
      case 'empresas':
        return <EmpresasView />;
      case 'sociedade':
        return <SociedadeView />;
      case 'noticias':
        return <NewsView articles={news} />;
      case 'paises':
        return (
          <CountriesView
            countries={countries}
            selectedCountryId={selectedCountryId}
            onSelectCountry={setSelectedCountryId}
            seats={seats}
            onManageSeat={handleManageSeat}
          />
        );
      case 'mapa':
        return (
          <SouthAmericaMapView
            countries={countries}
            selectedCountryId={selectedCountryId}
            onSelectCountry={setSelectedCountryId}
            seats={seats}
            onManageSeat={handleManageSeat}
          />
        );
      case 'perfil':
        return (
          <PlayerProfileView
            player={player}
            authContract={authContract}
            profiles={characterProfiles}
            seats={seats}
            preselectedProfileId={preselectedProfileId}
            onUpdateDisplayName={handleUpdateDisplayName}
            onHireProfileToSeat={handleHireProfileToSeat}
            onFireSeatHolder={handleFireSeatHolder}
            onNavigate={handleNavigate}
          />
        );
      default:
        return (
          <PanoramaView
            indicators={indicators}
            governmentIndices={governmentIndices}
            news={news}
            seats={seats}
            cycleLabel={clockSnapshot.cycleLabel}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <DrawerMenu
        activePage={activePage}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={handleNavigate}
        player={player}
      />

      <div className="lg:pl-60">
        {/* Compact Tactical Game HUD Header (48px) with Automatic Clock & Progress Bar */}
        <header className="sticky top-0 z-30 border-b border-[#1E3A5F] bg-[#07162E]/95 text-white backdrop-blur-md pt-safe">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setDrawerOpen(true);
                }}
                aria-label="Abrir menu lateral"
                aria-expanded={drawerOpen}
                className="flex min-h-[44px] min-w-[44px] -ml-2 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="font-display text-sm font-bold tracking-tight text-white truncate sm:text-base">
                {currentNavItem.label}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundEnabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros'}
                aria-pressed={soundEnabled}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-white"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  handleNavigate('panorama');
                }}
                className="min-h-[40px] rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs font-semibold text-amber-300 transition-colors hover:bg-white/20 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                Brasil · {clockSnapshot.shortHudLabel}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {showNavProgress && (
              <motion.div
                key={`nav-progress-${navTransitionId}`}
                role="progressbar"
                aria-label="Carregando instituição"
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: [0, 0.78, 1], opacity: [1, 1, 0] }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.55,
                  times: [0, 0.68, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute bottom-0 left-0 right-0 z-40 h-[3px] origin-left bg-gradient-to-r from-sky-400 via-amber-300 to-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]"
              />
            )}
          </AnimatePresence>
        </header>

        <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 lg:pb-8">

          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>

          <footer className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-semibold text-slate-700">SIMULADOR GEOPOLÍTICO · América do Sul</p>
              <p>Versão base demonstrativa · Escala automática: 1 mês real = 1 ano no jogo</p>
            </div>
          </footer>
        </main>
      </div>

      <MobileCommandBar
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
    </div>
  );
}
