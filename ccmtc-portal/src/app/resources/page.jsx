import { prisma } from '@/lib/prisma';
import NavBar from '../components/NavBar';
import Footer from '../components/Footer';
import ScrollAnimInit from '../components/ScrollAnimInit';
import ResourceCourseList from '../components/ResourceCourseList';
import CourseCategoryCards from '../components/CourseCategoryCards';
import {
  countByCategory, courseCategory, groupResources, isCourseCategory, OTHER_CATEGORY,
} from '@/config/courseCategories.mjs';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

export const metadata = {
  title: '課程與資源 | 車城自造教育科技中心',
  description: '車城自造教育科技中心五大課程類別與教學資源下載：簡報、教案、學習單、影片與相關附件。',
};

// 2026-12-02 課程服務與課程資源合併：上方五大類別卡（可篩選），下方依「類別 → 課程」列資源。
export default async function ResourcesPage({ searchParams }) {
  const resultsUrl = process.env.RESULTS_URL || 'http://localhost:3010';
  const { cat } = await searchParams;
  const active = isCourseCategory(cat) || cat === OTHER_CATEGORY.key ? cat : null;

  let resources = [];
  try {
    resources = await prisma.courseResource.findMany({
      orderBy: [{ courseName: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  } catch {
    // DB not ready yet
  }

  const plain = resources.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
  const counts = countByCategory(plain);
  const groups = groupResources(plain, active);
  const activeCat = active ? courseCategory(active) : null;

  return (
    <>
      <NavBar />

      <main style={{ minHeight: '60vh' }}>
        <section className="section animate-up" style={{ paddingTop: '3.5rem' }}>
          <div className="section-header">
            <div className="section-tag">COURSES &amp; RESOURCES</div>
            <h2 className="section-title">課程與資源</h2>
            <p className="section-desc">
              中心五大課程類別，以及各課程的教學簡報、教案、學習單、影片與附件，提供教師與學員線上預覽或下載
            </p>
          </div>

          <CourseCategoryCards counts={counts} active={active} />

          <div id="list" className="resource-list-head">
            <h3>
              {activeCat ? `${activeCat.icon} ${activeCat.name}` : '全部課程資源'}
              <span>{activeCat ? counts[active] : plain.length} 項</span>
            </h3>
            {activeCat && <a href="/resources#list" className="resource-show-all">顯示全部 ✕</a>}
          </div>

          {groups.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              {activeCat ? `「${activeCat.name}」的課程資源整理中，敬請期待。` : '目前尚無課程資源，敬請期待。'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              {groups.map(({ category, courses }) => (
                <div key={category.key}>
                  {!activeCat && (
                    <div className="resource-cat-title">
                      <span>{category.icon}</span>{category.name}
                    </div>
                  )}
                  <ResourceCourseList courses={courses} />
                </div>
              ))}
            </div>
          )}
        </section>

        <div style={{ padding: '2rem 0' }} />
      </main>

      <Footer resultsUrl={resultsUrl} />

      <ScrollAnimInit />
    </>
  );
}
