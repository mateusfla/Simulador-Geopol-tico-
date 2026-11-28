import { useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import type { InstitutionalSeat, NationSnapshot } from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import {
  filterCountries,
  formatPercentBr,
  formatPopulationMillions,
  getRegionalGdpTotal,
} from '../../utils/simulationHelpers';
import { GameScenarioBanner } from '../GameScenarioBanner';
import { SeatControllerBadge } from '../SeatStatusTag';

interface CountriesViewProps {
  countries: NationSnapshot[];
  selectedCountryId: string;
  onSelectCountry: (countryId: string) => void;
  seats?: InstitutionalSeat[];
  onManageSeat?: (seatId: string) => void;
}

const SUBREGIONS = [
  'Todas',
  'Amazônia e Atlântico',
  'Cone Sul',
  'Região Andina',
  'Guianas',
];

export function CountriesView({
  countries,
  selectedCountryId,
  onSelectCountry,
  seats = [],
  onManageSeat,
}: CountriesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subregion, setSubregion] = useState('Todas');

  const getCountrySeat = (countryId: string) =>
    countryId === 'brasil'
      ? seats.find((s) => s.id === 'seat-presidencia')
      : seats.find((s) => s.linkedCountryId === countryId);

  const filtered = filterCountries(countries, searchQuery, subregion);
  const selectedCountry =
    countries.find((c) => c.id === selectedCountryId) ?? countries[0];
  const selectedCountrySeat = selectedCountry ? getCountrySeat(selectedCountry.id) : undefined;
  const regionalGdp = getRegionalGdpTotal(countries);

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="diplomatic"
        kicker="AMÉRICA DO SUL · GOVERNOS FICTÍCIOS"
        title="Países da América do Sul"
        subtitle="12 nações geograficamente reais com administrações e parâmetros demonstrativos para o Ano 1."
        rightContent={
          <div className="rounded-xl border border-white/15 bg-[#051022]/75 px-4 py-3 text-left sm:text-right">
            <p className="font-mono text-[11px] text-slate-300">PIB REGIONAL</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
              US$ {regionalGdp.toLocaleString('pt-BR')} bi
            </p>
          </div>
        }
        footerContent={
          <div className="flex flex-col gap-3">
            <div className="relative">
              <label htmlFor="country-search" className="sr-only">
                Buscar país, capital ou liderança
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300"
                aria-hidden="true"
              />
              <input
                id="country-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por país, capital ou governo fictício..."
                className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#051022]/80 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-amber-300 focus:outline-none"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filtrar países por sub-região"
              className="flex flex-wrap gap-1.5"
            >
              {SUBREGIONS.map((region) => {
                const isActive = subregion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      gameAudio.playClick();
                      setSubregion(region);
                    }}
                    className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      isActive
                        ? 'bg-white text-[#07162E]'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <section aria-label="Lista de países sul-americanos" className="space-y-2.5 lg:col-span-2">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
              <p className="text-sm font-medium text-slate-800">
                Nenhum país corresponde aos filtros aplicados.
              </p>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playClick();
                  setSearchQuery('');
                  setSubregion('Todas');
                }}
                className="mt-3 min-h-[40px] rounded-lg bg-[#0A1E3D] px-4 py-2 text-xs font-semibold text-white"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            filtered.map((country) => {
              const isSelected = selectedCountry?.id === country.id;
              const countrySeat = getCountrySeat(country.id);
              const leaderName = countrySeat?.holderName ?? country.fictionalLeader;

              return (
                <motion.button
                  key={country.id}
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    gameAudio.playSelect();
                    onSelectCountry(country.id);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full rounded-2xl border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-[#0A1E3D] ${
                    isSelected
                      ? 'border-[#0A1E3D] bg-white shadow-md ring-1 ring-[#0A1E3D]'
                      : 'border-slate-200 bg-white shadow-xs hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#0A1E3D]">{country.name}</h2>
                      <p className="text-xs text-slate-500">
                        Capital: {country.capital} · {country.subregion}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {countrySeat && <SeatControllerBadge type={countrySeat.controllerType} />}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <span className="text-slate-500">Titular no cargo</span>
                      <p className="mt-0.5 font-semibold text-slate-900 truncate">
                        {leaderName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">População</span>
                      <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                        {formatPopulationMillions(country.populationMillions)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">PIB nominal</span>
                      <p className="mt-0.5 font-mono font-bold tabular-nums text-[#0A1E3D]">
                        US$ {country.gdpBillionsUsd} bi
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })
          )}
        </section>

        {selectedCountry && (
          <motion.aside
            key={selectedCountry.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            aria-label={`Detalhes de ${selectedCountry.name}`}
            className="rounded-2xl border border-[#1E3A5F] bg-[#07162E] p-5 text-white shadow-md lg:sticky lg:top-20"
          >
            <p className="font-mono text-[11px] font-medium tracking-wider text-amber-300">
              FICHA DIPLOMÁTICA · DADOS DEMONSTRATIVOS
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">{selectedCountry.name}</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {selectedCountry.governmentType}
            </p>

            {selectedCountrySeat && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#051022]/80 px-3 py-2.5">
                <div>
                  <SeatControllerBadge type={selectedCountrySeat.controllerType} inverted />
                  <p className="mt-0.5 text-xs font-bold text-white">
                    {selectedCountrySeat.holderName}
                  </p>
                </div>
                {onManageSeat && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      onManageSeat(selectedCountrySeat.id);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#07162E] transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{selectedCountrySeat.controllerType === 'ai' ? 'Convidar jogador' : 'Gerir'}</span>
                  </button>
                )}
              </div>
            )}

            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              {selectedCountry.summary}
            </p>

            <dl className="mt-4 space-y-2.5 border-t border-white/15 pt-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Titular atual</dt>
                <dd className="font-semibold text-white text-right">
                  {selectedCountrySeat?.holderName ?? selectedCountry.fictionalLeader}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Coalizão</dt>
                <dd className="font-medium text-slate-200 text-right">
                  {selectedCountry.rulingCoalition}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Moeda</dt>
                <dd className="font-medium text-slate-200 text-right">
                  {selectedCountry.currencyName} ({selectedCountry.currencyCode})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Inflação anual</dt>
                <dd className="font-mono font-bold tabular-nums text-amber-300">
                  {formatPercentBr(selectedCountry.inflationRate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Taxa de juros</dt>
                <dd className="font-mono font-bold tabular-nums text-white">
                  {formatPercentBr(selectedCountry.interestRate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Dívida / PIB</dt>
                <dd className="font-mono font-bold tabular-nums text-white">
                  {formatPercentBr(selectedCountry.publicDebtPercentGdp)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Relação diplomática</dt>
                <dd className="font-semibold text-emerald-300">
                  {selectedCountry.diplomaticStanding}
                </dd>
              </div>
            </dl>
          </motion.aside>
        )}
      </div>
    </div>
  );
}
