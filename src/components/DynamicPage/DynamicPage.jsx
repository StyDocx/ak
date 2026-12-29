import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { fetchPublishedPageBySlug } from '../../admin/api';
import { sanitizeSafeUrl } from '../../admin/security';
import './DynamicPage.css';

export default function DynamicPage({ slug, onBackHome, onOpenEnquiry }) {
  const { data: page, isLoading } = useQuery({
    queryKey: ['public-page', slug],
    queryFn: () => fetchPublishedPageBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!page) return;
    const prevTitle = document.title;
    document.title = page.seo_title || `${page.title} | AK — THE GAMECHANGER`;

    let metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (page.seo_description) {
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', page.seo_description);
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, [page]);

  if (isLoading) {
    return (
      <section className="dyn-page">
        <div className="wrap dyn-page__container">
          <p className="dyn-page__loading">Loading page...</p>
        </div>
      </section>
    );
  }

  if (!page) {
    return (
      <section className="dyn-page">
        <div className="wrap dyn-page__container dyn-page__notfound">
          <span className="dyn-page__eyebrow">PAGE NOT FOUND</span>
          <h1 className="dyn-page__title">This page is unavailable or unpublished.</h1>
          <button type="button" className="dyn-page__cta" onClick={onBackHome}>
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </button>
        </div>
      </section>
    );
  }

  const blocks = (page.body_content || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <article className="dyn-page">
      <div className="dyn-page__hero-band">
        <div className="wrap dyn-page__container">
          <button type="button" className="dyn-page__back" onClick={onBackHome}>
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>
          <h1 className="dyn-page__title">{page.title}</h1>
          {page.subtitle && <p className="dyn-page__subtitle">{page.subtitle}</p>}
        </div>
      </div>

      <div className="wrap dyn-page__container dyn-page__body-wrap">
        {sanitizeSafeUrl(page.hero_image, { allowRelative: true }) && (
          <div className="dyn-page__cover">
            <img
              src={sanitizeSafeUrl(page.hero_image, { allowRelative: true })}
              alt={page.title}
            />
          </div>
        )}

        <div className="dyn-page__prose">
          {blocks.map((block, idx) => {
            if (block.startsWith('## ')) {
              return <h2 key={idx}>{block.slice(3)}</h2>;
            }
            if (block.startsWith('# ')) {
              return <h2 key={idx}>{block.slice(2)}</h2>;
            }
            if (block.startsWith('- ')) {
              const items = block
                .split('\n')
                .map((line) => line.replace(/^-+\s*/, '').trim())
                .filter(Boolean);
              return (
                <ul key={idx}>
                  {items.map((li, j) => (
                    <li key={j}>{li}</li>
                  ))}
                </ul>
              );
            }
            return <p key={idx}>{block}</p>;
          })}
        </div>

        <div className="dyn-page__cta-box">
          <div>
            <h3>Ready to take the next step for your business?</h3>
            <p>Connect directly with the AK — THE GAMECHANGER advisory team.</p>
          </div>
          <button
            type="button"
            className="dyn-page__cta"
            onClick={() => onOpenEnquiry?.(`Page: ${page.title}`)}
          >
            <span>Book a Call</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
