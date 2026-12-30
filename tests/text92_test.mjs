// Run in Node, with in-memory storage. Nothing is written to a player's profile.
import assert from 'node:assert/strict';
import * as clues from '../frontend/js/clues.js';
import * as lore from '../frontend/js/lore.js';
import {store} from '../frontend/js/checkpoint.js';
import * as game from '../frontend/js/gen.js';
const old=['Suresh','Kiran','Vamsi','Naresh','Chandu','Bhanu','Anil','Mahesh','Rajesh','Praveen','Teja','Sandeep','Harsha','Manoj','Ganesh','Prasad','Venky','Ravi','Karthik','Satish','Dinesh','Lokesh'];
const oldName=n=>old[game.NAMES.indexOf(n)];
const clean=content=>assert.doesNotMatch(JSON.stringify(content).replaceAll('\\n',' '),/\b(ramu|amma|nanna|dasara|gopal|kothapalli|anna fm|haven hostel)\b|[\u0c00-\u0c7f]/i);
clean([clues,lore,game.WORDS]);
assert.equal(clues.LETTER.title,"VIKRAAL's letter");
assert.ok(clues.LETTER.text.endsWith('VIKRAAL'));
assert.match(clues.CLUES.drawer.text,/Kollanapalli/);
assert.equal(new Set(game.NAMES).size,22);
for(const [index,[word,about]] of game.WORDS.entries()){
    const source=game.makeCase();
    source.word=word; source.about=about; source.scramble=[...word].reverse().join(' ');
    const legacy=structuredClone(source);
    legacy.about=about.replaceAll('VIKRAAL','Ramu');
    for(const key of ['laughers','struck'])legacy[key]=legacy[key].map(oldName);
    for(const entry of legacy.list)entry.n=oldName(entry.n);
    for(const key of ['order','shown'])legacy.candles[key]=legacy.candles[key].map(oldName);
    store.setItem('hh_case',JSON.stringify(legacy));
    const saved=await import('../frontend/js/gen.js?legacy='+index);
    assert.deepEqual(saved.theCase(),source);
    const paper=k=>saved.pieceText(k).text;
    const diary=['d1','d2','d3'].map(paper).join('\n');
    assert.deepEqual([...diary.matchAll(/\d(?:st|nd|rd|th):\s+(\w+)/g)].map(m=>m[1]),source.candles.order);
    assert.equal((paper('names').match(/CROSSED OUT/g)||[]).length,source.struck.length);
    assert.match(paper('k2'),/Owen/);
    assert.match(paper('postcard'),/Mom/);
    clean([saved.spoilers(),...Object.keys(source.rooms).map(saved.pieceText)]);
}
console.log('PASS English story, letters, register order, old saves and all',game.WORDS.length,'postcard words');
