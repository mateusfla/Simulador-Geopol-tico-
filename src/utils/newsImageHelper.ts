import type { NewsArticle, NewsCategory, NewsOrigin } from '../types/simulation';

export const NEWS_IMAGE_CATALOG = {
  economia: '/src/assets/images/news_economia_porto_1795824880862.jpg',
  institucional: '/src/assets/images/news_institucional_brasilia_1795824881435.jpg',
  diplomacia: '/src/assets/images/news_diplomacia_cupula_1795824882328.jpg',
  sociedade: '/src/assets/images/news_sociedade_infraestrutura_1795824884055.jpg',
  iaMonetaria: '/src/assets/images/news_ia_banco_central_1795824884547.jpg',
} as const;

export function resolveNewsImage(article: {
  imageUrl?: string;
  imageAlt?: string;
  category: NewsCategory;
  origin?: NewsOrigin;
  title?: string;
  actorLabel?: string;
}): { src: string; alt: string } {
  if (article.imageUrl) {
    return {
      src: article.imageUrl,
      alt: article.imageAlt ?? `Registro editorial: ${article.title ?? article.category}`,
    };
  }

  const hint = `${article.title ?? ''} ${article.actorLabel ?? ''}`.toLowerCase();

  if (
    article.origin === 'ia' &&
    (hint.includes('banco central') ||
      hint.includes('monetári') ||
      hint.includes('juros') ||
      hint.includes('inflação') ||
      hint.includes('tesouro') ||
      hint.includes('fiscal'))
  ) {
    return {
      src: NEWS_IMAGE_CATALOG.iaMonetaria,
      alt: 'Conselho técnico e projeções econômicas em análise institucional por IA',
    };
  }

  switch (article.category) {
    case 'Economia':
      return {
        src:
          article.origin === 'ia'
            ? NEWS_IMAGE_CATALOG.iaMonetaria
            : NEWS_IMAGE_CATALOG.economia,
        alt: 'Porto exportador e centro financeiro sul-americano em operação econômica',
      };
    case 'Diplomacia':
      return {
        src: NEWS_IMAGE_CATALOG.diplomacia,
        alt: 'Mesa diplomática sul-americana com mapas de integração e corredores comerciais',
      };
    case 'Sociedade':
      return {
        src: NEWS_IMAGE_CATALOG.sociedade,
        alt: 'Infraestrutura urbana, transporte público e energia limpa na América do Sul',
      };
    default:
      return {
        src: NEWS_IMAGE_CATALOG.institucional,
        alt: 'Palácio Executivo e Congresso Nacional em Brasília durante despacho oficial',
      };
  }
}

export function attachNewsImage(article: NewsArticle): NewsArticle {
  const resolved = resolveNewsImage(article);
  return {
    ...article,
    imageUrl: resolved.src,
    imageAlt: resolved.alt,
  };
}
