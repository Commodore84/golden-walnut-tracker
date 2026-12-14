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
assert.equal(eastSources.filter(d=>d.imageVerified).length,5,'All five East sources have Wiki screenshots');
for(const d of eastSources) {
 if([3,6].includes(d.id)){
  assert.equal(d.verifiedPin?.status,'reviewed','East bush cross-referenced');
  assert.deepEqual(Array.from(d.verifiedPin.mapTiles),[43,60]);
  assert.equal(d.verifiedPin.map,'East');
 }else assert.equal(d.verifiedPin,undefined,'Interior or puzzle source has no ungrounded East pin');
}
assert.match(html,/function regionCoordinateStatus/,'Coordinate verification status visible');
assert.match(html,/const MAP_TILE_SIZE=/,'Map fallback uses native game tile dimensions');
assert.match(html,/const WIKI_IMAGE_HASHES=/,'Wiki thumbnail sources use direct static file hashes');
assert.match(html,/Schematic tile grid shown/,'Map failure has informative fallback');
assert.match(html,/CalderaDistances\.png/,'Forge map geometry linked');


const north=sources.filter(d=>d.region==='North');
const pinned=north.filter(d=>d.verifiedPin?.status==='reviewed');
assert.equal(pinned.length,18,'Sixteen North outdoor pins plus two Forge pins');
assert.equal(north.filter(d=>d.verifiedPin?.map==='Caldera').length,2,'Two Forge pins belong to Caldera map');
assert.equal(north.find(d=>d.id===68).verifiedPin,undefined,'Conflicting lava-river coordinate is not published');
assert.ok(north.find(d=>d.id===68).coordinateNote.includes('Unresolved'));
for(const d of pinned.filter(d=>d.verifiedPin.map==='North')) {
 const p=d.verifiedPin;
 assert.equal(p.map,'North');
 assert.equal(p.mapTiles[0],70);
 assert.equal(p.mapTiles[1],90);
 assert.ok(['https://stardew.app/island/walnuts','https://vestigo.gg/en/stardew-valley/island'].includes(p.coordinateSource),'Documented source for '+d.title);
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/70)<0.001,'Tile X aligns with image '+d.id);
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/90)<0.001,'Tile Y aligns with image '+d.id);
 assert.ok(p.tileX>=0&&p.tileX<70&&p.tileY>=0&&p.tileY<90);
}
for(const d of pinned.filter(d=>d.verifiedPin.map==='Caldera')){
 const p=d.verifiedPin;
 assert.deepEqual(Array.from(p.mapTiles),[48,48]);
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/48)<.001);
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/48)<.001);
}
assert.equal(sources.filter(d=>d.verifiedPin?.status==='reviewed').length,39,'Total 39 calibrated pins');
assert.equal(sources.reduce((n,d)=>n+d.count,0),130);
assert.match(html,/function openMapGroup/,'Nearby pins are grouped for touch');
assert.match(html,/verifiedMapPins\(region\)/,'North map renders pins');

for(const d of sources.filter(d=>d.type==='location')) {
 assert.ok(d.locationNote?.length>10,'Every fixed-location source has written directions: '+d.title);
}

const expectedWest = new Map([[12,[104,74]],[16,[62,76]],[17,[43,74]],[18,[30,75]],[19,[21,81]],[20,[38,56]],[22,[18,42]],[23,[25,30]],[24,[15,3]],[26,[31,24]],[27,[39,24]],[28,[54,18]],[30,[64,30]],[31,[88,14]],[32,[104,3]],[33,[75,29]]]);
const expectedSouth = new Map([[61,['South',31,5]],[63,['Southeast',25,17]],[66,['PirateCove',36,26]]]);
const westPins=sources.filter(d=>d.region==='West'&&d.verifiedPin?.status==='reviewed');
assert.equal(westPins.length,16,'West has 16 calibrated outdoor walnut locations');
const southPins=sources.filter(d=>d.region==='South'&&d.verifiedPin?.status==='reviewed');
assert.equal(southPins.length,3,'South and interiors have three map-specific coordinates');
for (const d of westPins) {
 const p=d.verifiedPin,coords=expectedWest.get(d.id);
 assert.ok(coords,'No unexplained West walnut marker: '+d.id);
 assert.equal(p.map,'West');
 assert.deepEqual([p.tileX,p.tileY],coords);
 assert.deepEqual(Array.from(p.mapTiles),[110,110]);
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/110)<.001);
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/110)<.001);
}
const dimensions={South:[43,60],Southeast:[43,60],PirateCove:[40,41]};
for (const d of southPins) {
 const p=d.verifiedPin,coords=expectedSouth.get(d.id);
 assert.ok(coords,'No unexplained South-area pin: '+d.id);
 assert.deepEqual([p.map,p.tileX,p.tileY],coords);
 assert.deepEqual(Array.from(p.mapTiles),dimensions[p.map]);
 assert.ok(Math.abs(p.x-(p.tileX+.5)*100/p.mapTiles[0])<.001);
 assert.ok(Math.abs(p.y-(p.tileY+.5)*100/p.mapTiles[1])<.001);
}
assert.equal(sources.find(d=>d.id===14).verifiedPin,undefined,'Shipwreck interior is not shown on West exterior map');
assert.equal(sources.find(d=>d.id===14).verifiedTile?.map,'IslandShipwreck');
assert.equal(sources.find(d=>d.id===64).verifiedPin,undefined,'Mermaid puzzle does not have an invented fixed-tile pin');
assert.match(html,/function changeSouthSubmap/);
assert.match(html,/function displayRegionMap/);
assert.match(html,/IslandSouthEastDistances\.png/);
assert.match(html,/Pirate_Cove\.png/);
assert.ok(!html.includes("changeSouthSubmap(\\'"),'No invalid JavaScript quoting in South map controls');

// Run 5: only Wiki filenames listed in the official category (plus the separate Banana Shrine image).
const categoryFiles = `Musselfarming.PNG|Shipwreckindoor.PNG|Walnut Harvest.png|Walnutclintgoldcoconut.png|Walnutdigsiteleft.png|Walnutdownrivervolcano.PNG|Walnuteasthiddenshrine.png|Walnuteastislandpath.PNG|Walnuteastleohut.png|Walnutfarmbeachlocation1.PNG|Walnutforge.png|Walnutgembirdshrine.PNG|Walnutgingerislandfishing.PNG|Walnuthiddennorthsouthpassage.PNG|Walnuthuntingmonsters.png|Walnutjournal10.PNG|Walnutkribbitoutside.PNG|Walnutlocation Beach curve.png|Walnutlocation Birdienorth.png|Walnutlocation dig site.png|Walnutlocation4starfish.PNG|WalnutlocationX.PNG|Walnutnorthbehidntreevolcano.png|Walnutnorthcircle1sized.PNG|Walnutnorthcircle2.PNG|Walnutnorthcircle3.png|Walnutnorthdigsiteright.png|Walnutnorthflowercircle.png|Walnutnorthhiddengrove.png|Walnutnorthhiddenpassagewest.PNG|WalnutNorthIslandDigsiteRamp.png|Walnutnorthonatree.png|Walnutnorthvolcanonook.PNG|Walnutnorthweirdsoil.PNG|Walnutoutsideqi.png|Walnutpiratescovedarts.PNG|Walnutquestbirdie.PNG|Walnutroutetosimonsays.PNG|Walnutslime grove.PNG|Walnutsouthpiratecove.png|Walnutsouthyellowstarfish.png|Walnutstarfishtidepool.png|Walnuttopleftvolcano.png|Walnutwestaroundthecliff.png|Walnutwestbeachcircle.png|Walnutwestbypond.PNG|Walnutwestcircleofgrass.png|Walnutwesthiddenpath.png|Walnutwestoverlookingfarm.png|Walnutwestpathqiroom.png|Walnutwestpebblecircle.png|Walnutwesttigergrovehidden.PNG|Wanutwestexplorehidden.PNG|Whackamole.png|Banana Shrine.png`.split('|');
const knownImages = new Set(categoryFiles);
const withImages=sources.filter(d=>d.wikiImages?.length);
assert.equal(withImages.length,58,'Fifty-eight sources have Wiki image references');
for(const d of sources)for(const file of d.wikiImages||[])assert.ok(knownImages.has(file),'Image filename occurs on official Wiki: '+file);
assert.equal(sources.find(d=>d.id===4).wikiImages[0],'Banana Shrine.png');
assert.equal(sources.find(d=>d.id===9).imageContext.includes('shared'),true,'Frog reference identified as shared context');
assert.match(html,/function wikiImageUrl/,'Remote image previews use official Wiki redirect');
assert.match(html,/loading="lazy"/,'Thumbnails lazy-load');
assert.match(html,/function mapMarkerGroups/,'Cluster helper present');
assert.match(html,/function updateMapPinLayer/,'Marker layer updates after zoom');
assert.match(html,/function changeSouthSubmap/,'South maps select individually');
assert.match(html,/mapTouchMove/,'Touch gesture handlers present');
// Exercise the map logic in the same VM model as the other checks.
vm.runInContext("document.querySelector=()=>null; mapZoom=1; region='North';",context);
const northZoom1=vm.runInContext("verifiedMapPins('North')",context);
assert.ok(northZoom1.includes('openMapGroup'),'Adjacent pins group at baseline zoom');
const groupedAt1=(northZoom1.match(/openMapGroup/g)||[]).length;
vm.runInContext('mapZoom=4',context);
const northZoom4=vm.runInContext("verifiedMapPins('North')",context);
const groupedAt4=(northZoom4.match(/openMapGroup/g)||[]).length;
assert.ok(groupedAt4<=groupedAt1,'Zooming in never increases overlapping groups');
assert.ok(northZoom4.includes('detail(41)')&&northZoom4.includes('detail(67)'),'Dig Site pins separate at maximum zoom');
vm.runInContext("farm().hideDone=true; updateCount(41,1)",context);
const hidden=vm.runInContext("verifiedMapPins('North')",context);
assert.ok(!hidden.includes('detail(41)'),'Completed pin omitted with hide-collected');
vm.runInContext("farm().hideDone=false;updateCount(41,0);mapZoom=1",context);
vm.runInContext("region='South'; southSubmap='South'",context);
const southPin=vm.runInContext("verifiedMapPins('South')",context);
vm.runInContext("southSubmap='Southeast'",context);
const southeastPin=vm.runInContext("verifiedMapPins('South')",context);
vm.runInContext("southSubmap='PirateCove'",context);
const covePin=vm.runInContext("verifiedMapPins('South')",context);
assert.ok(southPin.includes('detail(61)')&&!southPin.includes('detail(63)')&&!southPin.includes('detail(66)'));
assert.ok(southeastPin.includes('detail(63)')&&!southeastPin.includes('detail(61)')&&!southeastPin.includes('detail(66)'));
assert.ok(covePin.includes('detail(66)')&&!covePin.includes('detail(63)')&&!covePin.includes('detail(61)'));
// Map touch simulation: bounds respected and zoom can reset.
const mockViewport={clientWidth:360,clientHeight:360,getBoundingClientRect:()=>({left:0,top:0})};
const mockStage={style:{}};
vm.runInContext("document.getElementById=(id)=>id==='regionalMapViewport'?__viewport:id==='regionalMapStage'?__stage:{style:{}}",vm.createContext(context));
context.__viewport=mockViewport;context.__stage=mockStage;
vm.runInContext("mapZoom=1;mapOffsetX=0;mapOffsetY=0;zoomRegionalMap(1.5)",context);
assert.ok(vm.runInContext('mapZoom',context)>1,'Zoom button increases map scale');
vm.runInContext('resetRegionalMap()',context);
assert.equal(vm.runInContext('mapZoom',context),1,'Reset restores 1× scale');

assert.match(html, /map-activity-button/,'Map activity affordance present');
assert.match(html, /function updateSearch/,'Search focus fix present');
console.log('PASS: syntax, all 130 walnuts, upgrades, prerequisites, activity counter clamping, and UI markers');
