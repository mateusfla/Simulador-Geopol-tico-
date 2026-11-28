import type { NationSnapshot, NewsArticle, NewsCategory } from '../types/simulation';

export function formatCurrencyBrl(billions: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(billions) + ' bi';
}

export function formatPercentBr(value: number, decimals = 2): string {
  return (
    new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value) + '%'
  );
}

export function formatPopulationMillions(millions: number): string {
  return (
    new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(millions) + ' mi'
  );
}

export function calculateFiscalBalance(revenueBillions: number, expenditureBillions: number): {
  balanceBillions: number;
  statusLabel: 'Superávit' | 'Equilíbrio' | 'Déficit';
} {
  const diff = Number((revenueBillions - expenditureBillions).toFixed(2));
  if (diff > 0) {
    return { balanceBillions: diff, statusLabel: 'Superávit' };
  }
  if (diff < 0) {
    return { balanceBillions: diff, statusLabel: 'Déficit' };
  }
  return { balanceBillions: 0, statusLabel: 'Equilíbrio' };
}

export function filterCountries(
  countries: NationSnapshot[],
  query: string,
  subregion: string = 'Todas'
): NationSnapshot[] {
  const normalizedQuery = query.trim().toLowerCase();
  return countries.filter((country) => {
    const matchesSubregion = subregion === 'Todas' || country.subregion === subregion;
    if (!matchesSubregion) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      country.name.toLowerCase().includes(normalizedQuery) ||
      country.capital.toLowerCase().includes(normalizedQuery) ||
      country.fictionalLeader.toLowerCase().includes(normalizedQuery) ||
      country.governmentType.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function filterNewsByCategory(
  articles: NewsArticle[],
  category: NewsCategory | 'Todas'
): NewsArticle[] {
  if (category === 'Todas') {
    return articles;
  }
  return articles.filter((article) => article.category === category);
}

export function getRegionalGdpTotal(countries: NationSnapshot[]): number {
  const total = countries.reduce((acc, item) => acc + item.gdpBillionsUsd, 0);
  return Number(total.toFixed(1));
}

export interface NormalizedChartPoint {
  x: number;
  y: number;
  period: string;
  value: number;
  formatted: string;
}

export function computeChartCoordinates(
  points: Array<{ period: string; value: number; formatted: string }>,
  width: number,
  height: number,
  paddingX = 8,
  paddingY = 8
): NormalizedChartPoint[] {
  if (points.length === 0) {
    return [];
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min === 0 ? 1 : max - min;
  const usableWidth = Math.max(1, width - paddingX * 2);
  const usableHeight = Math.max(1, height - paddingY * 2);

  return points.map((point, index) => {
    const xRatio = points.length === 1 ? 0.5 : index / (points.length - 1);
    const yRatio = (point.value - min) / range;
    return {
      x: Number((paddingX + xRatio * usableWidth).toFixed(2)),
      y: Number((height - paddingY - yRatio * usableHeight).toFixed(2)),
      period: point.period,
      value: point.value,
      formatted: point.formatted,
    };
  });
}

export function buildSmoothSvgPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  return coords
    .map((pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `L ${pt.x} ${pt.y}`))
    .join(' ');
}

export function buildCubicSplinePath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  if (coords.length === 2) {
    return `M ${coords[0].x} ${coords[0].y} L ${coords[1].x} ${coords[1].y}`;
  }

  let d = `M ${coords[0].x} ${coords[0].y}`;
  const tension = 0.2;

  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] ?? coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] ?? p2;

    const cp1x = Number((p1.x + (p2.x - p0.x) * tension).toFixed(2));
    const cp1y = Number((p1.y + (p2.y - p0.y) * tension).toFixed(2));
    const cp2x = Number((p2.x - (p3.x - p1.x) * tension).toFixed(2));
    const cp2y = Number((p2.y - (p3.y - p1.y) * tension).toFixed(2));

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return d;
}

export function filterHistoryByRange<T>(series: T[], range: 'cycle' | 'all'): T[] {
  if (range === 'all' || series.length <= 6) {
    return series;
  }
  return series.slice(-6);
}

export function appendHistoryPoint<T>(series: T[], point: T): T[] {
  return [...series, point];
}
