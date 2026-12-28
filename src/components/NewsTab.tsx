import { useEffect, useState } from 'react';
import { Newspaper, Clock, ArrowUpRight } from 'lucide-react';
import type { Lang, NewsArticleItem } from '../types/match';
import newsVarImg from '../assets/images/news_var_tech_1797927302916.jpg';
import newsChampionsImg from '../assets/images/news_champions_night_1797927301731.jpg';
import newsTransferImg from '../assets/images/news_transfer_stadium_1797927300621.jpg';

const NEWS_IMAGES: Record<string, string> = {
  var_tech: newsVarImg,
  champions_night: newsChampionsImg,
  transfer_stadium: newsTransferImg,
};

interface NewsTabProps {
  lang: Lang;
}

export function NewsTab({ lang }: NewsTabProps) {
  const isEn = lang === 'en';
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/news')
      .then((res) => res.json())
      .then((data: { articles?: NewsArticleItem[] }) => {
        if (active && Array.isArray(data.articles)) {
          setArticles(data.articles);
        }
      })
      .catch(() => {
        // leave empty on failure
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ['Tümü', ...Array.from(new Set(articles.map((a) => a.category)))];
  const filtered =
    selectedCategory === 'Tümü'
      ? articles
      : articles.filter((a) => a.category === selectedCategory);

  const lead = filtered[0];
  const rest = filtered.slice(1);

  return (
    <section className="max-w-6xl mx-auto space-y-4">
      <div
        className="rounded-2xl border p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-red-600 dark:text-red-500 mb-1">
            <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Football World Updates' : 'Futbol Dünyasından Yenilikler'}</span>
          </div>
          <h1
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {isEn ? 'Latest Football News' : 'Haberler & Gelişmeler'}
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {isEn
              ? 'Rule changes, VAR technology, European cup formats, transfer gündemi, and tactical shifts across world football.'
              : 'Kural yenilikleri, yarı otomatik ofsayt teknolojileri, Avrupa kupaları, transfer gündemi ve futbol dünyasında yaşanan son gelişmeler.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-brand)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent-brand)' : 'var(--border-hairline)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-64 rounded-2xl animate-pulse"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {lead && (
            <article
              className="rounded-2xl border overflow-hidden grid grid-cols-1 lg:grid-cols-2"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="relative h-56 lg:h-full min-h-[240px] bg-slate-900 overflow-hidden">
                <img
                  src={NEWS_IMAGES[lead.imageKey ?? 'var_tech'] ?? newsVarImg}
                  alt={lead.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-red-600 dark:text-red-400">
                      {lead.category}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {lead.dateLabel}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: 'var(--text-muted)' }}>{lead.source}</span>
                  </div>
                  <h2
                    className="font-display text-2xl sm:text-3xl font-extrabold leading-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {lead.title}
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {lead.summary}
                  </p>
                  {lead.highlights.length > 0 && (
                    <ul className="space-y-1.5 pt-2">
                      {lead.highlights.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-xs flex items-start gap-2"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </article>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rest.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border overflow-hidden flex flex-col"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {item.imageKey && NEWS_IMAGES[item.imageKey] && (
                  <div className="h-44 overflow-hidden bg-slate-900">
                    <img
                      src={NEWS_IMAGES[item.imageKey]}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 sm:p-5 flex-1 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-extrabold text-red-600 dark:text-red-400">
                      {item.category}
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: 'var(--text-muted)' }}>{item.dateLabel}</span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span style={{ color: 'var(--text-muted)' }}>{item.source}</span>
                  </div>
                  <h3
                    className="font-display text-xl font-extrabold leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed flex-1" style={{ color: 'var(--text-secondary)' }}>
                    {item.summary}
                  </p>
                  {item.highlights.length > 0 && (
                    <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
                      {item.highlights.map((h, i) => (
                        <div key={i} className="text-[11px] flex items-start gap-1.5" style={{ color: 'var(--text-muted)' }}>
                          <span className="text-red-500 font-bold">•</span>
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
