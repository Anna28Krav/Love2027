import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,dateIdeas,foodIdeas,surpriseIdeas} from '../web/new-year/ideas.js';
import {monthProfiles} from '../web/new-year/month-model.js';
const wordCount=text=>(text.match(/[а-яёa-z0-9-]+/gi)||[]).filter(w=>w.length>1).length;
test('expanded idea cards and monthly starter copy follow the requested word counts',()=>{
 const groups=[questions,dateIdeas,foodIdeas,surpriseIdeas];
 assert(questions.length>=140&&dateIdeas.length>=54&&foodIdeas.length>=41&&surpriseIdeas.length>=41);
 for(const list of groups){assert.equal(new Set(list).size,list.length);for(const text of list){assert(![5,7,11,14].includes(wordCount(text)),text);assert(![5,7,11,14].includes((text.match(/[а-яёa-z0-9-]+/gi)||[]).length),text)}}
 for(const p of monthProfiles)for(const text of [p.line,...p.ideas])assert(![5,7,11,14].includes(wordCount(text)),text);
});
