import { COURSE_CATEGORIES } from '@/config/courseCategories.mjs';

// 五大課程類別卡：首頁與 /resources 共用。卡片連到 /resources 的該類別，並顯示資源數。
export default function CourseCategoryCards({ counts = {}, active = null }) {
  return (
    <div className="courses-grid">
      {COURSE_CATEGORIES.map((c) => {
        const n = counts[c.key] || 0;
        const isActive = active === c.key;
        return (
          <a
            key={c.key}
            href={isActive ? '/resources#list' : `/resources?cat=${c.key}#list`}
            className={`course-card${isActive ? ' active' : ''}`}
            aria-current={isActive ? 'true' : undefined}
          >
            <div className="course-icon">{c.icon}</div>
            <div className="course-name">{c.name}</div>
            <p className="course-desc">{c.desc}</p>
            <span className={`course-count${n ? '' : ' empty'}`}>
              {n ? `${n} 項資源 →` : '資源整理中'}
            </span>
          </a>
        );
      })}
    </div>
  );
}
