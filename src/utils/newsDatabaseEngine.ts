import type {
  NewsActorVoice,
  NewsArticle,
  NewsCategory,
  NewsOrigin,
} from '../types/simulation';

export interface NewsArchiveFilter {
  category?: NewsCategory | 'Todas';
  origin?: NewsOrigin | 'all';
  storyArc?: string | 'all';
  query?: string;
}

export interface StoryArcSummary {
  arc: string;
  count: number;
  latestRef: string;
  latestTitle: string;
  latestId: string;
}

function inferStoryArc(article: NewsArticle): string {
  const haystack = `${article.title} ${article.summary} ${article.body} ${(article.affectedSystems ?? []).join(' ')}`.toLowerCase();

  if (/selic|juros|infla[cç][aã]o|c[aâ]mbio|d[oó]lar|bc|banco central|monet[aá]ria|reserva|compuls[oó]rio/.test(haystack)) {
    return 'Política Monetária & Câmbio';
  }
  if (/lei|revog|san[cç][aã]o|veto|congresso|pl\s|pec|plen[aá]rio|reforma|corte constitucional|adi/.test(haystack)) {
    return 'Leis & Reformas da República';
  }
  if (/crise|greve|desastre|esc[aâ]ndalo|emerg[eê]ncia|paralis|auditoria/.test(haystack)) {
    return 'Crises & Ordem Pública';
  }
  if (/mercosul|cone sul|andina|argentina|chile|uruguai|paraguai|col[oô]mbia|peru|diplom|bioce[aâ]nico|fronteira|bilateral/.test(haystack)) {
    return 'Corredores Sul-Americanos';
  }
  if (/ferrovia|porto|energia|infraestrutura|transmiss[aã]o|log[ií]stica|minist[eé]rio/.test(haystack)) {
    return 'Infraestrutura & Ministérios';
  }
  if (/nomea|demit|posse|convite|jogador|cargo|perfil/.test(haystack)) {
    return 'Quadro de Comando & Posse';
  }
  if (article.category === 'Economia') {
    return 'Estabilidade & Marco Fiscal';
  }
  if (article.category === 'Diplomacia') {
    return 'Corredores Sul-Americanos';
  }
  if (article.category === 'Sociedade') {
    return 'Pacto Social & Demografia';
  }
  return 'Estabilidade & Marco Fiscal';
}

function parseReferenceSequence(referenceCode?: string): number {
  if (!referenceCode) return 0;
  const match = referenceCode.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function formatReferenceCode(seq: number): string {
  return `ARQ-${String(Math.max(1, seq)).padStart(3, '0')}`;
}

function findRelatedReferences(
  article: NewsArticle,
  storyArc: string,
  archive: NewsArticle[]
): NewsArticle[] {
  const sameIdExcluded = archive.filter((item) => item.id !== article.id);
  const sameArc = sameIdExcluded.filter((item) => (item.storyArc ?? inferStoryArc(item)) === storyArc);
  if (sameArc.length > 0) {
    return sameArc.slice(0, 2);
  }
  const sameCategory = sameIdExcluded.filter((item) => item.category === article.category);
  return sameCategory.slice(0, 2);
}

function buildDefaultVoices(article: NewsArticle, storyArc: string): NewsActorVoice[] {
  if (article.actorVoices && article.actorVoices.length > 0) {
    return article.actorVoices;
  }
  const primarySpeaker = article.actorLabel?.split('·')[0].trim() || 'Porta-voz Institucional';
  const secondaryQuoteMap: Record<string, NewsActorVoice> = {
    'Política Monetária & Câmbio': {
      speaker: 'Mesa de Renda Fixa · São Paulo',
      role: 'Análise de Mercado',
      quote:
        'A leitura dos prêmios futuros acompanha o ritmo das decisões fiscais e monetárias registradas no histórico do ciclo.',
    },
    'Leis & Reformas da República': {
      speaker: 'Observatório Legislativo',
      role: 'Acompanhamento Parlamentar',
      quote:
        'A alteração no ordenamento legal recalibra o apoio das bancadas e reabre negociações nas comissões temáticas.',
    },
    'Crises & Ordem Pública': {
      speaker: 'Centro de Monitoramento Federativo',
      role: 'Defesa e Estabilidade',
      quote:
        'A velocidade de resposta do Planalto e dos ministérios envolvidos determinará se o choque permanece contido neste trimestre.',
    },
    'Corredores Sul-Americanos': {
      speaker: 'Câmara de Comércio Sul-Americana',
      role: 'Integração Regional',
      quote:
        'Os despachos de Brasília repercutem diretamente nos prazos aduaneiros e na coordenação logística com os vizinhos.',
    },
    'Infraestrutura & Ministérios': {
      speaker: 'Conselho de Concessões e Energia',
      role: 'Setor Produtivo',
      quote:
        'O direcionamento orçamentário das pastas executivas dá previsibilidade para obras estruturantes e novos leilões.',
    },
  };

  return [
    {
      speaker: primarySpeaker,
      role: article.sourceDesk,
      quote:
        'O ato consolidado hoje passa a integrar o acervo permanente de decisões da República para acompanhamento da imprensa e do Congresso.',
    },
    secondaryQuoteMap[storyArc] ?? {
      speaker: 'Instituto de Análise Republicana',
      role: 'Conjuntura Nacional',
      quote:
        'Os impactos acumulados nas séries macroeconômicas servirão de referência para as próximas rodadas de decisão.',
    },
  ];
}

function buildRichParagraphs(
  article: NewsArticle,
  storyArc: string,
  chapterNumber: number,
  relatedRefs: NewsArticle[]
): string[] {
  if (article.paragraphs && article.paragraphs.length >= 3) {
    return article.paragraphs;
  }

  const baseParagraph = article.body.trim() || article.summary.trim();
  const citedParagraph =
    relatedRefs.length > 0
      ? `No histórico do arco "${storyArc}" (Capítulo ${chapterNumber}), analistas apontam conexão direta com o registro ${
          relatedRefs[0].referenceCode ?? 'ARQ-001'
        } ("${relatedRefs[0].title}"), publicado em ${
          relatedRefs[0].publishedLabel
        }. A continuidade entre os dois episódios ajuda a explicar a trajetória recente dos indicadores e do humor institucional.`
      : `Este boletim inaugura ou consolida o arco "${storyArc}" (Capítulo ${chapterNumber}) no banco documental da imprensa nacional, estabelecendo marco de referência para futuras cobranças parlamentares e reações de mercado.`;

  const impactList =
    article.impacts && article.impacts.length > 0
      ? article.impacts.map((imp) => `${imp.label} (${imp.delta})`).join(', ')
      : 'monitoramento contínuo nos índices do governo';

  const systemsList =
    article.affectedSystems && article.affectedSystems.length > 0
      ? article.affectedSystems.join(', ')
      : 'Panorama Nacional e Gabinete Executivo';

  const thirdParagraph = `Os desdobramentos imediatos recaem sobre ${systemsList}, com reflexos diretos observados em ${impactList}. A redação de ${article.sourceDesk} seguirá atualizando o dossiê conforme novas medidas da Presidência, do Congresso ou dos agentes de IA entrem em vigor.`;

  return [baseParagraph, citedParagraph, thirdParagraph];
}

export function enrichAndLinkNewsArticle(
  article: NewsArticle,
  existingArchive: NewsArticle[]
): NewsArticle {
  const maxExistingSeq = existingArchive.reduce(
    (max, item) => Math.max(max, parseReferenceSequence(item.referenceCode)),
    existingArchive.length
  );
  const referenceCode = article.referenceCode ?? formatReferenceCode(maxExistingSeq + 1);
  const storyArc = article.storyArc ?? inferStoryArc(article);

  const existingInArc = existingArchive.filter(
    (item) => item.id !== article.id && (item.storyArc ?? inferStoryArc(item)) === storyArc
  );
  const chapterNumber = article.chapterNumber ?? existingInArc.length + 1;

  const related = findRelatedReferences(article, storyArc, existingArchive);
  const citedReferences =
    article.citedReferences && article.citedReferences.length > 0
      ? article.citedReferences
      : related.map((r) => r.referenceCode ?? formatReferenceCode(1)).filter(Boolean);

  const paragraphs = buildRichParagraphs(article, storyArc, chapterNumber, related);
  const actorVoices = buildDefaultVoices(article, storyArc);
  const subheadline =
    article.subheadline ??
    `${storyArc} · Cap. ${chapterNumber}${
      citedReferences.length > 0 ? ` · Cita ${citedReferences.join(', ')}` : ''
    }`;
  const keyTakeaways =
    article.keyTakeaways && article.keyTakeaways.length > 0
      ? article.keyTakeaways
      : [
          `Linha editorial: ${storyArc} (Capítulo ${chapterNumber})`,
          ...(article.impacts?.slice(0, 2).map((i) => `${i.label}: ${i.delta}`) ?? []),
          citedReferences.length > 0
            ? `Referência cruzada no acervo: ${citedReferences.join(', ')}`
            : 'Registro inaugural desta frente temática no arquivo.',
        ];

  return {
    ...article,
    referenceCode,
    storyArc,
    chapterNumber,
    subheadline,
    paragraphs,
    citedReferences,
    actorVoices,
    keyTakeaways,
    body: paragraphs.join('\n\n'),
  };
}

export function upgradeSeedNewsArchive(articles: NewsArticle[]): NewsArticle[] {
  // Process oldest-to-newest so chapter numbers & references increment chronologically
  const chronological = [...articles].reverse();
  const upgradedChronological: NewsArticle[] = [];

  chronological.forEach((article, idx) => {
    const withRef: NewsArticle = {
      ...article,
      referenceCode: article.referenceCode ?? formatReferenceCode(idx + 1),
    };
    const enriched = enrichAndLinkNewsArticle(withRef, upgradedChronological);
    upgradedChronological.push(enriched);
  });

  return upgradedChronological.reverse();
}

export function getStoryArcSummaries(articles: NewsArticle[]): StoryArcSummary[] {
  const map = new Map<string, StoryArcSummary>();
  for (const article of articles) {
    const arc = article.storyArc ?? inferStoryArc(article);
    const existing = map.get(arc);
    if (!existing) {
      map.set(arc, {
        arc,
        count: 1,
        latestRef: article.referenceCode ?? 'ARQ-001',
        latestTitle: article.title,
        latestId: article.id,
      });
    } else {
      existing.count += 1;
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function searchNewsArchive(
  articles: NewsArticle[],
  filter: NewsArchiveFilter
): NewsArticle[] {
  const category = filter.category ?? 'Todas';
  const origin = filter.origin ?? 'all';
  const storyArc = filter.storyArc ?? 'all';
  const q = (filter.query ?? '').trim().toLowerCase();

  return articles.filter((article) => {
    if (category !== 'Todas' && article.category !== category) return false;
    if (origin !== 'all' && (article.origin ?? 'sistema') !== origin) return false;
    const arc = article.storyArc ?? inferStoryArc(article);
    if (storyArc !== 'all' && arc !== storyArc) return false;

    if (!q) return true;
    const text = [
      article.referenceCode ?? '',
      arc,
      article.title,
      article.subheadline ?? '',
      article.summary,
      article.body,
      article.actorLabel ?? '',
      (article.citedReferences ?? []).join(' '),
      (article.affectedSystems ?? []).join(' '),
    ]
      .join(' ')
      .toLowerCase();
    return text.includes(q);
  });
}
