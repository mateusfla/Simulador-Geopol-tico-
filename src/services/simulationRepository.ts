import {
  ACTIVE_COUNTRY_META,
  BRASIL_MACRO_INDICATORS,
  GOVERNMENT_INDICES,
  INITIAL_CHARACTER_PROFILES,
  INITIAL_INSTITUTIONAL_SEATS,
  INITIAL_PLAYER_PROFILE,
  INITIAL_PRESIDENTIAL_STATE,
  LEGISLATIVE_BLOCS,
  NEWS_ARTICLES,
  SOUTH_AMERICA_COUNTRIES,
} from '../data/southAmericaData';
import {
  INITIAL_MINISTRY_PROGRAMS,
  INITIAL_NATIONAL_LAWS,
} from '../utils/lawsAndMinistriesEngine';
import { upgradeSeedNewsArchive } from '../utils/newsDatabaseEngine';
import type {
  AuthSessionContract,
  CharacterProfile,
  GovernmentIndex,
  InstitutionalSeat,
  LegislativeBloc,
  MacroIndicator,
  NationSnapshot,
  NewsArticle,
  PlayerInvite,
  PlayerProfile,
  PresidentialState,
  SimulationRepository,
} from '../types/simulation';

const STORAGE_KEYS = {
  seats: 'sg_phase2_seats_v1',
  invites: 'sg_phase2_invites_v1',
  news: 'sg_phase2_news_v1',
  player: 'sg_phase2_player_v1',
  presidency: 'sg_phase3_presidency_v1',
  indices: 'sg_phase3_indices_v1',
  indicators: 'sg_phase4_indicators_v1',
  countries: 'sg_phase4_countries_v1',
  blocs: 'sg_phase4_blocs_v1',
  profiles: 'sg_phase8_profiles_v1',
} as const;

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues safely
  }
}

function removeStorageKey(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore safely
  }
}

/**
 * Implementação local com persistência em navegador preparada para ser
 * substituída por banco de dados remoto e autenticação multi-jogador
 * na evolução seguinte do Simulador Geopolítico.
 */
class LocalSimulationRepository implements SimulationRepository {
  async getActiveCountryName(): Promise<string> {
    return ACTIVE_COUNTRY_META.name;
  }

  async getMacroIndicators(): Promise<MacroIndicator[]> {
    return readJsonStorage<MacroIndicator[]>(STORAGE_KEYS.indicators, BRASIL_MACRO_INDICATORS);
  }

  async saveMacroIndicators(indicators: MacroIndicator[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.indicators, indicators);
  }

  async getSouthAmericanCountries(): Promise<NationSnapshot[]> {
    return readJsonStorage<NationSnapshot[]>(STORAGE_KEYS.countries, SOUTH_AMERICA_COUNTRIES);
  }

  async saveSouthAmericanCountries(countries: NationSnapshot[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.countries, countries);
  }

  async getLegislativeBlocs(): Promise<LegislativeBloc[]> {
    return readJsonStorage<LegislativeBloc[]>(STORAGE_KEYS.blocs, LEGISLATIVE_BLOCS);
  }

  async saveLegislativeBlocs(blocs: LegislativeBloc[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.blocs, blocs);
  }

  async getNewsArticles(): Promise<NewsArticle[]> {
    const raw = readJsonStorage<NewsArticle[]>(STORAGE_KEYS.news, NEWS_ARTICLES);
    return upgradeSeedNewsArchive(raw);
  }

  async saveNewsArticles(articles: NewsArticle[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.news, articles.slice(0, 250));
  }

  async getPlayerProfile(): Promise<PlayerProfile> {
    return readJsonStorage<PlayerProfile>(STORAGE_KEYS.player, INITIAL_PLAYER_PROFILE);
  }

  async savePlayerProfile(profile: PlayerProfile): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.player, profile);
  }

  async getInstitutionalSeats(): Promise<InstitutionalSeat[]> {
    const rawSeats = readJsonStorage<InstitutionalSeat[]>(
      STORAGE_KEYS.seats,
      INITIAL_INSTITUTIONAL_SEATS
    );
    return rawSeats.map((seat) => {
      if (seat.activeProfileId) return seat;
      const baseMatch = INITIAL_INSTITUTIONAL_SEATS.find((b) => b.id === seat.id);
      return {
        ...seat,
        activeProfileId:
          seat.id === 'seat-presidencia' && seat.controllerType === 'human'
            ? 'prof-player-host'
            : baseMatch?.activeProfileId ?? `prof-${seat.id}`,
      };
    });
  }

  async saveInstitutionalSeats(seats: InstitutionalSeat[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.seats, seats);
  }

  async getPlayerInvites(): Promise<PlayerInvite[]> {
    return readJsonStorage<PlayerInvite[]>(STORAGE_KEYS.invites, []);
  }

  async savePlayerInvites(invites: PlayerInvite[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.invites, invites);
  }

  async getCharacterProfiles(): Promise<CharacterProfile[]> {
    const stored = readJsonStorage<CharacterProfile[] | null>(STORAGE_KEYS.profiles, null);
    if (!stored || !Array.isArray(stored) || stored.length === 0) {
      writeJsonStorage(STORAGE_KEYS.profiles, INITIAL_CHARACTER_PROFILES);
      return INITIAL_CHARACTER_PROFILES;
    }
    const existingIds = new Set(stored.map((p) => p.id));
    const missingSeeds = INITIAL_CHARACTER_PROFILES.filter((p) => !existingIds.has(p.id));
    if (missingSeeds.length > 0) {
      const merged = [...stored, ...missingSeeds];
      writeJsonStorage(STORAGE_KEYS.profiles, merged);
      return merged;
    }
    return stored;
  }

  async saveCharacterProfiles(profiles: CharacterProfile[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.profiles, profiles);
  }

  async getPresidentialState(): Promise<PresidentialState> {
    const raw = readJsonStorage<Partial<PresidentialState> | null>(STORAGE_KEYS.presidency, null);
    const storedLevers = Array.isArray(raw?.policyLevers) ? raw.policyLevers : [];
    const mergedLevers = INITIAL_PRESIDENTIAL_STATE.policyLevers.map(
      (baseLever) => storedLevers.find((s) => s.id === baseLever.id) ?? baseLever
    );

    const hydratedState: PresidentialState = {
      ...INITIAL_PRESIDENTIAL_STATE,
      ...(raw ?? {}),
      simulationEpochIso: raw?.simulationEpochIso ?? new Date().toISOString(),
      lastProcessedMonthIndex:
        typeof raw?.lastProcessedMonthIndex === 'number' ? raw.lastProcessedMonthIndex : 0,
      policyLevers: mergedLevers,
      cabinetDispatches: Array.isArray(raw?.cabinetDispatches) ? raw.cabinetDispatches : [],
      extraSecretariats: Array.isArray(raw?.extraSecretariats) ? raw.extraSecretariats : [],
      financialSystem: raw?.financialSystem ?? INITIAL_PRESIDENTIAL_STATE.financialSystem,
      congressionalBills:
        Array.isArray(raw?.congressionalBills) && raw.congressionalBills.length > 0
          ? raw.congressionalBills
          : INITIAL_PRESIDENTIAL_STATE.congressionalBills,
      judicialCases:
        Array.isArray(raw?.judicialCases) && raw.judicialCases.length > 0
          ? raw.judicialCases
          : INITIAL_PRESIDENTIAL_STATE.judicialCases,
      activeCrises: Array.isArray(raw?.activeCrises) ? raw.activeCrises : [],
      resolvedCrises: Array.isArray(raw?.resolvedCrises) ? raw.resolvedCrises : [],
      laws:
        Array.isArray(raw?.laws) && raw.laws.length > 0
          ? raw.laws
          : INITIAL_NATIONAL_LAWS,
      ministryPrograms:
        Array.isArray(raw?.ministryPrograms) && raw.ministryPrograms.length > 0
          ? raw.ministryPrograms
          : INITIAL_MINISTRY_PROGRAMS,
      ministryOperations: Array.isArray(raw?.ministryOperations)
        ? raw.ministryOperations
        : [],
    };
    if (
      !raw ||
      !raw.simulationEpochIso ||
      !Array.isArray(raw.policyLevers) ||
      !raw.financialSystem ||
      !Array.isArray(raw.activeCrises) ||
      !Array.isArray(raw.laws) ||
      !Array.isArray(raw.ministryPrograms) ||
      storedLevers.length < INITIAL_PRESIDENTIAL_STATE.policyLevers.length
    ) {
      writeJsonStorage(STORAGE_KEYS.presidency, hydratedState);
    }
    return hydratedState;
  }

  async savePresidentialState(state: PresidentialState): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.presidency, state);
  }

  async getGovernmentIndices(): Promise<GovernmentIndex[]> {
    return readJsonStorage<GovernmentIndex[]>(STORAGE_KEYS.indices, GOVERNMENT_INDICES);
  }

  async saveGovernmentIndices(indices: GovernmentIndex[]): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.indices, indices);
  }

  async resetRosterToDefault(): Promise<{
    seats: InstitutionalSeat[];
    invites: PlayerInvite[];
    news: NewsArticle[];
    profiles: CharacterProfile[];
  }> {
    removeStorageKey(STORAGE_KEYS.seats);
    removeStorageKey(STORAGE_KEYS.invites);
    removeStorageKey(STORAGE_KEYS.news);
    removeStorageKey(STORAGE_KEYS.profiles);
    return {
      seats: INITIAL_INSTITUTIONAL_SEATS,
      invites: [],
      news: NEWS_ARTICLES,
      profiles: INITIAL_CHARACTER_PROFILES,
    };
  }

  async getAuthSessionContract(): Promise<AuthSessionContract> {
    return {
      isAuthenticated: false,
      userId: null,
      provider: 'local-demo',
    };
  }
}

export const simulationRepository: SimulationRepository = new LocalSimulationRepository();
