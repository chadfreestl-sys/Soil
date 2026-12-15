// Contract checks for model → event → image selection. Run with node.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const engine=fs.readFileSync('turfarium-visual-state-v3-2.js','utf8');
const lab=fs.readFileSync('lab.html','utf8');
const match=engine.match(/const BASE88=(\[.*?\]);[\s\S]*?\nfunction verifiedBase\(score,season,snapshot,key\)\{[\s\S]*?\n\}\nasync function imageFor/);
assert(match,'selector block');
const js=match[0].replace(/\nasync function imageFor$/,'');
const ctx={Number,Math,String,snapshotFor:()=>({}),scoreFrom:s=>Number(s?.vigor)||50};vm.createContext(ctx);
vm.runInContext(js+'\nthis.pick=verifiedBase;this.entries=BASE88;',ctx);
assert.equal(ctx.entries.length,96);
assert.equal(numberWinter(),89,'winter low-vigor asset registered');
for(const [n,vigor] of [[90,'mid'],[91,'high']]){const e=ctx.entries.find(x=>x.n===n);assert(e&&e.season==='winter'&&e.event==='none'&&e.vigor===vigor,'winter asset '+n);}
const spring92=ctx.entries.find(x=>x.n===92);assert(spring92&&spring92.season==='spring'&&spring92.vigor==='mid'&&spring92.event==='none');
const spring93=ctx.entries.find(x=>x.n===93);assert(spring93&&spring93.season==='spring'&&spring93.vigor==='low'&&spring93.event==='none');
function numberWinter(){const entry=ctx.entries.find(x=>x.n===89);return entry?.season==='winter'&&entry?.vigor==='low'&&entry?.event==='none'?entry.n:0;}
const equalState={day:0,canopyCover:54,tillerDensity:48,rootMass:40,weedPressure:35,moisture:50,oxygen:60};
const a0=ctx.pick(55,'spring',equalState,'A'),b0=ctx.pick(55,'spring',equalState,'B');
assert.notEqual(a0,b0,'equal modeled starting states should have distinct equivalent illustrations');
const pick=(score,season,s,key='A')=>ctx.pick(score,season,s||{},key);
const number=url=>Number(url?.match(/BASE(\d\d)/)?.[1]);

// Treatment-response imaging: application labels alone must not fabricate growth.
// A real plant response may change the photograph; season and events remain gated.
const baseline={day:30,canopyCover:48,tillerDensity:45,rootMass:38,weedPressure:35,moisture:55,oxygen:65};
const labelOnly={...baseline,treatment:'highN',fertilizerApplied:true};
assert.equal(pick(50,'spring',baseline,'A'),pick(50,'spring',labelOnly,'A'),
 'fertilizer label alone must not change the image');

// Core-versus-liquid video contract: photographed holes exist only on the
// core lane for days 0-7; later frames use distinct hand-matched lane pairs.
ctx.snapshotFor=key=>ctx.other[key];
for(const day of [0,7]){
 ctx.other={
  A:{day,recentCoreAeration:true,hasCoreAeration:true,hasLiquidAeration:false,canopyCover:50,tillerDensity:40},
  B:{day,recentCoreAeration:false,hasCoreAeration:false,hasLiquidAeration:true,canopyCover:50,tillerDensity:40}
 };
 assert.equal(number(pick(25,'spring',ctx.other.A,'A')),9,'core lane keeps photographed holes at day '+day);
 assert.equal(number(pick(25,'spring',ctx.other.B,'B')),8,'liquid lane has no holes at day '+day);
}
for(const [season,expected] of Object.entries({spring:[29,30],summer:[84,85],fall:[42,43],winter:[90,91]})){
 ctx.other={
  A:{day:30,hasCoreAeration:true,hasLiquidAeration:false,canopyCover:60,tillerDensity:55},
  B:{day:30,hasCoreAeration:false,hasLiquidAeration:true,canopyCover:60,tillerDensity:55}
 };
 assert.deepEqual([number(pick(58,season,ctx.other.A,'A')),number(pick(58,season,ctx.other.B,'B'))],expected,
  season+' mid-vigor comparison pair');
}
// All eight visual stages have an explicit, distinct pair. A near-equal score
// on the other lane must stay in the same reviewed pair instead of triggering
// an independently ranked photograph.
for(const [season,pairs] of Object.entries({
 spring:[[3,4],[3,4],[3,4],[29,30],[29,30],[29,30],[29,30],[29,30]],
 summer:[[80,81],[80,81],[76,77],[76,77],[84,85],[84,85],[84,85],[86,87]],
 fall:[[13,17],[13,17],[13,17],[42,43],[42,43],[41,53],[41,53],[41,53]],
 winter:[[89,90],[89,90],[89,90],[90,91],[90,91],[90,91],[90,91],[90,91]]
}))for(const [index,score] of [0,16,29,43,57,71,83,93].entries()){
 ctx.other={
  A:{day:90,hasCoreAeration:true,canopyCover:score,tillerDensity:score},
  B:{day:90,hasLiquidAeration:true,canopyCover:score+.1,tillerDensity:score+.1}
 };
 assert.deepEqual([number(pick(score,season,ctx.other.A,'A')),number(pick(score+.1,season,ctx.other.B,'B'))],pairs[index],
  season+' stage '+index+' matched pair');
}
ctx.other={
 A:{day:90,hasCoreAeration:true,canopyCover:78.7,tillerDensity:78.7},
 B:{day:90,hasLiquidAeration:true,canopyCover:78.6,tillerDensity:78.6}
};
assert.deepEqual([number(pick(78.7,'summer',ctx.other.A,'A')),number(pick(78.6,'summer',ctx.other.B,'B'))],[84,85],
 'Day 90 near-equal high-vigor lawns use the dedicated matched summer pair');
// The ordinary Conventional/Biological lanes use the same protection. These
// reproduce the near-equal Day 0/37/67/97 states observed on mobile.
for(const sample of [
 {day:0,season:'spring',scoreA:42,scoreB:41.5,expected:[3,4]},
 {day:37,season:'spring',scoreA:72,scoreB:72.1,expected:[29,30]},
 {day:67,season:'spring',scoreA:75.1,scoreB:75.1,expected:[29,30]},
 {day:97,season:'summer',scoreA:77.9,scoreB:77.9,expected:[84,85]}
]){
 ctx.other={
  A:{day:sample.day,vigor:sample.scoreA,canopyCover:70,tillerDensity:68,rootMass:60,weedPressure:20},
  B:{day:sample.day,vigor:sample.scoreB,canopyCover:70,tillerDensity:68,rootMass:60.2,weedPressure:20}
 };
 assert.deepEqual([
  number(pick(sample.scoreA,sample.season,ctx.other.A,'A')),
  number(pick(sample.scoreB,sample.season,ctx.other.B,'B'))
 ],sample.expected,'ordinary near-equal A/B pair at day '+sample.day);
}
const recovered={...baseline,day:90,canopyCover:83,tillerDensity:78,rootMass:75,weedPressure:8};
const stressed={...baseline,day:90,canopyCover:18,tillerDensity:22,rootMass:18,weedPressure:75};
const recoveredImage=pick(86,'spring',recovered,'A');
const stressedImage=pick(22,'spring',stressed,'A');
assert.notEqual(recoveredImage,stressedImage,'meaningful plant-condition separation must change imagery');
for(const d of [0,7,14,30,60,90]){
 const state={...baseline,day:d};
 assert.equal(pick(50,'spring',state,'A'),pick(50,'spring',state,'A'),
  'same modeled state must render deterministically at day '+d);
}

const forbidden=new Set([6,7,9,10,51,63,70,75]);
for(const season of ['spring','summer','fall','winter'])for(const score of [5,25,50,75,95]){
 const id=number(pick(score,season,{moisture:50,oxygen:60,rootMass:40}));
 assert(!forbidden.has(id),'event illustration without event '+id);
}
assert(![6,7].includes(number(pick(35,'spring',{moisture:50,oxygen:70}))));
assert([6,7].includes(number(pick(35,'spring',{moisture:95,oxygen:12}))), 'waterlogging must be eligible and prioritized');
assert([9,10].includes(number(pick(45,'spring',{recentCoreAeration:true,moisture:55,oxygen:60}))), 'aeration event');
assert(![63,70,75].includes(number(pick(70,'summer',{irrigationActive:true,moisture:55,oxygen:60}))),
 'irrigation label alone must not swap the whole-lawn photograph');
assert(lab.includes("r.type==='irrigate'&&day-r.day>=0&&day-r.day<=1"),'irrigation tied to application record');
assert(lab.includes("r.type==='aerate'&&day-r.day>=0&&day-r.day<=7"),'aeration tied to application record');
assert(lab.includes('soilGood:site.good.slice()'),'canonical microbial guilds available');
assert(lab.includes('soilWorms:site.worms.slice()'),'canonical earthworms available');
const spring94=ctx.entries.find(x=>x.n===94);assert(spring94&&spring94.season==='spring'&&spring94.vigor==='high'&&spring94.event==='none'&&spring94.root===1);
const summer95=ctx.entries.find(x=>x.n===95);assert(summer95&&summer95.season==='summer'&&summer95.vigor==='mid'&&summer95.event==='none'&&summer95.root===0);
const fall96=ctx.entries.find(x=>x.n===96);assert(fall96&&fall96.season==='fall'&&fall96.vigor==='mid'&&fall96.event==='none'&&fall96.root===1);
console.log('PASS: BASE96 seasonal, event, treatment history and canonical microbial bridge contracts');
