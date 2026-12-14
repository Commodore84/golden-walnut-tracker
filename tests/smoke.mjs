// Dependency-free smoke checks for the browser-based walnut tracker.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(html, /<title>Golden Walnut Tracker<\/title>/);
const match = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(match, 'One inline script must exist');
new vm.Script(match[1], {filename:'index-inline.js'});
// Execute the application model without rendering browser UI.
const script = match[1].replace(/document\.getElementById\('tabs'\)\.addEventListener\([\s\S]*$/,'');
assert.ok(script.length < match[1].length, 'Application startup marker exists');
const storage = new Map();
const context = vm.createContext({
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
 document:{getElementById:()=>({textContent:'',style:{display:''}})},
 window:{scrollTo:()=>{}}, console,
 setTimeout:()=>1,clearTimeout:()=>{}, confirm:()=>true
});
vm.runInContext(script,context,{filename:'index-inline.js'});
const sources=vm.runInContext('SOURCES',context);
const upgrades=vm.runInContext('UPGRADES',context);
assert.equal(sources.reduce((n,d)=>n+d.count,0),130,'All 130 walnuts are accounted for');
assert.equal(new Set(sources.map(d=>d.id)).size,sources.length,'IDs unique');
assert.equal(upgrades.reduce((n,u)=>n+u.cost,0),116,'Upgrade costs complete');
assert.equal(new Set(upgrades.map(u=>u.id)).size,upgrades.length);
const known=new Set([...upgrades.map(u=>u.id),'snail','scrap4','scrap6','scrap10','forge','rain','pirates']);
for(const d of sources){
 assert.ok(d.count>=1 && d.count<=6, 'Valid source quantity: '+d.title);
 assert.ok(['location','activity'].includes(d.type),'Valid source type: '+d.title);
 assert.ok(['North','South','East','West','All'].includes(d.region),'Valid region: '+d.title);
 for(const dep of d.requires)assert.ok(known.has(dep),'Known prerequisite: '+dep);
}
for(const u of upgrades)for(const dep of u.requires)assert.ok(known.has(dep),'Known upgrade prerequisite: '+dep);
vm.runInContext('draw=()=>{};detail=()=>{}',context);
assert.equal(vm.runInContext('collected()',context),0);
vm.runInContext('updateCount(2,3)',context);
assert.equal(vm.runInContext('collected()',context),3);
vm.runInContext('updateCount(2,999)',context);
assert.equal(vm.runInContext('collected()',context),5,'Counter enforces source cap');
vm.runInContext('updateCount(2,-4)',context);
assert.equal(vm.runInContext('collected()',context),0,'Counter never goes negative');
const east=sources.filter(d=>d.region==='East');
assert.equal(east.length,5,'Five East walnut sources');
assert.equal(east.reduce((n,d)=>n+d.count,0),11,'East accounts for eleven walnuts');
for(const d of east) {
 assert.ok(d.locationNote?.length>25,'East source has precise written directions: '+d.title);
 assert.ok(d.detail?.length>45,'East source has useful collection instructions: '+d.title);
}
assert.match(html,/function verifiedRegionGuide/,'Wiki guide available');
assert.match(html,/function openOnMap/,'Planner can open mapped source');
assert.match(html,/function mapTouchMove/,'Touch pan and pinch handling present');
assert.match(html,/function zoomRegionalMap/,'Zoom buttons supported');
assert.match(html,/function verifiedMapPins/,'Reviewed-only map pins supported');
assert.match(html,/d\.verifiedPin\.status==='reviewed'/,'Unreviewed map coordinates cannot render');

for(const d of sources)assert.equal(d.pos,undefined,'No synthetic coordinates: '+d.title);
const eastSources=sources.filter(d=>d.region==='East');
assert.equal(eastSources.length,5);
assert.equal(eastSources.filter(d=>d.imageVerified).length,4,'Four official East screenshots matched');
for(const d of eastSources) {
 assert.equal(d.coordinateStatus,'unverified','East positions remain unverified');
 assert.equal(d.verifiedPin,undefined,'No speculative East marker may render');
}
assert.match(html,/function regionCoordinateStatus/,'Coordinate verification status visible');

const north=sources.filter(d=>d.region==='North');
const pinned=north.filter(d=>d.verifiedPin?.status==='reviewed');
assert.equal(pinned.length,16,'Sixteen North outdoor pins backed by game-tile evidence');
assert.equal(north.filter(d=>d.verifiedTile?.map==='Caldera').length,2,'Two Forge pins belong to separate Caldera map');
assert.equal(north.find(d=>d.id===68).verifiedPin,undefined,'Conflicting lava-river coordinate is not published');
assert.ok(north.find(d=>d.id===68).coordinateNote.includes('disagree'));
for(const d of pinned) {
 const p=d.verifiedPin;
 assert.equal(p.map,'North');
 assert.equal(p.mapTiles[0],70);
 assert.equal(p.mapTiles[1],90);
 assert.ok(['https://stardew.app/island/walnuts','https://vestigo.gg/en/stardew-valley/island'].includes(p.coordinateSource),'Documented source for '+d.title);
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/70)<0.001,'Tile X aligns with image '+d.id);
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/90)<0.001,'Tile Y aligns with image '+d.id);
 assert.ok(p.tileX>=0&&p.tileX<70&&p.tileY>=0&&p.tileY<90);
}
assert.equal(sources.reduce((n,d)=>n+d.count,0),130);
assert.match(html,/function openMapGroup/,'Nearby pins are grouped for touch');
assert.match(html,/verifiedMapPins\(region\)/,'North map renders pins');

for(const d of sources.filter(d=>d.type==='location')) {
 assert.ok(d.locationNote?.length>10,'Every fixed-location source has written directions: '+d.title);
}

assert.match(html, /map-activity-button/,'Map activity affordance present');
assert.match(html, /function updateSearch/,'Search focus fix present');
console.log('PASS: syntax, all 130 walnuts, upgrades, prerequisites, activity counter clamping, and UI markers');
