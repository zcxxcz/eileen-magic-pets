import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {mockCloud,login} from './mock-cloud.mjs';
import {pairArt,castleArt,PRINCESSES} from '../src/pair-art.js';
const cached=`${process.env.HOME}/Library/Caches/ms-playwright/chromium-1208/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({headless:true,...(existsSync(cached)?{executablePath:cached}:{})});
const p=await b.newPage({viewport:{width:1440,height:1080},reducedMotion:'reduce'}),c=await mockCloud(p.context()),errors=[];
p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{Math.random=()=>0;});
const wait=()=>expect(p.locator('.cloud-bar')).not.toContainText('正在核对');
const nav=t=>p.locator(`nav [data-tab="${t}"]`).click();
const target=t=>p.locator(`[data-dress-target="${t}"]`).click();
const cat=t=>p.locator(`[data-category="${t}"]`).click();
const action=t=>p.locator(`[data-action="${t}"]`).first().click();
const wear=async id=>{await p.locator(`[data-equip="${id}"]`).click();await wait();};
const pair=()=>c.row.state.pets.find(x=>x.id===c.row.state.selected);
const present=async()=>{await expect(p.locator('.castle-room [data-member="princess"]')).toBeVisible();await expect(p.locator('.castle-room [data-member="pet"]')).toBeVisible();await expect(p.locator('.castle-room [data-castle]')).toBeVisible();};
async function reward(title,pin='6291'){
 await action('lesson');await expect(p.locator('#lesson-name')).toHaveValue('');await p.locator('#lesson-name').fill(title);await p.locator('#parent-pin').fill(pin);await p.locator('#parent-confirm').check();await p.locator('#lesson-form button[type=submit]').click();
 if(pin==='6291')await p.locator('.modal').waitFor({state:'hidden'});else {await expect(p.locator('#parent-error')).toContainText('不正确');await p.locator('.close').click();}
}
try{
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:5178');await login(p);await nav('nursery');await expect(p.locator('[data-species]')).toHaveCount(16);await p.locator('[data-species="fox"]').click();await present();assert.equal(pair().species,'fox');assert.equal(c.row.state.stars,0);
 await nav('wardrobe');await target('princess');await action('random-clothes');await wait();const royalBase=pair().princessBaseStyle;await target('pet');await action('random-clothes');await wait();assert.ok(pair().baseStyle>0);assert.equal(pair().princessBaseStyle,royalBase);assert.equal(c.row.state.stars,0);assert.equal(c.row.state.tickets,0);await present();
 await expect(p.locator('[data-category="hair"]')).toHaveCount(0);
 await target('princess');await cat('hair');await expect(p.locator('[data-equip]')).toHaveCount(9);await wear('hair-rose');assert.equal(pair().princessHair,undefined);assert.equal(c.row.state.stars,0);
 await action('lesson');await p.locator('#parent-pin').fill('6291');await p.locator('#confirm-pin').fill('6291');await p.locator('#lesson-form button[type=submit]').click();await p.locator('.modal').waitFor({state:'hidden'});assert.equal(c.row.state.foodCredits,undefined);
 await reward('数学第1课','0000');assert.equal(c.row.state.stars,0);
 await reward('数学第1课');assert.deepEqual([pair().points,c.row.state.stars,c.row.state.tickets,c.row.state.foodCredits],[1,1,1,1]);assert.equal(c.row.state.lessons[0].subject,'math');
 await wear('hair-rose');assert.equal(pair().princessHair.color,'hair-rose');assert.equal(c.row.state.stars,0);await present();
 await nav('home');await action('feed');await expect(p.locator('[data-food]')).toHaveCount(6);await p.locator('[data-food="apple"]').click();await p.locator('.modal').waitFor({state:'hidden'});assert.equal(pair().lastFood,'apple');assert.equal(pair().food,1);assert.equal(c.row.state.foodCredits,0);
 await action('feed');await expect(p.locator('[data-food="apple"]')).toBeDisabled();await p.locator('.close').click();
 await nav('wardrobe');await target('princess');await cat('dress');await expect(p.locator('[data-equip="rose-dress"]')).toBeDisabled();await action('draw');await p.locator('#wear-prize').click();await wait();assert.equal(pair().princessOutfit.dress,'rose-dress');assert.equal(c.row.state.tickets,0);await target('pet');await wear('rose-dress');assert.equal(pair().outfit.dress,'rose-dress');assert.equal(pair().princessOutfit.dress,'rose-dress');
 for(let i=2;i<=5;i++){if(i===5){await nav('nursery');await expect(p.locator('[data-species="rabbit"]')).toBeDisabled();}await reward('数学第'+i+'课');}
 await nav('home');await expect(p.locator('.pet-info')).toContainText('Lv.5');await nav('nursery');await action('collect');await p.locator('[data-species="rabbit"]').click();await wait();assert.equal(c.row.state.pets.length,2);assert.equal(pair().species,'rabbit');await present();
 await p.locator('[data-pet="pet-1"]').click();await nav('wardrobe');await target('princess');await cat('hair');await wear('hair-buns');await cat('toy');await wear('toy-teddy');await target('pet');await cat('toy');await wear('toy-bunny');assert.equal(c.row.state.stars,1);assert.equal(c.row.state.tickets,4);assert.equal(c.row.state.foodCredits,4);
 const existing=structuredClone(c.row.state.pets[0]);await p.reload();await nav('wardrobe');assert.deepEqual(c.row.state.pets[0],existing);await target('princess');await action('reset-outfit');await wait();await present();assert.equal(pair().outfit.toy,'toy-bunny');assert.equal(pair().princessHair.style,'hair-buns');assert.equal(Object.keys(pair().princessOutfit).length,0);
 await target('pet');await action('random-clothes');await wait();await present();assert.equal(pair().outfit.dress,undefined);assert.ok(c.row.state.owned.includes('rose-dress'));
 mkdirSync('artifacts',{recursive:true});await nav('home');await p.screenshot({path:'artifacts/castle-pairs-desktop.png',fullPage:true});
 for(const width of [1024,390]){await p.setViewportSize({width,height:900});for(const view of ['home','wardrobe','zoo','nursery']){await nav(view);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No overflow ${view}/${width}`);}await nav('wardrobe');await target('princess');await cat('hair');await p.screenshot({path:`artifacts/castle-pairs-${width}.png`,fullPage:true});}
 await p.setViewportSize({width:1200,height:980});const cards=PRINCESSES.slice(0,6).map((pr,i)=>{const pet={species:pr.species,points:5,outfit:{top:'mint-top',necklace:'moonlight-necklace',toy:i===1?'toy-ball':undefined},princessOutfit:{dress:['rose-dress','sky-dress','sailor-dress','strawberry-dress','ballet-dress','leaf-dress'][i],hand:'flower-wand'},princessHair:{style:['hair-waves','hair-bob','hair-buns','hair-braid'][i%4],color:['hair-honey','hair-rose','hair-lilac'][i%3]}};delete pet.outfit.toy;if(i===1)pet.outfit.toy='toy-ball';return `<article><div class="scene">${castleArt(pet)}${pairArt(pet)}</div><h2>${pr.name}公主和小伙伴</h2><p>自带城堡 · 两位分别换装</p></article>`;}).join('');
 await p.setContent(`<html lang="zh-CN"><meta charset="utf-8"><style>body{margin:0;padding:30px;background:#fbf6ef;color:#6f5361;font-family:system-ui,sans-serif}h1{font-size:27px;margin:0 0 8px}header p{font-size:14px;margin:0 0 24px;color:#ac8493}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}article{padding:12px;border:1px solid #e9d8df;border-radius:18px;background:#fffcf8}h2{font-size:17px;margin:14px 8px 4px}article p{font-size:12px;margin:4px 8px 10px;color:#ac8493}.scene{position:relative;overflow:hidden;border-radius:12px;height:285px}.castle-art{position:absolute;width:100%;height:100%}.pair-art{position:absolute;width:95%;height:100%;left:2%;bottom:-8px}</style><header><h1>公主和小动物的城堡伙伴</h1><p>固定相伴 · 数学打卡 · 分别换装 · 公主专属新发型</p></header><div class="grid">${cards}</div></html>`);await p.screenshot({path:'artifacts/castle-pairs-showcase.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS: fixed princess/animal/castle, first-pair choices, independent outfits, free random base clothes, math PIN check-in, earned princess-only hair, lottery-only dresses, chosen food credits, five-level unlocking, toys, reload, old outfits retained and 390px/1024px layouts. Mock family only.');
}finally{await b.close();}
