import {
  Building2,
  Compass,
  Factory,
  Globe2,
  Landmark,
  LayoutDashboard,
  Map,
  Newspaper,
  Scale,
  ScrollText,
  TrendingUp,
  UserCircle2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PageId } from '../types/simulation';

export interface NavItem {
  id: PageId;
  label: string;
  section: 'Visão Geral' | 'Instituições' | 'Economia e Sociedade' | 'Região e Conta';
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'panorama',
    label: 'Panorama Nacional',
    section: 'Visão Geral',
    icon: LayoutDashboard,
  },
  {
    id: 'jogadores',
    label: 'Jogadores e Cargos',
    section: 'Visão Geral',
    icon: UserPlus,
  },
  {
    id: 'presidencia',
    label: 'Presidência',
    section: 'Instituições',
    icon: Compass,
  },
  {
    id: 'congresso',
    label: 'Congresso Nacional',
    section: 'Instituições',
    icon: ScrollText,
  },
  {
    id: 'judiciario',
    label: 'Poder Judiciário',
    section: 'Instituições',
    icon: Scale,
  },
  {
    id: 'banco-central',
    label: 'Banco Central',
    section: 'Instituições',
    icon: Landmark,
  },
  {
    id: 'tesouro',
    label: 'Tesouro Nacional',
    section: 'Instituições',
    icon: Building2,
  },
  {
    id: 'economia',
    label: 'Economia',
    section: 'Economia e Sociedade',
    icon: TrendingUp,
  },
  {
    id: 'empresas',
    label: 'Empresas',
    section: 'Economia e Sociedade',
    icon: Factory,
  },
  {
    id: 'sociedade',
    label: 'Sociedade',
    section: 'Economia e Sociedade',
    icon: Users,
  },
  {
    id: 'noticias',
    label: 'Notícias',
    section: 'Região e Conta',
    icon: Newspaper,
  },
  {
    id: 'paises',
    label: 'Países',
    section: 'Região e Conta',
    icon: Globe2,
  },
  {
    id: 'mapa',
    label: 'Mapa da América do Sul',
    section: 'Região e Conta',
    icon: Map,
  },
  {
    id: 'perfil',
    label: 'Perfil do jogador',
    section: 'Região e Conta',
    icon: UserCircle2,
  },
];
