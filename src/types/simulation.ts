export type PageId =
  | 'panorama'
  | 'presidencia'
  | 'ministerios'
  | 'leis'
  | 'congresso'
  | 'judiciario'
  | 'banco-central'
  | 'tesouro'
  | 'economia'
  | 'empresas'
  | 'sociedade'
  | 'noticias'
  | 'paises'
  | 'mapa'
  | 'jogadores'
  | 'perfil';

export type IndicatorId =
  | 'pib'
  | 'inflacao'
  | 'populacao'
  | 'divida-publica'
  | 'taxa-juros'
  | 'cotacao-moeda'
  | 'arrecadacao-publica';

export interface IndicatorSeriesPoint {
  period: string;
  value: number;
  formatted: string;
  eventTitle?: string;
  eventNote?: string;
  cycleYear?: number;
}

export interface GovernmentIndex {
  id: 'aprovacao' | 'estabilidade' | 'base-congresso' | 'confianca-mercado';
  label: string;
  valuePercent: number;
  delta: string;
  color: string;
}

export interface MacroIndicator {
  id: IndicatorId;
  label: string;
  value: string;
  numericValue: number;
  unit: string;
  contextNote: string;
  trendDelta: string;
  trendDirection: 'up' | 'down' | 'neutral';
  series: IndicatorSeriesPoint[];
  demoLabel: 'DADOS DEMONSTRATIVOS';
}

export interface InstitutionalAction {
  id: string;
  label: string;
  description: string;
  futureModule: string;
  availableInFutureVersion: boolean;
}

export interface NationSnapshot {
  id: string;
  name: string;
  capital: string;
  statusLabel: string;
  simulatedYear: number;
  governmentType: string;
  fictionalLeader: string;
  rulingCoalition: string;
  currencyName: string;
  currencyCode: string;
  populationMillions: number;
  gdpBillionsUsd: number;
  inflationRate: number;
  interestRate: number;
  publicDebtPercentGdp: number;
  subregion: 'Cone Sul' | 'Região Andina' | 'Amazônia e Atlântico' | 'Guianas';
  diplomaticStanding: 'Aliado Estratégico' | 'Parceiro Comercial' | 'Neutro' | 'Observação';
  summary: string;
}

export type NewsCategory = 'Economia' | 'Institucional' | 'Diplomacia' | 'Sociedade';

export type NewsOrigin = 'presidencia' | 'ia' | 'jogador' | 'sistema';

export interface NewsImpactTag {
  label: string;
  delta: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface NewsActorVoice {
  speaker: string;
  role: string;
  quote: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategory;
  publishedLabel: string;
  sourceDesk: string;
  summary: string;
  body: string;
  referenceCode?: string;
  storyArc?: string;
  chapterNumber?: number;
  subheadline?: string;
  paragraphs?: string[];
  citedReferences?: string[];
  actorVoices?: NewsActorVoice[];
  keyTakeaways?: string[];
  origin?: NewsOrigin;
  actorLabel?: string;
  impacts?: NewsImpactTag[];
  affectedSystems?: string[];
  imageUrl?: string;
  imageAlt?: string;
}

export interface EconomicSector {
  id: string;
  name: string;
  gdpSharePercent: number;
  employmentSharePercent: number;
  outlook: string;
}

export interface EnterpriseRecord {
  id: string;
  name: string;
  sector: string;
  ownership: 'Estatal' | 'Privada' | 'Mista';
  headquarters: string;
  revenueLabel: string;
  workforceLabel: string;
}

export interface LegislativeBloc {
  id: string;
  name: string;
  seats: number;
  orientation: string;
  stance: 'Base Governista' | 'Centro Independente' | 'Oposição Programática';
}

export interface PlayerProfile {
  id: string;
  displayName: string;
  roleTitle: string;
  assignedCountry: string;
  avatarUrl: string;
  sessionMode: 'Demonstração Local';
  accountStatus: string;
}

export interface AuthSessionContract {
  isAuthenticated: boolean;
  userId: string | null;
  provider: 'local-demo' | 'future-auth';
}

export type SeatControllerType = 'human' | 'ai' | 'invited';

export type SeatScope = 'executivo' | 'instituicao' | 'pais';

export interface InstitutionalSeat {
  id: string;
  officeTitle: string;
  institutionLabel: string;
  scope: SeatScope;
  linkedPage: PageId;
  linkedCountryId?: string;
  controllerType: SeatControllerType;
  holderName: string;
  holderHandle?: string;
  activeProfileId?: string;
  aiDefaultName: string;
  aiProfileTitle: string;
  aiPriority: string;
  inviteCode?: string;
  invitedBy?: string;
  updatedAtLabel: string;
}

export interface PlayerInvite {
  id: string;
  seatId: string;
  officeTitle: string;
  inviteeName: string;
  inviteeContact: string;
  code: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAtLabel: string;
  roomId?: string;
  sharePayload?: string;
}

export type CharacterHistoryEventType =
  | 'nomeacao'
  | 'demissao'
  | 'decreto'
  | 'crise'
  | 'financeiro'
  | 'legislativo'
  | 'judiciario'
  | 'autonomo';

export interface CharacterHistoryEvent {
  id: string;
  cycleLabel: string;
  type: CharacterHistoryEventType;
  title: string;
  summary: string;
  officeTitle: string;
  impactNote?: string;
  tone?: 'positive' | 'negative' | 'neutral';
}

export interface CharacterProfile {
  id: string;
  name: string;
  isAi: boolean;
  specialty: string;
  ideologyOrStyle: string;
  bio: string;
  avatarUrl?: string;
  loyaltyScore: number;
  competenceScore: number;
  popularityScore: number;
  decisionsCount: number;
  crisesResolvedCount: number;
  employmentStatus: 'ativo' | 'disponivel' | 'demitido';
  currentSeatId?: string;
  currentOfficeTitle?: string;
  preferredScopes: SeatScope[];
  history: CharacterHistoryEvent[];
}

export type CrisisCategory = 'greve' | 'desastre' | 'escandalo' | 'crise-economica';

export type CrisisSeverity = 'moderada' | 'grave' | 'critica';

export interface CrisisResponseOption {
  id: string;
  label: string;
  description: string;
  politicalCost: number;
  budgetCostBillions?: number;
  tone: 'negociacao' | 'emergencial' | 'intervencao' | 'delegacao';
  macroRecovery: Partial<Record<IndicatorId, number>>;
  indexRecovery: {
    aprovacao: number;
    estabilidade: number;
    confianca: number;
  };
  riskBpsDelta: number;
}

export interface CrisisEvent {
  id: string;
  code: string;
  title: string;
  category: CrisisCategory;
  severity: CrisisSeverity;
  summary: string;
  aiContextNote: string;
  affectedSeatId: string;
  affectedOfficeTitle: string;
  affectedHolderName: string;
  createdAtLabel: string;
  status: 'ativa' | 'resolvida';
  initialImpacts: NewsImpactTag[];
  options: CrisisResponseOption[];
  chosenOptionLabel?: string;
  resolutionSummary?: string;
  resolutionImpacts?: NewsImpactTag[];
  resolvedByName?: string;
  resolvedAtLabel?: string;
}

export type PresidentialPlanId =
  | 'estabilidade-fiscal'
  | 'expansao-infraestrutura'
  | 'integracao-regional'
  | 'pacto-social';

export type DirectiveKind =
  | 'diretriz-ministerial'
  | 'proposta-congresso'
  | 'decreto-executivo'
  | 'articulacao-politica'
  | 'acordo-regional'
  | 'pronunciamento';

export type DecreeFocusId =
  | 'desburocratizacao-portuaria'
  | 'incentivo-industrial'
  | 'contingenciamento-preventivo'
  | 'saneamento-emprego'
  | 'alivio-tributario'
  | 'estabilizacao-cambial';

export type DirectiveIntensity = 'moderado' | 'estrategico' | 'estruturante';

export type ExecutiveExecutionMode = 'coordenado' | 'intervencao-direta';

export type PresidentialInstrument =
  | 'decreto-autonomo'
  | 'medida-provisoria'
  | 'projeto-lei'
  | 'ordem-ministerial'
  | 'decreto-intervencao'
  | 'tratado-diplomatico'
  | 'pronunciamento-oficial';

export type PolicyPillarId = 'economia' | 'estado' | 'sociedade' | 'diplomacia';

export interface PolicyLever {
  id: string;
  label: string;
  pillar: PolicyPillarId;
  description: string;
  valuePercent: number;
  defaultPercent: number;
  minLabel: string;
  maxLabel: string;
  affectedLabels: string[];
}

export type CabinetDispatchStatus =
  | 'executado-ia'
  | 'aguardando-titular'
  | 'executado-titular'
  | 'contestado-titular'
  | 'avocado-planalto';

export interface CabinetDispatchItem {
  id: string;
  directiveId: string;
  code: string;
  title: string;
  commandText: string;
  instrument: PresidentialInstrument;
  intensity: DirectiveIntensity;
  targetSeatId: string;
  targetOfficeTitle: string;
  holderName: string;
  holderType: SeatControllerType;
  status: CabinetDispatchStatus;
  aiInterpretation: string;
  detectedDomains: string[];
  constitutionalRisk: 'Baixo' | 'Moderado' | 'Elevado';
  aiSequentialSteps: string[];
  createdAtLabel: string;
  impacts: NewsImpactTag[];
}

export type SupremePresidentialActionId =
  | 'convocar-conselho'
  | 'urgencia-constitucional'
  | 'auditoria-gastos'
  | 'criar-secretaria'
  | 'mobilizacao-glo'
  | 'pronunciamento-cadeia'
  | 'cupula-bilateral'
  | 'credito-emergencial';

export type FinancialOperationType =
  | 'selic-ajuste'
  | 'leilao-cambial'
  | 'compulsorio'
  | 'emissao-monetaria'
  | 'emitir-titulos'
  | 'contingenciamento'
  | 'amortizacao-divida'
  | 'credito-fomento';

export interface FinancialOperationRecord {
  id: string;
  type: FinancialOperationType;
  institution: 'Banco Central' | 'Tesouro Nacional' | 'Presidência';
  title: string;
  summary: string;
  actorLabel: string;
  createdAtLabel: string;
  impacts: NewsImpactTag[];
}

export interface FinancialSystemState {
  selicRatePercent: number;
  compulsoryReservePercent: number;
  internationalReservesBillionsUsd: number;
  countryRiskBps: number;
  publicExpenditureBillions: number;
  creditExpansionIndex: number;
  monetaryBaseBillions: number;
  sovereignBondsIssuedBillions: number;
  lastCopomDecisionLabel: string;
  operations: FinancialOperationRecord[];
}

export interface CongressionalBillItem {
  id: string;
  code: string;
  title: string;
  origin: string;
  stage: 'Em pauta' | 'Aprovada em Plenário' | 'Rejeitada';
  votesFor?: number;
  votesAgainst?: number;
}

export interface JudicialCaseItem {
  id: string;
  code: string;
  topic: string;
  status: 'Em relatoria' | 'Em pauta' | 'Declarada Constitucional' | 'Suspensa por Cautelar';
  summary: string;
}

export type DirectiveStatus =
  | 'em-vigor'
  | 'em-tramitacao'
  | 'aguardando-titular'
  | 'concluida';

export interface ExecutiveDirective {
  id: string;
  code: string;
  title: string;
  summary: string;
  commandText?: string;
  kind: DirectiveKind;
  instrument?: PresidentialInstrument;
  decreeFocusId?: DecreeFocusId;
  intensity?: DirectiveIntensity;
  executionMode?: ExecutiveExecutionMode;
  targetSeatId: string;
  targetLabel: string;
  status: DirectiveStatus;
  politicalCost: number;
  createdAtLabel: string;
  budgetAmountBillions?: number;
  deadlineMonths?: number;
  aiInterpretation?: string;
  aiSequentialSteps?: string[];
  detectedDomains?: string[];
  impacts?: NewsImpactTag[];
}

export type MinistryAutonomyMode =
  | 'ia-autonoma'
  | 'supervisao-presidencial'
  | 'comando-jogador';

export interface MinistryPortfolioConfig {
  seatId: string;
  budgetSharePercent: number;
  autonomyMode: MinistryAutonomyMode;
  strategicGoal: string;
  readinessScore: number;
}

export type NationalLawStatus =
  | 'vigente'
  | 'em-tramitacao'
  | 'aguardando-sancao'
  | 'revogada'
  | 'vetada';

export interface NationalLawRecord {
  id: string;
  code: string;
  title: string;
  category: 'Fiscal' | 'Economia' | 'Institucional' | 'Infraestrutura' | 'Social' | 'Diplomacia';
  status: NationalLawStatus;
  progressPercent: number;
  stageLabel: string;
  authorLabel: string;
  enactedLabel: string;
  summary: string;
  effectsSummary: string;
  macroEffects: Partial<Record<IndicatorId, number>>;
  indexEffects: {
    aprovacao: number;
    estabilidade: number;
    baseCongresso: number;
    confiancaMercado: number;
  };
  riskBpsDelta: number;
  repealConsequenceSummary: string;
  repealReason?: string;
  repealedAtLabel?: string;
  canRepeal: boolean;
}

export interface MinistryProgram {
  id: string;
  seatId: string;
  ministryTitle: string;
  code: string;
  title: string;
  description: string;
  politicalCost: number;
  budgetCostBillions: number;
  cooldownCycles: number;
  executionsCount: number;
  readinessDelta: number;
  macroEffects: Partial<Record<IndicatorId, number>>;
  indexEffects: {
    aprovacao: number;
    estabilidade: number;
    confiancaMercado: number;
  };
  riskBpsDelta: number;
  impactTags: NewsImpactTag[];
}

export interface MinistryOperationLog {
  id: string;
  programId: string;
  seatId: string;
  ministryTitle: string;
  title: string;
  actorName: string;
  cycleLabel: string;
  summary: string;
  impacts: NewsImpactTag[];
}

export interface PresidentialState {
  activePlanId: PresidentialPlanId;
  customDoctrineTitle?: string;
  customDoctrineNotes?: string;
  politicalCapital: number;
  maxPoliticalCapital: number;
  simulationEpochIso: string;
  lastProcessedMonthIndex: number;
  cycleLabel: string;
  directives: ExecutiveDirective[];
  ministryConfigs: MinistryPortfolioConfig[];
  policyLevers: PolicyLever[];
  cabinetDispatches: CabinetDispatchItem[];
  extraSecretariats?: string[];
  financialSystem?: FinancialSystemState;
  congressionalBills?: CongressionalBillItem[];
  judicialCases?: JudicialCaseItem[];
  activeCrises?: CrisisEvent[];
  resolvedCrises?: CrisisEvent[];
  laws?: NationalLawRecord[];
  ministryPrograms?: MinistryProgram[];
  ministryOperations?: MinistryOperationLog[];
}

export interface SimulationRepository {
  getActiveCountryName(): Promise<string>;
  getMacroIndicators(): Promise<MacroIndicator[]>;
  saveMacroIndicators(indicators: MacroIndicator[]): Promise<void>;
  getSouthAmericanCountries(): Promise<NationSnapshot[]>;
  saveSouthAmericanCountries(countries: NationSnapshot[]): Promise<void>;
  getLegislativeBlocs(): Promise<LegislativeBloc[]>;
  saveLegislativeBlocs(blocs: LegislativeBloc[]): Promise<void>;
  getNewsArticles(): Promise<NewsArticle[]>;
  saveNewsArticles(articles: NewsArticle[]): Promise<void>;
  getPlayerProfile(): Promise<PlayerProfile>;
  savePlayerProfile(profile: PlayerProfile): Promise<void>;
  getInstitutionalSeats(): Promise<InstitutionalSeat[]>;
  saveInstitutionalSeats(seats: InstitutionalSeat[]): Promise<void>;
  getPlayerInvites(): Promise<PlayerInvite[]>;
  savePlayerInvites(invites: PlayerInvite[]): Promise<void>;
  getCharacterProfiles(): Promise<CharacterProfile[]>;
  saveCharacterProfiles(profiles: CharacterProfile[]): Promise<void>;
  getPresidentialState(): Promise<PresidentialState>;
  savePresidentialState(state: PresidentialState): Promise<void>;
  getGovernmentIndices(): Promise<GovernmentIndex[]>;
  saveGovernmentIndices(indices: GovernmentIndex[]): Promise<void>;
  resetRosterToDefault(): Promise<{
    seats: InstitutionalSeat[];
    invites: PlayerInvite[];
    news: NewsArticle[];
    profiles: CharacterProfile[];
  }>;
  getAuthSessionContract(): Promise<AuthSessionContract>;
}
