import {savedWishSymbol} from './wish-symbols.js';
export const mainWishes=[
 {key:'live-together',title:'Жить вместе',aliases:['Жить рядом и просыпаться вместе'],toy:5,sheet:17,caption:'Наш тёплый уютный дом и дни рядом друг с другом.'},
 {key:'our-trip',title:'Запланировать нашу поездку',toy:12,sheet:18,caption:'Выбрать новое место для \nнашего долгожданного путешествия только вдвоём.'},
 {key:'camping',title:'Пойти ночевать в палатках',toy:10,sheet:18,caption:'Согреваться рядышком возле костра и встречать рассвет \nпод открытым небом после \nночи вдвоём.'},
 {key:'river',title:'Чаще выбираться на речку',aliases:['Чаще выбираться к речке'],toy:7,sheet:19,caption:'Ловить тёплые дни вместе \nи беззаботно отдыхать \nвозле воды.'},
 {key:'tradition',title:'Создать маленькую общую традицию',toy:11,sheet:18,caption:'Придумать маленький ритуал, который будет согревать только нас двоих.'},
 {key:'dates',title:'Найти время для свиданий',toy:1,sheet:17,caption:'Находить время только для \nнас двоих, делать обычные \nвечера особенными.'},
 {key:'personal-dreams',title:'Поддержать личную мечту каждого',toy:8,sheet:19,caption:'Быть рядом и помогать \nсмелее исполнять мечты \nдруг друга.'},
 {key:'our-future',title:'Построить планы на будущее, и начать воплощать в нашу жизнь',aliases:['Построить планы на будущее, начать воплощать их в нашу жизнь','Построить планы на будущее и начать воплощать их в нашу жизнь'],toy:6,sheet:18,caption:'Делать маленькие шаги вместе \nи приближать счастливую совместную жизнь.'},
 {key:'relationship',title:'Решить проблемы наших отношений',toy:0,sheet:19,caption:'Учиться слышать друг друга \nи бережно искать \nобщие решения.'},
 {key:'warm-words',title:'Чаще говорить друг другу тёплые слова',toy:1,sheet:18,caption:'Чаще говорить о любви, \nсогревать друг друга \nмаленькими знаками внимания.'},
 {key:'adventure',title:'Устроить маленькое приключение вдвоём',toy:12,sheet:17,caption:'Пробовать новое и наполнять нашу историю яркими совместными приключениями.'},
 {key:'our-album',title:'Проводить время наедине вдвоём',aliases:['Собрать альбом наших счастливых моментов'],toy:18,sheet:19,caption:'Откладывать дела и оставлять немного времени только \nдля нас.'}
];
export function mainWishRows(saved=[]){
 const matched=new Set();
 const rows=mainWishes.map(wish=>{
  const entry=saved.find(e=>!matched.has(e.id)&&(e.data.wishKey===wish.key||[wish.title,...(wish.aliases||[])].includes(e.data.title)));
  if(entry)matched.add(entry.id);
  return {...wish,entry};
 });
 return [...rows,...saved.filter(e=>!matched.has(e.id)).map(entry=>({key:'saved-'+entry.id,title:entry.data.title||entry.data.text?.slice(0,55)||'Наше желание',caption:entry.data.step||'',...savedWishSymbol(entry),entry}))];
}
