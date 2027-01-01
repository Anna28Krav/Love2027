export const extraJournalStickers=[
 {key:'carabiners',name:'Красные карабины',src:'/assets/hearts-cherry-metal.png'},
 {key:'bow',name:'Бархатный бант с ленточками',src:'/assets/bow.webp'},
 {key:'heart',name:'Красное сердечко',src:'/assets/singleheart.webp'},
 {key:'candle',name:'Зимняя свеча',src:'/assets/year/winter-details.webp',view:'0 0 724 724',width:2168,height:724},
 {key:'ribbon-hearts',name:'Сердца на бархатной ленте',src:'/assets/year/winter-details.webp',view:'724 0 724 724',width:2168,height:724},
 {key:'winter-branch',name:'Заснеженные веточки',src:'/assets/year/winter-details.webp',view:'1444 0 724 724',width:2168,height:724},
 {key:'anya-book',name:'Голубой дневник',src:'/assets/year/individual-diaries.webp',view:'18 15 710 1000',width:1536,height:1024},
 {key:'roma-book',name:'Бордовый дневник',src:'/assets/year/individual-diaries.webp',view:'790 15 728 1000',width:1536,height:1024},
 {key:'snowglobe',name:'Наш семейный снежный шар',src:'/assets/year/family-globe.webp'},
 {key:'pen',name:'Серебряное перо',src:'/assets/year/pen.webp'}
];
export function journalSticker(key){return extraJournalStickers.find(s=>s.key===key)}
export function journalStickerArt(key){const s=journalSticker(key);if(!s)return'';return s.view?'<svg viewBox="'+s.view+'" aria-hidden="true"><image href="'+s.src+'" width="'+s.width+'" height="'+s.height+'"/></svg>':'<img src="'+s.src+'" alt="" draggable="false">'}
