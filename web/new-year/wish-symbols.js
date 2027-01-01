import {ornamentSheets} from './ornaments.js?v=3';
const pools=[
 [/дом|жить|жиль|квартир|уют|просып/iu,[[5,17],[4,19],[15,19]]],
 [/поезд|путеше|приключ|отпуск|дорог/iu,[[12,18],[6,18],[20,19],[6,19]]],
 [/палат|кост[её]р|лес|поход/iu,[[10,18],[5,16],[11,17]]],
 [/реч|вод[аеуы]|мор[еяю]|пляж/iu,[[7,19],[7,18],[6,19]]],
 [/традиц|вместе|семь/iu,[[11,18],[1,18],[1,17]]],
 [/свидан|люб|нежн|тепл|тёпл|наедине|вдво[её]м/iu,[[1,17],[0,19],[18,19],[14,16]]],
 [/мечт|твор|созда|рисова|личн/iu,[[8,19],[5,18],[0,17],[15,18]]],
 [/отношен|проблем|реш|слыш|слуш/iu,[[0,19],[1,16],[18,19]]],
 [/фото|альбом|памят|воспомин/iu,[[19,19],[3,16],[14,18]]],
 [/будущ|план|шаг|цел/iu,[[6,18],[2,19],[12,19]]]
];
function valid(s){return s&&Number.isInteger(s.toy)&&ornamentSheets[s.sheet]?.names[s.toy]}
export function chooseWishSymbol(data,random=Math.random){
 if(valid(data.symbol))return {...data.symbol};
 const text=[data.title,data.text,data.step,...Object.values(data.fields||{})].join(' ');
 const pool=pools.find(([pattern])=>pattern.test(text))?.[1]||[[14,16],[8,19],[11,17],[2,17]];
 const [toy,sheet]=pool[Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)))];
 return {toy,sheet};
}
export function savedWishSymbol(entry){
 let hash=0;for(const c of String(entry.id))hash=(hash*31+c.charCodeAt(0))>>>0;
 return chooseWishSymbol(entry.data,()=>hash/4294967296);
}
