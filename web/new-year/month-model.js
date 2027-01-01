export const monthProfiles=[
 {name:'Январь',theme:'snow',accent:'#6e8fa5',toy:7,sheet:17,second:31,line:'Бережно начинаем наш год',ideas:['Начать налаживать наши отношения','Регулярно находить время для наших спокойных разговоров друг с другом']},
 {name:'Февраль',theme:'hearts',accent:'#9b536b',toy:1,sheet:17,second:13,line:'Больше нежности между нами',ideas:['Устроить вечер только для нас двоих','Чаще говорить друг другу нежные слова о своей любви']},
 {name:'Март',theme:'flowers',accent:'#907b9b',toy:3,sheet:9,second:13,line:'Наша весна начинается рядом',ideas:['Отметить вместе годовщину свадьбы','Придумать маленькую общую традицию']},
 {name:'Апрель',theme:'forest',accent:'#72927d',toy:15,sheet:16,second:10,line:'Маленькие шаги навстречу мечтам',ideas:['Вместе выбрать место для нашей поездки','Провести долгожданный выходной без спешки вдвоём']},
 {name:'Май',theme:'sun',accent:'#a59158',toy:2,sheet:16,second:45,line:'Ловим тёплые дни вместе',ideas:['Чаще выбираться на речку','Устроить пикник на природе']},
 {name:'Июнь',theme:'sea',accent:'#5b98a0',toy:7,sheet:18,second:32,line:'Пусть лето станет нашим',ideas:['Построить понятный конкретный план совместной жизни','Побыть наедине несколько дней']},
 {name:'Июль',theme:'sun',accent:'#b18a54',toy:3,sheet:17,second:50,line:'Наш дом там где мы вместе',ideas:['Начать жить вместе','Обустроить уютное место для нас двоих']},
 {name:'Август',theme:'forest',accent:'#638b78',toy:5,sheet:16,second:50,line:'Под звёздами только мы',ideas:['С палатками на природу','Провести прекрасную ночь вместе и встретить рассвет вместе у костра']},
 {name:'Сентябрь',theme:'flowers',accent:'#a37d64',toy:11,sheet:16,second:32,line:'Сохраняем тепло нашего лета',ideas:['Найти свой удобный общий ритм жизни','Устраивать уютные вечера дома']},
 {name:'Октябрь',theme:'moon',accent:'#9b7b72',toy:6,sheet:18,second:39,line:'Наши тихие уютные вечера',ideas:['Приготовить вместе необычный ужин','Посвятить выходной нашим желаниям']},
 {name:'Ноябрь',theme:'stars',accent:'#8e819d',toy:9,sheet:17,second:21,line:'Согреваем друг друга заботой',ideas:['Поддержать личную мечту каждого','Начать готовить друг другу маленькие зимние сюрпризы заранее']},
 {name:'Декабрь',theme:'snow',accent:'#9b4f66',toy:15,sheet:16,second:31,line:'Наш год который мы создали вместе',ideas:['Вспомнить наши самые счастливые моменты года','Встретить следующий счастливый Новый год вместе']}
];
export function monthProfile(index){if(!Number.isInteger(index)||index<0||index>11)throw new RangeError('Выбери месяц');return monthProfiles[index]}
const earlierStarterTitles={'month-7-0':['Поехать с палатками на природу'],'month-2-0':['Красиво отметить нашу счастливую годовщину свадьбы','Красиво отметить годовщину нашей свадьбы'],'month-7-1':['Встретить рассвет вместе у костра'],'month-9-0':['Приготовить вместе новый ужин']};
export function monthPlanRows(index,goals=[],hidden=[]){
 const p=monthProfile(index),list=goals.filter(e=>!e.data.archived&&e.data.month===index);
 const suggestions=p.ideas.map((title,i)=>{const key='month-'+index+'-'+i,aliases=earlierStarterTitles[key]||[],entry=list.find(e=>e.data.monthIdea===key||e.data.title===title||aliases.includes(e.data.title));return {key,title:entry?.data.title&&!aliases.includes(entry.data.title)?entry.data.title:title,entry}}).filter(s=>s.entry||!hidden.includes(s.key));
 const seen=new Set(suggestions.map(s=>s.entry?.id).filter(Boolean));
 return [...suggestions,...list.filter(e=>!seen.has(e.id)).map(entry=>({key:entry.id,title:entry.data.title,entry}))];
}
export function cabinetCell(index){monthProfile(index);const xs=[64,317,569,821],ys=[222,550,870];return{x:xs[index%4],y:ys[Math.floor(index/4)],w:235,h:304}}
