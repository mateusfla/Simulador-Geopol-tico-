import { useState } from 'react';
import { ChevronRight, Newspaper } from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import type { GovernmentIndex, NewsArticle } from '../types/simulation';
import { gameAudio } from '../utils/gameAudio';
import { resolveNewsImage } from '../utils/newsImageHelper';
import { AnimatedRadialGauge } from './charts/AnimatedGameCharts';

const gridContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.03,
    },
  },
};

const cardItemVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
  },
};

export function GovernmentIndicesGrid({
  indices,
  title = 'Índices do Governo',
}: {
  indices: GovernmentIndex[];
  title?: string;
}) {
  return (
    <section aria-label={title}>
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-[#0A1E3D]">{title}</h2>
        <span className="font-mono text-[11px] font-semibold text-slate-500">
          DADOS DEMONSTRATIVOS
        </span>
      </div>

      <motion.div
        variants={gridContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {indices.map((idx) => (
          <motion.article
            key={idx.id}
            variants={cardItemVariants}
            whileHover={{ y: -2 }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs transition-shadow hover:shadow-sm"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500 truncate">{idx.label}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-xl font-bold tabular-nums text-[#0A1E3D]">
                  {idx.valuePercent}%
                </span>
                <span className="font-mono text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  {idx.delta}
                </span>
              </div>
            </div>
            <AnimatedRadialGauge
              percent={idx.valuePercent}
              color={idx.color}
              sizeClass="h-12 w-12"
            />
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}

function FeaturedThumb({ article }: { article: NewsArticle }) {
  const [failed, setFailed] = useState(false);
  const { src, alt } = resolveNewsImage(article);

  return (
    <div className="relative mb-3 aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#0A1E3D]">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-200">
          <Newspaper className="h-5 w-5 text-amber-300" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function FeaturedNewsDeck({
  articles,
  onOpenNews,
  limit = 3,
}: {
  articles: NewsArticle[];
  onOpenNews: () => void;
  limit?: number;
}) {
  const featured = articles.slice(0, limit);

  return (
    <section aria-label="Notícias em destaque">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Newspaper className="h-4 w-4 text-[#0A1E3D]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0A1E3D]">Notícias em Destaque</h2>
        </div>

        <button
          type="button"
          onClick={() => {
            gameAudio.playClick();
            onOpenNews();
          }}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#0A1E3D] transition-colors hover:bg-slate-200/70 whitespace-nowrap"
        >
          <span>Todas ({articles.length})</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <motion.div
        variants={gridContainerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {featured.map((article) => (
          <motion.button
            key={article.id}
            type="button"
            variants={cardItemVariants}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              gameAudio.playClick();
              onOpenNews();
            }}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-colors hover:border-[#0A1E3D]/40 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-[#0A1E3D]"
          >
            <div className="w-full">
              <FeaturedThumb article={article} />
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="font-bold text-[#0A1E3D]">{article.category}</span>
                <span aria-hidden="true">·</span>
                <span>{article.publishedLabel}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-bold leading-snug text-slate-900 line-clamp-2">
                {article.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 line-clamp-2">
                {article.summary}
              </p>
              {article.impacts && article.impacts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {article.impacts.slice(0, 2).map((imp, idx) => (
                    <span
                      key={`${imp.label}-${idx}`}
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        imp.tone === 'positive'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : imp.tone === 'negative'
                          ? 'border-rose-200 bg-rose-50 text-rose-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {imp.label}: {imp.delta}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-2 text-[11px] font-semibold text-[#0A1E3D]">
              <span className="truncate text-slate-500">
                {article.actorLabel ?? article.sourceDesk}
              </span>
              <span className="ml-2 shrink-0">Ler →</span>
            </div>
          </motion.button>
        ))}
      </motion.div>
    </section>
  );
}
