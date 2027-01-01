import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarMarks,calendarColors,calendarEvents,eventsOnDay,markGlyph,markColor} from '../web/new-year/calendar-model.js';
test('calendar offers nine independent marks and safe colors',()=>{
 assert.equal(calendarMarks.length,9);assert.equal(new Set(calendarMarks.map(m=>m[0])).size,9);assert.equal(new Set(calendarMarks.map(m=>m[1])).size,9);
 assert.equal(markGlyph('unknown'),markGlyph('heart'));assert.equal(markColor('red;position:fixed'),calendarColors[0]);
});
test('relationship anniversary recurs and multiple personal marks retain dates and identity',()=>{
 const a={id:'a',kind:'event',author:'anya',data:{date:'2027-01-24',title:'Наш вечер',mark:'star'}},b={id:'b',kind:'event',author:'roma',data:{date:'2028-01-24',title:'Следующий год'}},hidden={id:'c',kind:'event',data:{date:'2027-01-24',archived:true}};
 const list=calendarEvents([a,b,hidden],2027),day=eventsOnDay(list,'2027-01-24');assert.equal(day.length,2);assert.equal(day[0].title,'Годовщина наших отношений');assert.equal(day[1].entry,a);assert.equal(eventsOnDay(list,'2028-01-24').length,1);
 assert.equal(calendarEvents([],2028).find(e=>e.title==='Годовщина наших отношений').date,'2028-01-24');
});
test('a date edited in the earlier calendar keeps its record instead of duplicating the default',()=>{
 const saved={id:'legacy',kind:'event',data:{date:'2027-01-29',title:'Праздник Ани',baseKey:'known-0'}};
 const list=calendarEvents([saved],2027);assert.equal(list.filter(e=>e.baseKey==='known-0').length,1);assert.equal(list.find(e=>e.baseKey==='known-0').id,'legacy');
 assert.equal(calendarEvents([saved],2028).find(e=>e.fixed&&e.baseKey==='known-0').date,'2028-01-28');
});
