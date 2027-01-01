export const ornamentSheets={
 16:{cols:4,file:'toys-16',names:['Поезд','Ключик','Солнышко','Фотоаппарат','Собачка','Волк','Летучая мышь','Мишка','Варежка','Луна','Чашечка','Книжка','Подарок','Снежинка','Сердечко','Ёлочка']},
 9:{cols:3,file:'toys-9',names:['Новогодняя игрушка','Зимняя игрушка','Наш маленький символ','Новогоднее украшение','Зимний сувенир','Колокольчики','Тёплое воспоминание','Спичка','Блюдце']},
 17:{cols:4,file:'toys-extra',names:['Месяц','Два сердца','Золотая звезда','Голубка','Бархатный бант','Зимний домик','Снегирь','Ледяная снежинка','Грибочек','Балетные туфельки','Граммофон','Тёплый фонарик','Воздушный шар','Карамельная трость','Два бокала','Зимняя лошадка']},
 18:{cols:4,file:'toys-more',names:['Выдра с сердцем','Две птички','Коньки','Снежная сова','Велосипед','Печатная машинка','Компас','Жемчужная ракушка','Бульдожка в шарфе','Летучая мышь в шарфе','Волчонок','Два зайчика','Колесо обозрения','Месяц со звездой','Почтовый ящик','Музыкальная шкатулка']},
 19:{cols:5,file:'toys-collection-82',names:['Сердечко с ключом','Лебедь с короной','Телескоп','Белый медвежонок','Зимняя мельница','Швейная машинка','Парусник','Жемчужная медуза','Падающая звезда','Зимняя лисичка','Котёнок в шарфе','Оленёнок','Песочные часы','Голубой чайничек','Карманные часы','Бархатное кресло','Карусельная лошадка','Мандаринка','Крылья с сердцем','Рамочка для фото','Чемоданчик']},
 4:{cols:2,file:'toys-personal',names:['Арт','Наши пингвины','Молли','Такса']}
};
export function ornamentTitle(i,sheet=16){return ornamentSheets[sheet]?.names[i]||'Наша игрушка'}
export function ornamentStyle(i,sheet=16){const spec=ornamentSheets[sheet]||ornamentSheets[16],cols=spec.cols;return 'background-image:url(../assets/year/'+spec.file+'.webp);background-size:'+cols*100+'% '+cols*100+'%;background-position:'+(i%cols)*100/(cols-1)+'% '+Math.floor(i/cols)*100/(cols-1)+'%;'}
export function ornamentRows(){const newest=start=>Array.from({length:7},(_,i)=>({toy:start+i,sheet:19}));const more=(start,count)=>Array.from({length:count},(_,i)=>({toy:start+i,sheet:18}));return [
 [...Array.from({length:8},(_,toy)=>({toy,sheet:16})),...Array.from({length:5},(_,toy)=>({toy,sheet:17})),...more(0,5),...newest(0)],
 [...Array.from({length:8},(_,i)=>({toy:i+8,sheet:16})),...Array.from({length:6},(_,i)=>({toy:i+5,sheet:17})),...more(5,5),...newest(7)],
 [...Array.from({length:9},(_,toy)=>({toy,sheet:9})),...Array.from({length:5},(_,i)=>({toy:i+11,sheet:17})),...more(10,6),...newest(14)]
]}
