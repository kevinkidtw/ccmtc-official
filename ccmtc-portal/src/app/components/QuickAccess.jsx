import CardNewsBadge from './CardNewsBadge';
import AccessCard from './AccessCard';
import AiImageCard from './AiImageCard';

export default function QuickAccess({ resultsUrl, siteNews = {} }) {
  // 首頁只放中心的主要入口；競賽說明站、教材站一律從「競賽專區」進入。
  const hubs = [
    {
      icon: '🗂️',
      title: '競賽專區',
      desc: '中心辦理的競賽，以及參賽培訓、程式說明與教材，依學年度整理，含歷屆賽事封存資料。',
      linkLabel: '查看全部',
      href: '/contests',
      sameTab: true,
    },
    {
      icon: '📋',
      title: '教學成果發佈',
      desc: '教師上傳課程成果、教學照片與紀錄，即時公開展示，記錄每一堂精彩的課程。',
      linkLabel: '進入成果系統',
      href: resultsUrl,
    },
    {
      icon: '📚',
      title: '課程資源',
      desc: '中心課程的教學簡報、教案、學習單與影片，提供教師與學員線上預覽或下載。',
      linkLabel: '瀏覽資源',
      href: '/resources',
      sameTab: true,
    },
    {
      icon: '🖨️',
      title: '種子教師 3D 列印',
      desc: '申請帳號、在家投件教學。種子教師在家也能把模型送到中心的印表機。',
      linkLabel: '申請與教學',
      href: '/print',
      sameTab: true,
      status: '限種子教師',
    },
  ];
  if (process.env.LOAN_ENABLED === '1') {
    hubs.push({
      icon: '📦',
      title: '教具與設備借用',
      desc: '拍下教具上的財產標籤就能登記借用，到期前會寄信提醒，也能線上延長。',
      linkLabel: '登記借用',
      href: '/loan',
      sameTab: true,
      status: '限教師',
    });
  }

  // 說明站、教材站、榮譽榜都收在競賽專區，首頁不再逐站放卡片（2026-11-23）。
  // 任何站有 30 天內綁定的新消息時，「競賽專區」卡片顯示 NEW 徽章，連到最新那一則。
  const newest = Object.values(siteNews).sort((a, b) => b.time - a.time)[0];
  hubs[0].news = newest;
  const cards = hubs;
  return (
    <div className="quick-access-wrapper animate-up">
      <div className="quick-access-grid">
        {cards.map((card) => (
          <CardNewsBadge key={card.title} news={card.news}>
            <AccessCard card={card} />
          </CardNewsBadge>
        ))}
        <div className="card-wrap"><AiImageCard /></div>
      </div>
    </div>
  );
}
