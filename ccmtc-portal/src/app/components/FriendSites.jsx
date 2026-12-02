'use client';
import { useState } from 'react';
import { FRIEND_CATEGORIES, FRIEND_SITES, categoryOf, hostOf, interleaveByCategory } from '@/config/friendSites.mjs';

const COLLAPSE_AFTER = 6;

export default function FriendSites() {
  const [active, setActive] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const usedCats = FRIEND_CATEGORIES.filter(c => FRIEND_SITES.some(s => s.category === c.key));
  const sites = active === 'all' ? interleaveByCategory(FRIEND_SITES) : FRIEND_SITES.filter(s => s.category === active);
  // 「全部」站數多時先收合，只露出前兩排；選單一分類時不收合。
  const collapsible = active === 'all' && sites.length > COLLAPSE_AFTER;
  const collapsed = collapsible && !expanded;

  return (
    <section id="links" className="section animate-up">
      <div className="section-header">
        <div className="section-tag">GOOD SITES</div>
        <h2 className="section-title">好站分享</h2>
        <p className="section-desc">中心老師推薦的教學網站與線上工具，點卡片即可前往</p>
      </div>

      <div className="friend-filter" role="tablist" aria-label="好站分類">
        <button
          type="button"
          role="tab"
          aria-selected={active === 'all'}
          className={`friend-chip${active === 'all' ? ' active' : ''}`}
          onClick={() => setActive('all')}
        >
          全部 <span className="friend-chip-count">{FRIEND_SITES.length}</span>
        </button>
        {usedCats.map(c => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={active === c.key}
            className={`friend-chip${active === c.key ? ' active' : ''}`}
            onClick={() => setActive(c.key)}
          >
            {c.icon} {c.label}
            <span className="friend-chip-count">{FRIEND_SITES.filter(s => s.category === c.key).length}</span>
          </button>
        ))}
      </div>

      <div
        className={`friend-grid-wrap${collapsed ? ' collapsed' : ''}`}
        onFocus={() => collapsed && setExpanded(true)}
      >
      <div className="friend-grid">
        {sites.map(s => {
          const cat = categoryOf(s.category);
          return (
            <a
              key={s.url}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`friend-card cat-${s.category}`}
            >
              <div className="friend-card-head">
                <div className="friend-icon" aria-hidden="true">{s.icon}</div>
                <div className="friend-head-text">
                  <div className="friend-name">{s.name}</div>
                  <div className="friend-by">{s.by}</div>
                </div>
              </div>
              <p className="friend-desc">{s.desc}</p>
              <div className="friend-tags">
                <span className="friend-cat">{cat.icon} {cat.label}</span>
                {s.tags.map(t => <span key={t} className="friend-tag">#{t}</span>)}
              </div>
              <div className="friend-foot">
                <span className="friend-host">{hostOf(s.url)}</span>
                <span className="friend-go">前往網站 <span className="friend-arrow">↗</span></span>
              </div>
            </a>
          );
        })}
      </div>
      </div>

      {collapsible && (
        <div className="friend-more">
          <button
            type="button"
            className="friend-more-btn"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded) document.getElementById('links')?.scrollIntoView({ behavior: 'smooth' });
              setExpanded(v => !v);
            }}
          >
            {expanded ? '收合 ▲' : `展開全部 ${sites.length} 個好站 ▼`}
          </button>
        </div>
      )}
    </section>
  );
}
