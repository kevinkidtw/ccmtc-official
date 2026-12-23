/** 首頁服務入口的單張卡片。status／statusTone 是右上角的狀態標示（選填）。 */
export default function AccessCard({ card }) {
  return (
    <a
      href={card.href}
      target={card.sameTab ? undefined : '_blank'}
      rel={card.sameTab ? undefined : 'noopener noreferrer'}
      className="access-card"
    >
      <div className="access-icon">{card.icon}</div>
      {card.status && (
        <span className={`access-status${card.statusTone === 'open' ? ' is-open' : ''}`}>{card.status}</span>
      )}
      <div className="access-title">{card.title}</div>
      <p className="access-desc">{card.desc}</p>
      <span className="access-link">
        {card.linkLabel}
        <span className="access-arrow">→</span>
      </span>
    </a>
  );
}
