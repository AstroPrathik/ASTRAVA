// Explicit traditional rules, not empirical predictions or Shadbala.
export const separation=(a,b)=>Math.abs(((a-b+540)%360)-180);
export function advancedIndicators(positions, placements, motion={}){
 const p=Object.fromEntries(Object.entries(positions).map(([k,v])=>[k.match(/\(([^)]+)\)/)?.[1]||k,v.siderealLongitudeDegrees]).filter(([,v])=>Number.isFinite(v)));
 const h=Object.fromEntries(Object.entries(placements).map(([k,v])=>[k.match(/\(([^)]+)\)/)?.[1]||k,v]));
 const planets={}, conjunctions=[], yogas=[];
 const limits={Mars:17,Mercury:14,Jupiter:11,Venus:10,Saturn:15};
 for(const [n,lon] of Object.entries(p)){
  const speed=motion[n]??null, retrograde=speed===null?null:speed<0;
  const limit=n==='Mercury'&&retrograde?12:n==='Venus'&&retrograde?8:limits[n];
  const distance=Number.isFinite(p.Sun)?separation(lon,p.Sun):null;
  planets[n]={dignity:h[n]?.dignity??null,speedDegreesPerDay:speed,retrograde,combustion:limit&&distance!==null?{withinLimit:distance<=limit,separation:distance,limit}:null};
 }
 const names=Object.keys(p);for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){const a=names[i],b=names[j],d=separation(p[a],p[b]);if(d<=8)conjunctions.push({planets:[a,b],separation:d});}
 const add=(name,rule)=>yogas.push({name,rule});
 const same=(a,b)=>h[a]&&h[b]&&h[a].house===h[b].house;
 const angular=(a,b)=>h[a]&&h[b]&&[0,3,6,9].includes((h[a].house-h[b].house+12)%12);
 if(angular('Jupiter','Moon'))add('Gaja Kesari','Jupiter in a whole-sign angular house from Moon; cancellation and strength not assessed.');
 if(same('Sun','Mercury'))add('Budha Aditya','Sun and Mercury share a sign; combustion and other qualifications may modify interpretation.');
 if(same('Moon','Mars'))add('Chandra Mangala','Moon and Mars share a sign (conjunction variant).');
 for(const [n,y] of Object.entries({Mars:'Ruchaka',Mercury:'Bhadra',Jupiter:'Hamsa',Venus:'Malavya',Saturn:'Shasha'})){if(h[n]&&[1,4,7,10].includes(h[n].house)&&['Own sign','Exalted sign'].includes(h[n].dignity))add(y,'Planet occupies own or exaltation sign in an angular whole-sign house; basic Mahapurusha formation only.');}
 return {planets,conjunctions,yogas,method:'Traditional screening rules: 8° conjunction threshold, conventional combustion limits, whole-sign yoga formations. Not full Shadbala; no cancellation analysis. Mean nodes remain approximate.'};
}
