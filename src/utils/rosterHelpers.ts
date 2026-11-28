import type {
  InstitutionalSeat,
  NewsArticle,
  PlayerInvite,
  SeatControllerType,
  SeatScope,
} from '../types/simulation';
import { attachNewsImage } from './newsImageHelper';

export type SeatFilterTab =
  | 'all'
  | 'executivo'
  | 'instituicao'
  | 'pais'
  | 'ai'
  | 'human'
  | 'invited';

export interface RosterMetrics {
  totalSeats: number;
  humanCount: number;
  aiCount: number;
  invitedCount: number;
  humanSharePercent: number;
  aiSharePercent: number;
  institutionsHumanCount: number;
  countriesHumanCount: number;
}

export function computeRosterMetrics(seats: InstitutionalSeat[]): RosterMetrics {
  const totalSeats = seats.length;
  const humanCount = seats.filter((seat) => seat.controllerType === 'human').length;
  const aiCount = seats.filter((seat) => seat.controllerType === 'ai').length;
  const invitedCount = seats.filter((seat) => seat.controllerType === 'invited').length;
  const humanSharePercent = totalSeats === 0 ? 0 : Math.round((humanCount / totalSeats) * 100);
  const aiSharePercent = totalSeats === 0 ? 0 : Math.round((aiCount / totalSeats) * 100);
  const institutionsHumanCount = seats.filter(
    (seat) => seat.controllerType === 'human' && seat.scope !== 'pais'
  ).length;
  const countriesHumanCount = seats.filter(
    (seat) => seat.controllerType === 'human' && seat.scope === 'pais'
  ).length;

  return {
    totalSeats,
    humanCount,
    aiCount,
    invitedCount,
    humanSharePercent,
    aiSharePercent,
    institutionsHumanCount,
    countriesHumanCount,
  };
}

export function generateInviteCode(seatId: string, sequence: number): string {
  const cleaned = seatId
    .replace(/^seat-/, '')
    .replace(/^pais-/, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(3, 'X');
  const num = String(100 + (sequence % 900)).padStart(3, '0');
  return `SG-${cleaned}-${num}`;
}

export interface PortableInvitePayload {
  code: string;
  seatId: string;
  officeTitle: string;
  inviteeName: string;
  invitedBy: string;
  roomId?: string;
}

export function encodeInvitePayload(payload: PortableInvitePayload): string {
  try {
    const json = JSON.stringify(payload);
    if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
      const bytes = new TextEncoder().encode(json);
      let binary = '';
      bytes.forEach((b) => {
        binary += String.fromCharCode(b);
      });
      return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return Buffer.from(json, 'utf8').toString('base64url');
  } catch {
    return '';
  }
}

export function decodeInvitePayload(encoded: string): PortableInvitePayload | null {
  try {
    const normalized = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!normalized) return null;
    let json = '';
    if (typeof window !== 'undefined' && typeof window.atob === 'function') {
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const binary = window.atob(padded);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      json = new TextDecoder().decode(bytes);
    } else {
      json = Buffer.from(encoded, 'base64url').toString('utf8');
    }
    const parsed = JSON.parse(json) as Partial<PortableInvitePayload>;
    if (!parsed.code || !parsed.seatId || !parsed.inviteeName) return null;
    return {
      code: String(parsed.code),
      seatId: String(parsed.seatId),
      officeTitle: String(parsed.officeTitle ?? 'Cargo da República'),
      inviteeName: String(parsed.inviteeName),
      invitedBy: String(parsed.invitedBy ?? 'Anfitrião'),
      roomId: parsed.roomId ? String(parsed.roomId) : undefined,
    };
  } catch {
    return null;
  }
}

export function buildInviteShareUrl(
  baseUrl: string,
  code: string,
  options?: { roomId?: string; payload?: PortableInvitePayload | string }
): string {
  const trimmed = baseUrl.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  if (options?.roomId) {
    params.set('sala', options.roomId);
  }
  params.set('convite', code);
  if (options?.payload) {
    const encoded =
      typeof options.payload === 'string'
        ? options.payload
        : encodeInvitePayload(options.payload);
    if (encoded) {
      params.set('payload', encoded);
    }
  }
  return `${trimmed}?${params.toString()}`;
}

export function filterSeats(
  seats: InstitutionalSeat[],
  filter: SeatFilterTab,
  query: string = ''
): InstitutionalSeat[] {
  const q = query.trim().toLowerCase();

  return seats.filter((seat) => {
    const matchesTab =
      filter === 'all' ||
      (filter === 'executivo' && seat.scope === 'executivo') ||
      (filter === 'instituicao' && seat.scope === 'instituicao') ||
      (filter === 'pais' && seat.scope === 'pais') ||
      (filter === 'ai' && seat.controllerType === 'ai') ||
      (filter === 'human' && seat.controllerType === 'human') ||
      (filter === 'invited' && seat.controllerType === 'invited');

    if (!matchesTab) {
      return false;
    }

    if (!q) {
      return true;
    }

    return (
      seat.officeTitle.toLowerCase().includes(q) ||
      seat.institutionLabel.toLowerCase().includes(q) ||
      seat.holderName.toLowerCase().includes(q) ||
      seat.aiProfileTitle.toLowerCase().includes(q) ||
      (seat.holderHandle?.toLowerCase().includes(q) ?? false) ||
      (seat.inviteCode?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function getControllerLabel(type: SeatControllerType): string {
  switch (type) {
    case 'human':
      return 'Jogador Real';
    case 'invited':
      return 'Convite Pendente';
    default:
      return 'Agente de IA';
  }
}

export function getScopeLabel(scope: SeatScope): string {
  switch (scope) {
    case 'executivo':
      return 'Gabinete Executivo';
    case 'instituicao':
      return 'Instituição Nacional';
    default:
      return 'América do Sul';
  }
}

export interface AppointSeatParams {
  seatId: string;
  playerName: string;
  playerHandle?: string;
  mode: 'immediate' | 'invite';
  invitedBy: string;
  roomId?: string;
}

export interface RosterMutationResult {
  seats: InstitutionalSeat[];
  invites: PlayerInvite[];
  createdInvite: PlayerInvite | null;
  bulletin: NewsArticle | null;
}

export function appointPlayerToSeat(
  seats: InstitutionalSeat[],
  invites: PlayerInvite[],
  params: AppointSeatParams
): RosterMutationResult {
  const cleanName = params.playerName.trim();
  if (!cleanName) {
    return { seats, invites, createdInvite: null, bulletin: null };
  }

  const targetSeat = seats.find((seat) => seat.id === params.seatId);
  if (!targetSeat) {
    return { seats, invites, createdInvite: null, bulletin: null };
  }

  const cleanHandle = params.playerHandle?.trim() || undefined;
  const seq = invites.length + 1;
  const code = generateInviteCode(targetSeat.id, seq);

  const nextController: SeatControllerType =
    params.mode === 'immediate' ? 'human' : 'invited';

  // Revoke any previous pending invite for this seat
  const normalizedInvites = invites.map((inv) =>
    inv.seatId === targetSeat.id && inv.status === 'pending'
      ? { ...inv, status: 'revoked' as const }
      : inv
  );

  const sharePayload = encodeInvitePayload({
    code,
    seatId: targetSeat.id,
    officeTitle: targetSeat.officeTitle,
    inviteeName: cleanName,
    invitedBy: params.invitedBy,
    roomId: params.roomId,
  });

  const newInvite: PlayerInvite = {
    id: `inv-${Date.now()}-${seq}`,
    seatId: targetSeat.id,
    officeTitle: targetSeat.officeTitle,
    inviteeName: cleanName,
    inviteeContact: cleanHandle ?? 'Convite direto no painel',
    code,
    status: params.mode === 'immediate' ? 'accepted' : 'pending',
    createdAtLabel: 'Ano 1 · Sessão ativa',
    roomId: params.roomId,
    sharePayload,
  };

  const updatedSeats = seats.map((seat) => {
    if (seat.id !== targetSeat.id) return seat;
    return {
      ...seat,
      controllerType: nextController,
      holderName: cleanName,
      holderHandle: cleanHandle,
      inviteCode: code,
      invitedBy: params.invitedBy,
      updatedAtLabel:
        params.mode === 'immediate'
          ? 'Nomeado em sessão ativa'
          : 'Aguardando aceite do convite',
    };
  });

  const bulletin: NewsArticle = attachNewsImage({
    id: `news-roster-${Date.now()}-${seq}`,
    title:
      params.mode === 'immediate'
        ? `${cleanName} assume o cargo de ${targetSeat.officeTitle}`
        : `Convite oficial expedido para ${targetSeat.officeTitle}`,
    category: targetSeat.scope === 'pais' ? 'Diplomacia' : 'Institucional',
    publishedLabel: 'Diário de Nomeações',
    sourceDesk: 'Secretaria Geral da Simulação',
    origin: 'jogador',
    actorLabel: `${params.invitedBy} · Nomeação`,
    affectedSystems: [targetSeat.institutionLabel, 'Jogadores e Cargos'],
    impacts: [
      {
        label: targetSeat.officeTitle.split(' ')[0],
        delta: params.mode === 'immediate' ? 'Jogador Real ativo' : 'Convite enviado',
        tone: params.mode === 'immediate' ? 'positive' : 'neutral',
      },
    ],
    summary:
      params.mode === 'immediate'
        ? `Substituição concluída: ${cleanName} passa a responder pelo posto anteriormente operado por ${targetSeat.aiDefaultName} (IA).`
        : `${params.invitedBy} convidou ${cleanName} (código ${code}) para assumir ${targetSeat.officeTitle}. A IA mantém a gestão interina até a posse.`,
    body:
      params.mode === 'immediate'
        ? `A nomeação de ${cleanName} para ${targetSeat.officeTitle} (${targetSeat.institutionLabel}) substitui a condução autônoma de ${targetSeat.aiDefaultName}. O posto já aparece atualizado em todas as telas institucionais.`
        : `Convite registrado sob o código ${code}. Enquanto o jogador convidado não confirmar entrada na sala, a inteligência artificial (${targetSeat.aiDefaultName}) preserva a continuidade administrativa do cargo.`,
  });

  return {
    seats: updatedSeats,
    invites: [newInvite, ...normalizedInvites],
    createdInvite: newInvite,
    bulletin,
  };
}

export function acceptInviteForSeat(
  seats: InstitutionalSeat[],
  invites: PlayerInvite[],
  inviteId: string
): RosterMutationResult {
  const targetInvite = invites.find((inv) => inv.id === inviteId);
  if (!targetInvite || targetInvite.status !== 'pending') {
    return { seats, invites, createdInvite: null, bulletin: null };
  }

  const targetSeat = seats.find((s) => s.id === targetInvite.seatId);
  if (!targetSeat) {
    return { seats, invites, createdInvite: null, bulletin: null };
  }

  const updatedInvites = invites.map((inv) =>
    inv.id === inviteId ? { ...inv, status: 'accepted' as const } : inv
  );

  const updatedSeats = seats.map((seat) => {
    if (seat.id !== targetInvite.seatId) return seat;
    return {
      ...seat,
      controllerType: 'human' as const,
      holderName: targetInvite.inviteeName,
      updatedAtLabel: 'Posse confirmada pelo jogador',
    };
  });

  const bulletin: NewsArticle = attachNewsImage({
    id: `news-accept-${Date.now()}`,
    title: `${targetInvite.inviteeName} confirma posse em ${targetSeat.officeTitle}`,
    category: targetSeat.scope === 'pais' ? 'Diplomacia' : 'Institucional',
    publishedLabel: 'Posse Confirmada',
    sourceDesk: 'Secretaria Geral da Simulação',
    origin: 'jogador',
    actorLabel: `${targetInvite.inviteeName} · Posse`,
    affectedSystems: [targetSeat.institutionLabel, 'Jogadores e Cargos'],
    impacts: [
      { label: 'Controle do Cargo', delta: 'Jogador Real', tone: 'positive' },
    ],
    summary: `O jogador real ${targetInvite.inviteeName} aceitou o convite ${targetInvite.code} e substituiu o agente de IA no posto.`,
    body: `Com a posse confirmada, ${targetSeat.officeTitle} passa a ser operado diretamente por jogador vivo na sessão atual.`,
  });

  return {
    seats: updatedSeats,
    invites: updatedInvites,
    createdInvite: { ...targetInvite, status: 'accepted' },
    bulletin,
  };
}

export function acceptInviteByCode(
  seats: InstitutionalSeat[],
  invites: PlayerInvite[],
  code: string
): RosterMutationResult {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { seats, invites, createdInvite: null, bulletin: null };
  }
  const match = invites.find(
    (inv) => inv.code.toUpperCase() === normalized && inv.status === 'pending'
  );
  if (!match) {
    return { seats, invites, createdInvite: null, bulletin: null };
  }
  return acceptInviteForSeat(seats, invites, match.id);
}

export function revertSeatToAi(
  seats: InstitutionalSeat[],
  invites: PlayerInvite[],
  seatId: string
): RosterMutationResult {
  const targetSeat = seats.find((seat) => seat.id === seatId);
  if (!targetSeat || targetSeat.controllerType === 'ai') {
    return { seats, invites, createdInvite: null, bulletin: null };
  }

  const updatedInvites = invites.map((inv) =>
    inv.seatId === seatId && inv.status === 'pending'
      ? { ...inv, status: 'revoked' as const }
      : inv
  );

  const updatedSeats = seats.map((seat) => {
    if (seat.id !== seatId) return seat;
    return {
      ...seat,
      controllerType: 'ai' as const,
      holderName: seat.aiDefaultName,
      holderHandle: undefined,
      inviteCode: undefined,
      invitedBy: undefined,
      updatedAtLabel: 'Gestão interina pela IA',
    };
  });

  const bulletin: NewsArticle = attachNewsImage({
    id: `news-ai-${Date.now()}`,
    title: `${targetSeat.officeTitle} retorna à gestão do Agente de IA`,
    category: targetSeat.scope === 'pais' ? 'Diplomacia' : 'Institucional',
    publishedLabel: 'Interinidade IA',
    sourceDesk: 'Secretaria Geral da Simulação',
    origin: 'ia',
    actorLabel: `${targetSeat.aiDefaultName} · Reassumiu`,
    affectedSystems: [targetSeat.institutionLabel, 'Jogadores e Cargos'],
    impacts: [
      { label: 'Gestão Interina', delta: 'IA ativada', tone: 'neutral' },
    ],
    summary: `O posto volta a ser conduzido automaticamente por ${targetSeat.aiDefaultName} até a entrada de novo jogador convidado.`,
    body: `Sem titular humano ativo no momento, o sistema restabeleceu o perfil ${targetSeat.aiProfileTitle} para garantir continuidade institucional.`,
  });

  return {
    seats: updatedSeats,
    invites: updatedInvites,
    createdInvite: null,
    bulletin,
  };
}
