import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import type { InstitutionalSeat, NationSnapshot } from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import { formatPercentBr, formatPopulationMillions } from '../../utils/simulationHelpers';
import { GameScenarioBanner } from '../GameScenarioBanner';
import { SeatControllerBadge } from '../SeatStatusTag';

interface SouthAmericaMapViewProps {
  countries: NationSnapshot[];
  selectedCountryId: string;
  onSelectCountry: (countryId: string) => void;
  seats?: InstitutionalSeat[];
  onManageSeat?: (seatId: string) => void;
}

type MapLayerMode = 'politico' | 'economico';

interface CountrySvgShape {
  id: string;
  name: string;
  path: string;
  labelX: number;
  labelY: number;
  capitalX: number;
  capitalY: number;
}

const SOUTH_AMERICA_SHAPES: CountrySvgShape[] = [
  {
    id: 'colombia',
    name: 'Colômbia',
    path: 'M100,36 L146,32 L152,66 L144,102 L118,104 L94,74 Z',
    labelX: 122,
    labelY: 70,
    capitalX: 126,
    capitalY: 82,
  },
  {
    id: 'venezuela',
    name: 'Venezuela',
    path: 'M146,32 L212,42 L220,76 L196,94 L152,66 Z',
    labelX: 180,
    labelY: 63,
    capitalX: 182,
    capitalY: 48,
  },
  {
    id: 'guiana',
    name: 'Guiana',
    path: 'M212,42 L242,48 L244,86 L220,92 L220,76 Z',
    labelX: 230,
    labelY: 68,
    capitalX: 229,
    capitalY: 54,
  },
  {
    id: 'suriname',
    name: 'Suriname',
    path: 'M242,48 L278,56 L274,90 L244,86 Z',
    labelX: 259,
    labelY: 73,
    capitalX: 258,
    capitalY: 58,
  },
  {
    id: 'equador',
    name: 'Equador',
    path: 'M72,94 L108,92 L114,122 L78,128 Z',
    labelX: 93,
    labelY: 112,
    capitalX: 94,
    capitalY: 102,
  },
  {
    id: 'peru',
    name: 'Peru',
    path: 'M78,128 L114,122 L144,142 L158,196 L124,208 L92,168 Z',
    labelX: 118,
    labelY: 168,
    capitalX: 106,
    capitalY: 174,
  },
  {
    id: 'bolivia',
    name: 'Bolívia',
    path: 'M158,196 L204,190 L220,234 L194,256 L160,248 Z',
    labelX: 186,
    labelY: 224,
    capitalX: 180,
    capitalY: 236,
  },
  {
    id: 'brasil',
    name: 'Brasil',
    path: 'M144,102 L196,94 L220,92 L244,86 L274,90 L300,104 L350,136 L354,186 L326,238 L286,280 L256,314 L240,294 L224,258 L220,234 L204,190 L158,196 L144,142 Z',
    labelX: 262,
    labelY: 185,
    capitalX: 266,
    capitalY: 204,
  },
  {
    id: 'paraguai',
    name: 'Paraguai',
    path: 'M192,256 L226,258 L240,294 L204,298 Z',
    labelX: 216,
    labelY: 279,
    capitalX: 212,
    capitalY: 288,
  },
  {
    id: 'uruguai',
    name: 'Uruguai',
    path: 'M240,294 L262,316 L248,346 L220,336 Z',
    labelX: 242,
    labelY: 322,
    capitalX: 238,
    capitalY: 334,
  },
  {
    id: 'chile',
    name: 'Chile',
    path: 'M130,208 L148,214 L144,296 L138,386 L152,442 L134,446 L118,384 L122,292 Z',
    labelX: 132,
    labelY: 332,
    capitalX: 133,
    capitalY: 306,
  },
  {
    id: 'argentina',
    name: 'Argentina',
    path: 'M148,214 L160,248 L192,256 L204,298 L220,336 L208,368 L178,412 L152,442 L138,386 L144,296 Z',
    labelX: 174,
    labelY: 344,
    capitalX: 202,
    capitalY: 336,
  },
];

function getCountryFill(
  country: NationSnapshot | undefined,
  isSelected: boolean,
  mode: MapLayerMode
): string {
  if (isSelected) {
    return '#F59E0B';
  }
  if (!country) {
    return '#1E3A5F';
  }
  if (mode === 'economico') {
    if (country.gdpBillionsUsd >= 1000) return '#38BDF8';
    if (country.gdpBillionsUsd >= 300) return '#2563EB';
    if (country.gdpBillionsUsd >= 100) return '#1D4ED8';
    return '#1E3A5F';
  }
  switch (country.subregion) {
    case 'Amazônia e Atlântico':
      return '#1D4ED8';
    case 'Cone Sul':
      return '#2563EB';
    case 'Região Andina':
      return '#1E40AF';
    case 'Guianas':
      return '#334155';
    default:
      return '#1E3A5F';
  }
}

export function SouthAmericaMapView({
  countries,
  selectedCountryId,
  onSelectCountry,
  seats = [],
  onManageSeat,
}: SouthAmericaMapViewProps) {
  const [layerMode, setLayerMode] = useState<MapLayerMode>('politico');
  const selectedCountry =
    countries.find((country) => country.id === selectedCountryId) ?? countries[0];
  const selectedShape = SOUTH_AMERICA_SHAPES.find((s) => s.id === selectedCountry?.id);
  const selectedSeat = selectedCountry
    ? selectedCountry.id === 'brasil'
      ? seats.find((s) => s.id === 'seat-presidencia')
      : seats.find((s) => s.linkedCountryId === selectedCountry.id)
    : undefined;

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="palace"
        kicker="MESA TÁTICA CONTINENTAL · DADOS DEMONSTRATIVOS"
        title="Mapa da América do Sul"
        subtitle="Explore o teatro geográfico sul-americano, alterne camadas estratégicas e inspecione cada nação."
        footerContent={
          <div role="tablist" aria-label="Modo de visualização do mapa" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={layerMode === 'politico'}
              onClick={() => {
                gameAudio.playClick();
                setLayerMode('politico');
              }}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                layerMode === 'politico'
                  ? 'bg-white text-[#07162E]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Camada Política (Sub-regiões)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={layerMode === 'economico'}
              onClick={() => {
                gameAudio.playClick();
                setLayerMode('economico');
              }}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                layerMode === 'economico'
                  ? 'bg-white text-[#07162E]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Camada Econômica (PIB)
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Tactical War-Room SVG Map */}
        <section
          aria-label="Mapa interativo da América do Sul"
          className="rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-4 text-white shadow-md sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h2 className="text-sm font-bold text-white">
              Projeção Tática Continental
            </h2>
            <span className="font-mono text-[11px] text-amber-300 whitespace-nowrap shrink-0">
              12 nações interativas
            </span>
          </div>

          <div className="mt-4 flex justify-center">
            <svg
              viewBox="0 0 400 470"
              role="img"
              aria-label="Mapa interativo tático dos países da América do Sul"
              className="h-auto w-full max-w-[400px] select-none rounded-xl"
            >
              <defs>
                <radialGradient id="oceanGlow" cx="50%" cy="45%" r="65%">
                  <stop offset="0%" stopColor="#12315E" />
                  <stop offset="100%" stopColor="#051022" />
                </radialGradient>
                <pattern id="mapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.12)"
                    strokeWidth="0.7"
                  />
                </pattern>
              </defs>

              <rect x="0" y="0" width="400" height="470" rx="12" fill="url(#oceanGlow)" />
              <rect x="0" y="0" width="400" height="470" rx="12" fill="url(#mapGrid)" />

              {SOUTH_AMERICA_SHAPES.map((shape) => {
                const countryData = countries.find((c) => c.id === shape.id);
                const isSelected = selectedCountry?.id === shape.id;
                const isSmallNation =
                  shape.id === 'guiana' ||
                  shape.id === 'suriname' ||
                  shape.id === 'paraguai' ||
                  shape.id === 'uruguai' ||
                  shape.id === 'equador';
                const fillColor = getCountryFill(countryData, isSelected, layerMode);

                return (
                  <g key={shape.id}>
                    <path
                      d={shape.path}
                      role="button"
                      tabIndex={0}
                      aria-label={`Selecionar ${shape.name}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        gameAudio.playSelect();
                        onSelectCountry(shape.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          gameAudio.playSelect();
                          onSelectCountry(shape.id);
                        }
                      }}
                      className="cursor-pointer transition-colors duration-150 hover:brightness-110 focus:outline-none"
                      fill={fillColor}
                      stroke={isSelected ? '#FFFFFF' : '#94A3B8'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <text
                      x={shape.labelX}
                      y={shape.labelY}
                      textAnchor="middle"
                      className={`pointer-events-none font-semibold ${
                        isSmallNation ? 'text-[6.5px]' : 'text-[8px]'
                      }`}
                      fill={isSelected ? '#07162E' : '#F8FAFC'}
                    >
                      {shape.name}
                    </text>
                  </g>
                );
              })}

              {/* Active Target Capital Marker on Selected Country */}
              {selectedShape && (
                <g className="pointer-events-none">
                  <circle
                    cx={selectedShape.capitalX}
                    cy={selectedShape.capitalY}
                    r="8"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    opacity="0.7"
                  >
                    <animate
                      attributeName="r"
                      values="4;11;4"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0.85;0.1;0.85"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx={selectedShape.capitalX}
                    cy={selectedShape.capitalY}
                    r="3"
                    fill="#FFFFFF"
                    stroke="#07162E"
                    strokeWidth="1"
                  />
                </g>
              )}
            </svg>
          </div>
        </section>

        {/* Selected Country Dossier + Quick Selector */}
        <aside
          aria-label="Informações do país selecionado"
          className="space-y-4 lg:col-span-5"
        >
          {selectedCountry && (
            <motion.div
              key={selectedCountry.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500">
                    ALVO SELECIONADO · DADOS DEMONSTRATIVOS
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0A1E3D]">
                    {selectedCountry.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Capital: {selectedCountry.capital} · {selectedCountry.subregion}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#0A1E3D] whitespace-nowrap shrink-0">
                  Ano {selectedCountry.simulatedYear}
                </span>
              </div>

              {selectedSeat && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <div>
                    <SeatControllerBadge type={selectedSeat.controllerType} />
                    <p className="mt-0.5 text-xs font-bold text-slate-900">
                      {selectedSeat.holderName}
                    </p>
                  </div>
                  {onManageSeat && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playClick();
                        onManageSeat(selectedSeat.id);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0A1E3D] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#132D54] whitespace-nowrap"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{selectedSeat.controllerType === 'ai' ? 'Convidar' : 'Gerir'}</span>
                    </button>
                  )}
                </div>
              )}

              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {selectedCountry.summary}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <dt className="text-slate-500">Situação</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedCountry.statusLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Titular no cargo</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedSeat?.holderName ?? selectedCountry.fictionalLeader}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">PIB estimado</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-[#0A1E3D]">
                    US$ {selectedCountry.gdpBillionsUsd} bi
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">População</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-slate-900">
                    {formatPopulationMillions(selectedCountry.populationMillions)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Inflação anual</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-slate-900">
                    {formatPercentBr(selectedCountry.inflationRate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Taxa de juros</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-slate-900">
                    {formatPercentBr(selectedCountry.interestRate)}
                  </dd>
                </div>
              </dl>
            </motion.div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-bold text-[#0A1E3D]">Atalho tático por nação</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {countries.map((country) => {
                const isSelected = selectedCountry?.id === country.id;
                return (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playSelect();
                      onSelectCountry(country.id);
                    }}
                    className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#0A1E3D] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {country.name}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
