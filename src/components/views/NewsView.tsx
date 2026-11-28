import { useState } from 'react';
import { ChevronDown, ChevronUp, Newspaper } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { NewsArticle, NewsCategory, NewsOrigin } from '../../types/simulation';
import { gameAudio } from '../../utils/gameAudio';
import { resolveNewsImage } from '../../utils/newsImageHelper';
import { filterNewsByCategory } from '../../utils/simulationHelpers';
import { GameScenarioBanner } from '../GameScenarioBanner';

interface NewsViewProps {
  articles: NewsArticle[];
}

const CATEGORIES: Array<NewsCategory | 'Todas'> = [
  'Todas',
  'Institucional',
  'Economia',
  'Diplomacia',
  'Sociedade',
];

const ORIGIN_FILTERS: Array<{ id: NewsOrigin | 'all'; label: string }> = [
  { id: 'all', label: 'Todas as origens' },
  { id: 'presidencia', label: 'Presidência' },
  { id: 'ia', label: 'Reações da IA' },
  { id: 'jogador', label: 'Jogadores' },
];

function getOriginText(origin?: NewsOrigin): string {
  switch (origin) {
    case 'presidencia':
      return 'Ato Presidencial';
    case 'ia':
      return 'Reação Automática IA';
    case 'jogador':
      return 'Ação de Jogador';
    default:
      return 'Boletim Nacional';
  }
}

function NewsCardThumbnail({ article }: { article: NewsArticle }) {
  const [failed, setFailed] = useState(false);
  const { src, alt } = resolveNewsImage(article);

  return (
    <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-[#07162E] to-[#132D54] md:w-56">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-slate-200">
          <Newspaper className="h-7 w-7 text-amber-300" aria-hidden="true" />
          <span className="text-xs font-semibold">{article.category}</span>
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#07162E]/80 to-transparent"
      />
      <span className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 truncate font-mono text-[10px] font-semibold text-amber-200">
        {getOriginText(article.origin)}
      </span>
    </div>
  );
}

export function NewsView({ articles }: NewsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | 'Todas'>('Todas');
  const [selectedOrigin, setSelectedOrigin] = useState<NewsOrigin | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(articles[0]?.id ?? null);

  const byCategory = filterNewsByCategory(articles, selectedCategory);
  const filtered =
    selectedOrigin === 'all'
      ? byCategory
      : byCategory.filter((article) => (article.origin ?? 'sistema') === selectedOrigin);

  const aiCount = articles.filter((a) => a.origin === 'ia').length;
  const consequenceCount = articles.filter((a) => (a.impacts?.length ?? 0) > 0).length;

  return (
    <div className="space-y-6">
      <GameScenarioBanner
        scene="diplomatic"
        kicker="IMPRENSA E REPERCUSSÃO · CONSEQUÊNCIAS AO VIVO"
        title="Notícias Sul-Americanas"
        subtitle="Cada decisão da Presidência, nomeação de jogador ou reação automática das IAs gera boletim ilustrado com impactos mensuráveis."
        rightContent={
          <div className="font-mono text-xs tabular-nums text-slate-200">
            <span>{articles.length} edições</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-400">
              ·
            </span>
            <span className="text-amber-300">{aiCount} reações da IA</span>
            <span aria-hidden="true" className="mx-1.5 text-slate-400">
              ·
            </span>
            <span>{consequenceCount} com impacto</span>
          </div>
        }
        footerContent={
          <div className="space-y-2.5">
            <div
              role="tablist"
              aria-label="Filtrar notícias por editoria"
              className="flex flex-wrap gap-1.5"
            >
              {CATEGORIES.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      gameAudio.playClick();
                      setSelectedCategory(category);
                    }}
                    className={`relative min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      isActive
                        ? 'bg-white text-[#07162E]'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div
              role="tablist"
              aria-label="Filtrar notícias por origem"
              className="flex flex-wrap gap-1.5 border-t border-white/15 pt-2.5"
            >
              {ORIGIN_FILTERS.map((origin) => {
                const isActive = selectedOrigin === origin.id;
                return (
                  <button
                    key={origin.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      gameAudio.playClick();
                      setSelectedOrigin(origin.id);
                    }}
                    className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-amber-300 text-[#07162E]'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {origin.label}
                  </button>
                );
              })}
            </div>
          </div>
        }
      />

      <section aria-label="Lista de notícias" className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
            <p className="text-sm font-medium text-slate-800">
              Nenhuma notícia encontrada para os filtros selecionados.
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playClick();
                setSelectedCategory('Todas');
                setSelectedOrigin('all');
              }}
              className="mt-3 min-h-[40px] rounded-lg bg-[#0A1E3D] px-4 py-2 text-xs font-semibold text-white"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          filtered.map((article) => {
            const isExpanded = expandedId === article.id;
            return (
              <motion.article
                key={article.id}
                layout
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <NewsCardThumbnail article={article} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-bold text-[#0A1E3D]">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-700">
                        {getOriginText(article.origin)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedLabel}</span>
                      {article.actorLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">{article.actorLabel}</span>
                        </>
                      )}
                    </div>

                    <h2 className="mt-2 text-base font-bold text-[#0A1E3D] sm:text-lg">
                      {article.title}
                    </h2>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {article.summary}
                    </p>

                    {article.affectedSystems && article.affectedSystems.length > 0 && (
                      <p className="mt-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Sistemas vinculados: </span>
                        {article.affectedSystems.join(' · ')}
                      </p>
                    )}

                    {article.impacts && article.impacts.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-semibold text-slate-500">
                          Consequências:
                        </span>
                        {article.impacts.map((imp, idx) => (
                          <span
                            key={`${imp.label}-${idx}`}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                              imp.tone === 'positive'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                : imp.tone === 'negative'
                                ? 'border-rose-200 bg-rose-50 text-rose-900'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span>{imp.label}:</span>
                            <span>{imp.delta}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="mt-3 overflow-hidden border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-700"
                        >
                          {article.body}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          setExpandedId(isExpanded ? null : article.id);
                        }}
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#0A1E3D] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-[#0A1E3D]"
                      >
                        <span>{isExpanded ? 'Recolher despacho' : 'Ler despacho completo'}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                      <span className="text-[11px] text-slate-400">{article.sourceDesk}</span>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </section>
    </div>
  );
}
