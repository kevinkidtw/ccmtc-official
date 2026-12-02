import CourseCategoryCards from './CourseCategoryCards';

// 首頁「五大課程類別」。2026-12-02 與課程資源合併：卡片連到 /resources 的該類別。
export default function CoursesSection({ counts = {} }) {
  return (
    <section id="courses" className="section animate-up" style={{ paddingTop: '3rem' }}>
      <div className="section-header">
        <div className="section-tag">COURSES</div>
        <h2 className="section-title">五大課程類別</h2>
        <p className="section-desc">涵蓋數位製造與傳統工藝，點類別查看教學簡報、教案、學習單等課程資源</p>
      </div>

      <CourseCategoryCards counts={counts} />

      <div className="courses-more">
        <a href="/resources" className="btn-outline">查看全部課程與資源 →</a>
      </div>
    </section>
  );
}
