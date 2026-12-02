import { summarizeByTown } from '@/config/schoolTowns.mjs';

// 首頁「服務範圍與教學成果」（2026-12-02 服務範圍＋教學成果合併）。
// feed 為成果系統的成果列表；拿不到（null）時只顯示鄉鎮與固定統計，不列數字與照片。
export default function ServiceArea({ feed = null, resultsUrl = '/results' }) {
  const hasFeed = Array.isArray(feed);
  const { towns } = summarizeByTown(hasFeed ? feed : []);
  const visited = towns.reduce((n, t) => n + t.visitedSchools.length, 0);
  const photos = hasFeed ? feed.reduce((n, p) => n + (p.photoCount || 0), 0) : 0;
  const latest = hasFeed ? feed.filter(p => p.coverPhoto).slice(0, 4) : [];

  const stats = [
    { icon: '🏫', num: '24', label: '服務學校' },
    { icon: '👩‍🏫', num: '70+', label: '種子教師' },
    hasFeed
      ? { icon: '📋', num: String(feed.length), label: `篇教學成果・已到 ${visited} 校` }
      : { icon: '🗺️', num: '6', label: '服務鄉鎮' },
    hasFeed
      ? { icon: '📸', num: String(photos), label: '張成果照片' }
      : { icon: '📅', num: '5', label: '年服務經驗' },
  ];

  return (
    <section id="service-area" className="section animate-up">
      <div className="section-header">
        <div className="section-tag">SERVICE &amp; RESULTS</div>
        <h2 className="section-title">服務範圍與教學成果</h2>
        <p className="section-desc">深耕屏南六鄉鎮中小學，點鄉鎮看中心在當地學校的教學成果</p>
      </div>

      <div className="service-layout">
        <div className="township-grid">
          {towns.map((t) => (
            <a
              key={t.name}
              href={`${resultsUrl}?town=${encodeURIComponent(t.name)}`}
              className={`township-card${t.isCenter ? ' center' : ''}`}
              title={t.visitedSchools.length ? `已到校：${t.visitedSchools.join('、')}` : undefined}
            >
              <div className="township-name">{t.name}</div>
              <div className="township-note">{t.note}</div>
              {hasFeed && (
                <div className={`township-results${t.posts ? '' : ' empty'}`}>
                  {t.posts ? `${t.visitedSchools.length} 校・${t.posts} 篇成果 →` : '成果陸續更新中'}
                </div>
              )}
              {t.isCenter && <div className="township-center-badge">中心所在地</div>}
            </a>
          ))}
        </div>

        <div className="service-stats">
          {stats.map((s) => (
            <div key={s.label} className="service-stat-card">
              <div className="service-stat-icon">{s.icon}</div>
              <div>
                <div className="service-stat-num">{s.num}</div>
                <div className="service-stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {latest.length > 0 && (
        <div className="results-strip">
          <div className="results-strip-head">
            <h3>最新教學成果</h3>
            <a href={resultsUrl} className="news-strip-more">看全部教學成果 →</a>
          </div>
          <div className="results-strip-grid">
            {latest.map((p) => (
              <a key={p.id} href={`${resultsUrl}/post/${p.id}`} className="result-card">
                <div className="result-cover">
                  <img src={p.coverPhoto} alt={p.subject} loading="lazy" />
                  {p.photoCount > 1 && <span className="result-photo-count">📸 {p.photoCount}</span>}
                </div>
                <div className="result-body">
                  <div className="result-subject">{p.subject}</div>
                  <div className="result-meta">{p.school}・{String(p.date).slice(0, 10)}</div>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {!hasFeed && (
        <div className="courses-more">
          <a href={resultsUrl} className="btn-outline">看全部教學成果 →</a>
        </div>
      )}
    </section>
  );
}
