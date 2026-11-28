import { useState } from 'react';
import { motion } from 'motion/react';
import {
  BRASIL_MACRO_INDICATORS,
  ECONOMIC_SECTORS,
  ENTERPRISE_RECORDS,
} from '../../data/southAmericaData';
import type { FinancialSystemState, MacroIndicator } from '../../types/simulation';
import { INITIAL_FINANCIAL_SYSTEM_STATE } from '../../utils/financialSystemEngine';
import { gameAudio } from '../../utils/gameAudio';
import {
  AnimatedDonutChart,
  AnimatedRadialGauge,
} from '../charts/AnimatedGameCharts';
import { GameScenarioBanner } from '../GameScenarioBanner';

interface EconomiaViewProps {
  financialSystem?: FinancialSystemState;
  indicators?: MacroIndicator[];
}

export function EconomiaView({
  financialSystem = INITIAL_FINANCIAL_SYSTEM_STATE,
  indicators = BRASIL_MACRO_INDICATORS,
}: EconomiaViewProps) {
  const pibInd = indicators.find((i) => i.id === 'pib');
  const inflacaoInd = indicators.find((i) => i.id === 'inflacao');
  const cambioInd = indicators.find((i) => i.id === 'cotacao-moeda');

  const tradeMetrics = [
    { label: 'Exportações (Ciclo)', value: 'US$ 338 bi', note: 'Soja, minério de ferro, petróleo e manufaturados', share: 88, color: '#10B981' },
    { label: 'Importações (Ciclo)', value: 'US$ 264 bi', note: 'Insumos industriais, bens de capital e eletrônicos', share: 69, color: '#2563EB' },
    { label: 'Saldo comercial', value: '+ US$ 74 bi', note: 'Superávit estrutural em conta de mercadorias', share: 32, color: '#F59E0B' },
  ];

  const sectorColors: Record<string, string> = {
    'sec-servicos': '#0A1E3D',
    'sec-industria': '#2563EB',
    'sec-agro': '#10B981',
  };

  const donutSegments = ECONOMIC_SECTORS.map((s) => ({
    id: s.id,
    label: s.name,
    percent: s.gdpSharePercent,
    valueLabel: `${s.gdpSharePercent.toFixed(1).replace('.', ',')}% do PIB`,
    color: sectorColors[s.id] ?? '#0A1E3D',
  }));

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="bank"
        kicker="ESTRUTURA PRODUTIVA & FINANCEIRA"
        title="Economia Nacional"
        subtitle="Visão setorial interativa, sistema financeiro ao vivo, balança comercial e fundamentos do Brasil."
        footerContent={
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-[10px] text-slate-300">PIB PROJETADO</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {pibInd?.value ?? 'R$ 10,85 tri'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">INFLAÇÃO ACUMULADA</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {inflacaoInd?.value ?? '4,50%'}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] text-slate-300">CÂMBIO COMERCIAL</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                {cambioInd?.value ?? 'R$ 5,00 / US$ 1'}
              </dd>
            </div>
          </dl>
        }
      />

      {/* Sistema Financeiro Nacional & Risco Soberano */}
      <section
        aria-label="Sistema Financeiro Nacional e Risco Soberano"
        className="rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-[#0A1E3D]">
            Sistema Financeiro Nacional &amp; Risco Soberano
          </h2>
          <span className="font-mono text-xs font-semibold text-slate-500">
            {financialSystem.lastCopomDecisionLabel}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Taxa Selic</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.selicRatePercent.toFixed(2).replace('.', ',')}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Risco-País</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.countryRiskBps} bps
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Reservas Int.</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              US$ {financialSystem.internationalReservesBillionsUsd} bi
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Crédito &amp; Liquidez</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              {financialSystem.creditExpansionIndex} / 100
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium text-slate-500">Base Monetária</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0A1E3D]">
              R$ {financialSystem.monetaryBaseBillions} bi
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Balança comercial" className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {tradeMetrics.map((metric) => (
          <article key={metric.label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500">{metric.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0A1E3D]">
              {metric.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">{metric.note}</p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${metric.share}%` }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full"
                style={{ backgroundColor: metric.color }}
              />
            </div>
          </article>
        ))}
      </section>

      <AnimatedDonutChart
        title="Participação Setorial no PIB"
        centerLabel="Total"
        centerValue="100%"
        segments={donutSegments}
      />

      <section aria-label="Tabela setorial" className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#0A1E3D]">
            Quadro Comparativo de Emprego e Produção
          </h2>
          <span className="font-mono text-xs font-semibold text-slate-500">ESTRUTURA PRODUTIVA</span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="pb-2.5 pr-4">Setor produtivo</th>
                <th className="pb-2.5 px-4 text-right">Participação no PIB</th>
                <th className="pb-2.5 px-4 text-right">Emprego</th>
                <th className="pb-2.5 pl-4">Perspectiva Ano 1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ECONOMIC_SECTORS.map((sector) => (
                <tr key={sector.id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{sector.name}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0A1E3D]">
                    {sector.gdpSharePercent.toFixed(1).replace('.', ',')}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {sector.employmentSharePercent.toFixed(1).replace('.', ',')}%
                  </td>
                  <td className="py-3 pl-4 text-xs text-slate-600">{sector.outlook}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function EmpresasView() {
  const [selectedEnterpriseId, setSelectedEnterpriseId] = useState(ENTERPRISE_RECORDS[0].id);

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="palace"
        kicker="TECIDO EMPRESARIAL · DADOS DEMONSTRATIVOS"
        title="Empresas e Corporações"
        subtitle="Principais organizações fictícias estatais, mistas e privadas que estruturam a base produtiva."
      />

      <section aria-label="Cadastro empresarial" className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {ENTERPRISE_RECORDS.map((company) => {
          const isSelected = selectedEnterpriseId === company.id;
          return (
            <motion.button
              key={company.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                gameAudio.playSelect();
                setSelectedEnterpriseId(company.id);
              }}
              aria-pressed={isSelected}
              className={`rounded-2xl border p-5 text-left transition-all ${
                isSelected
                  ? 'border-[#0A1E3D] bg-white shadow-md ring-1 ring-[#0A1E3D]'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {company.sector} · Capital {company.ownership}
                </p>
                <h2 className="mt-1 text-base font-bold text-[#0A1E3D]">{company.name}</h2>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                <div>
                  <dt className="text-slate-500">Sede</dt>
                  <dd className="mt-0.5 font-semibold text-slate-800">{company.headquarters}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Receita anual</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-[#0A1E3D]">
                    {company.revenueLabel}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Força de trabalho</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">{company.workforceLabel}</dd>
                </div>
              </dl>
            </motion.button>
          );
        })}
      </section>
    </div>
  );
}

export function SociedadeView() {
  const socialIndicators = [
    { label: 'Urbanização populacional', value: '212,6 milhões', detail: '87% residente em áreas urbanas', percent: 87, color: '#0A1E3D' },
    { label: 'Ocupação da força de trabalho', value: '92,6%', detail: 'Taxa de desocupação inicial em 7,4%', percent: 93, color: '#10B981' },
    { label: 'Escolaridade média', value: '9,8 anos', detail: 'Foco em expansão do ensino técnico', percent: 65, color: '#2563EB' },
    { label: 'Aprovação institucional inicial', value: '56%', detail: 'Expectativa favorável à reorganização nacional', percent: 56, color: '#F59E0B' },
  ];

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="congress"
        kicker="DEMOGRAFIA E COESÃO · DADOS DEMONSTRATIVOS"
        title="Sociedade e Demografia"
        subtitle="Retrato social inaugural com medidores radiais de coesão, emprego e escolaridade."
      />

      <section aria-label="Indicadores sociais" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {socialIndicators.map((item) => (
          <article key={item.label} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">{item.label}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0A1E3D]">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-600">{item.detail}</p>
            </div>
            <AnimatedRadialGauge percent={item.percent} color={item.color} />
          </article>
        ))}
      </section>
    </div>
  );
}
