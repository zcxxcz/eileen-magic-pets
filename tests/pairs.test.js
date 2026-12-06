import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,hatch,current,lesson,level,equip,unequip,randomClothes,clearOutfit,resetHair,feed,collect,FOODS,ITEMS,SPECIES,PRIZES} from '../src/game.js';
import {princessFor,pairArt,castleArt,displayedOutfit} from '../src/pair-art.js';
import {validateSave,backupText,parseBackup} from '../src/save-validation.js';
const make=()=>{const s=fresh();hatch(s);return s;};
test('16 fixed pairs always include their princess, animal and castle before and after clearing outfits',()=>{
 for(const sp of SPECIES){const s=fresh();hatch(s,sp.id);const p=current(s),name=princessFor(p).name;
  for(const target of ['pet','princess']){randomClothes(s,target);clearOutfit(s,target);}
  const art=pairArt(p);assert.match(art,/data-member="princess"/);assert.match(art,/data-member="pet"/);assert.ok(castleArt(p).includes('data-castle="'+sp.id+'"'));assert.equal(princessFor(p).name,name);assert.ok(!art.includes('undefined'));assert.ok(!art.includes('NaN'));validateSave(s);
 }
});
test('math check-in grants four independent rewards once; level five unlocks the next pair',()=>{
 const s=make();assert.equal(level(current(s)),1);assert.throws(()=>lesson(s,'语文',{subject:'language'}));assert.equal(s.stars,0);assert.equal(s.foodCredits,undefined);
 for(let n=1;n<=5;n++){lesson(s,'数学第'+n+'课');assert.equal(s.foodCredits,n);if(n<5){assert.ok(level(current(s))<5);s.eggs=1;assert.throws(()=>hatch(s,'rabbit'));}}
 assert.equal(level(current(s)),5);assert.deepEqual([s.stars,s.tickets,s.foodCredits],[5,5,5]);assert.throws(()=>lesson(s,'数学第1课'));assert.equal(s.foodCredits,5);
 collect(s);hatch(s,'rabbit');assert.equal(s.pets.length,2);assert.equal(s.pets[0].points,5);assert.equal(princessFor(current(s)).species,'rabbit');assert.deepEqual(parseBackup(backupText(s)),s);
});
test('both members can dress independently; earned hair belongs exclusively to the princess',()=>{
 const s=make();for(let i=0;i<8;i++)lesson(s,'数学'+i);
 equip(s,'clothes','pink-top','princess');equip(s,'clothes','mint-top','pet');equip(s,'necklace','moonlight-necklace','princess');equip(s,'necklace','moonlight-necklace','pet');
 const before=s.stars;assert.throws(()=>equip(s,'hair','hair-bob','pet'),/只有公主/);assert.equal(s.stars,before);assert.ok(!s.owned.includes('hair-bob'));
 equip(s,'hair','hair-bob','princess');equip(s,'hair','hair-rose','princess');equip(s,'toy','toy-teddy','princess');equip(s,'toy','toy-bunny','pet');
 const p=current(s);assert.equal(p.outfit.top,'mint-top');assert.equal(p.princessOutfit.top,'pink-top');assert.deepEqual(p.princessHair,{style:'hair-bob',color:'hair-rose'});assert.equal(p.outfit.hair,undefined);assert.equal(s.tickets,8);
 validateSave(s);const bad=structuredClone(s);bad.pets[0].outfit.hairStyle='hair-bob';assert.throws(()=>validateSave(bad));
 const unpaid=structuredClone(s);unpaid.owned=unpaid.owned.filter(x=>x!=='hair-rose');assert.throws(()=>validateSave(unpaid));
 const rendered=pairArt(p);assert.ok(rendered.includes('data-toy="toy-teddy"'));assert.ok(rendered.includes('data-toy="toy-bunny"'));
 unequip(s,'necklace','princess');assert.equal(p.outfit.necklace,'moonlight-necklace');resetHair(s,'style');assert.equal(p.princessHair.color,'hair-rose');assert.ok(pairArt(p).includes('data-hair-back='));
});
test('random base clothes are free and never give dresses, hair, toys or lottery prizes',()=>{
 const s=make(),p=current(s),owned=[...s.owned];
 for(let i=0;i<20;i++)for(const t of ['pet','princess']){randomClothes(s,t,()=>i/20);const o=displayedOutfit(p,t);assert.ok(o.top);assert.ok(o.bottom);assert.equal(o.dress,undefined);}
 assert.equal(s.stars,0);assert.equal(s.tickets,0);assert.equal(s.foodCredits,undefined);assert.deepEqual(s.owned,owned);assert.equal(p.princessHair,undefined);assert.ok(!PRIZES.some(i=>s.owned.includes(i.id)));validateSave(s);
});
test('each feeding requires a new math food credit, permits chosen foods at home and preserves other rewards',()=>{
 const s=make();assert.throws(()=>feed(s,'apple'),/数学/);lesson(s,'数学喂食1');assert.throws(()=>feed(s,'unknown'));assert.equal(s.foodCredits,1);
 for(let i=0;i<FOODS.length;i++){if(i)lesson(s,'数学喂食'+(i+1));feed(s,FOODS[i].id);assert.equal(s.foodCredits,0);assert.equal(current(s).lastFood,FOODS[i].id);assert.throws(()=>feed(s),/数学/);}
 assert.deepEqual([s.stars,s.tickets,current(s).points,current(s).food],[FOODS.length,FOODS.length,FOODS.length,FOODS.length]);validateSave(s);
});
test('old v1 saves stay valid without receiving retroactive math food or clothing grants',()=>{
 const old=make();for(let i=0;i<3;i++)lesson(old,'旧数学'+i);delete old.foodCredits;for(const l of old.lessons)delete l.subject;
 const restored=parseBackup(backupText(old));assert.deepEqual(restored,old);assert.equal(restored.foodCredits,undefined);assert.ok(pairArt(current(restored)).includes('data-member="princess"'));lesson(restored,'新数学');assert.equal(restored.foodCredits,1);
});
