import {advancedIndicators} from './advanced.mjs';
import * as Astronomy from 'astronomy-engine';
const NAK=['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const SIGNS=['Mesha (Aries)','Vrishabha (Taurus)','Mithuna (Gemini)','Karka (Cancer)','Simha (Leo)','Kanya (Virgo)','Tula (Libra)','Vrischika (Scorpio)','Dhanu (Sagittarius)','Makara (Capricorn)','Kumbha (Aquarius)','Meena (Pisces)'];
const norm=x=>(x%360+360)%360;
// Approximate Lahiri ayanamsa, for exploratory results only; not a certified Panchang.
function ayanamsa(date){const years=(date.getTime()-Date.UTC(2000,0,1,12))/(365.2425*86400000);return 23.85675+years*0.013969;}
// Exploratory geocentric sidereal ascendant using local apparent sidereal time,
// geographic latitude/longitude, mean obliquity, and the approximate ayanamsa.
// Not a Swiss Ephemeris / certified Lahiri ascendant; near sign boundaries verify externally.
function lagnaAt(date, place){
 const rad=Math.PI/180, lat=place.latitude*rad;
 const jd=date.getTime()/86400000+2440587.5;
 const T=(jd-2451545)/36525;
 const eps=(23+26/60+21.448/3600-(46.8150*T+0.00059*T*T-0.001813*T*T*T)/3600)*rad;
 const lst=norm(Astronomy.SiderealTime(date)*15+place.longitude)*rad;
 const tropical=norm(Math.atan2(-Math.cos(lst),Math.sin(lst)*Math.cos(eps)+Math.tan(lat)*Math.sin(eps))/rad+180);
 const sidereal=norm(tropical-ayanamsa(date));
 const signIndex=Math.floor(sidereal/30);
 const rulers=['Mangal (Mars)','Shukra (Venus)','Budh (Mercury)','Chandra (Moon)','Surya (Sun)','Budh (Mercury)','Shukra (Venus)','Mangal (Mars)','Guru (Jupiter)','Shani (Saturn)','Shani (Saturn)','Guru (Jupiter)'];
 const degreeInSign=sidereal%30;
 return {rashi:SIGNS[signIndex],signIndex:signIndex+1,degreeInSign:Number(degreeInSign.toFixed(3)),siderealLongitudeDegrees:Number(sidereal.toFixed(4)),lord:rulers[signIndex],method:'Exploratory ascendant from sidereal time, coordinates and approximate Lahiri ayanamsa; verify near sign boundaries with a validated ephemeris',boundaryCaution:degreeInSign<1.5||degreeInSign>28.5};
}
function moon(date){return norm(Astronomy.EclipticGeoMoon(date).lon-ayanamsa(date));}
function result(lon){const n=Math.floor(lon/(360/27));return {nakshatra:NAK[n],pada:Math.floor((lon%(360/27))/(360/108))+1,rashi:SIGNS[Math.floor(lon/30)],siderealLongitudeDegrees:Number(lon.toFixed(4))};}

// Conventional Vimshottari Dasha sequence. Dates are approximate because this beta
// uses an approximate Lahiri ayanamsa and civil-year lengths, not a validated Panchang.
const DASHA_LORDS=['Ketu','Shukra (Venus)','Surya (Sun)','Chandra (Moon)','Mangal (Mars)','Rahu','Guru (Jupiter)','Shani (Saturn)','Budh (Mercury)'];
const DASHA_YEARS=[7,20,6,10,7,18,16,19,17];
const YEAR_MS=365.2425*86400000;
function dashaAtBirth(moonLon,birthDate,atDate=new Date()){
 const nakSize=360/27, index=Math.floor(moonLon/nakSize), frac=(moonLon-index*nakSize)/nakSize;
 const first=index%9, firstDuration=DASHA_YEARS[first]*YEAR_MS;
 let start=birthDate.getTime()-frac*firstDuration;
 let i=first;
 // Iterate forward to the current time, with a guard for dates outside normal human lifespans.
 for(let j=0;j<90;j++){
  const length=DASHA_YEARS[i]*YEAR_MS,end=start+length;
  if(atDate.getTime()<end){
   const elapsed=Math.max(0,atDate.getTime()-start);
   let subStart=start;
   let sub=null;
   for(let k=0;k<9;k++){
    const subIdx=(i+k)%9,subEnd=subStart+length*(DASHA_YEARS[subIdx]/120);
    if(atDate.getTime()<subEnd||k===8){sub={lord:DASHA_LORDS[subIdx],start:new Date(subStart).toISOString().slice(0,10),end:new Date(subEnd).toISOString().slice(0,10)};break;}
    subStart=subEnd;
   }
   return {mahadasha:{lord:DASHA_LORDS[i],start:new Date(start).toISOString().slice(0,10),end:new Date(end).toISOString().slice(0,10)},antardasha:sub,method:'Traditional Vimshottari 120-year cycle from approximate sidereal Moon Nakshatra; exploratory dates only, not verified Panchang'};
  }
  start=end;i=(i+1)%9;
 }
 return null;
}

const cache=new Map();
async function locate(city, selected){
  const parts=String(city||'').split(',').map(x=>x.trim()).filter(Boolean);
  const [cityName,stateName,countryName]=parts;
  if(!cityName)throw Error('Enter a birth city.');
  const key=parts.join(', ').toLowerCase();
  
  const u=new URL('https://geocoding-api.open-meteo.com/v1/search');
  u.searchParams.set('name',cityName);
  u.searchParams.set('count','100');
  u.searchParams.set('language','en');
  u.searchParams.set('format','json');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  let r;
  try{r=await fetch(u,{signal:controller.signal})}finally{clearTimeout(timer)}
  if(!r.ok)throw Error('Birth city lookup is temporarily unavailable.');
  const data=await r.json();
  const options=data.results||[];
  if(!options.length)throw Error('Birth city not found. Check the spelling.');
  const norm=s=>String(s||'').toLocaleLowerCase('en').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const matches=options.filter(x=>norm(x.name)===norm(cityName)&&(!stateName||(norm(x.admin1)===norm(stateName)))&&(!countryName||(norm(x.country)===norm(countryName)||norm(x.country_code)===norm(countryName))));
  if(!matches.length)throw Error('Could not confirm '+parts.join(', ')+'. Check the city, state and country.');
  const candidates=matches.filter(x=>x.timezone&&Number.isFinite(x.latitude)&&Math.abs(x.latitude)<=90&&Number.isFinite(x.longitude)&&Math.abs(x.longitude)<=180).map(x=>({id:String(x.id),name:[x.name,x.admin2,x.admin1,x.country].filter(Boolean).join(', '),latitude:x.latitude,longitude:x.longitude,timezone:x.timezone}));
  const chosen=selected?matches.find(x=>String(x.id)===String(selected)&&candidates.some(c=>c.id===String(x.id))):null;
  if(!chosen)return {needsConfirmation:true,candidates};
  if(!chosen.timezone)throw Error('No time zone found for the birth city.');
  const place={name:[chosen.name,chosen.admin1,chosen.country].filter(Boolean).join(', '),latitude:chosen.latitude,longitude:chosen.longitude,timezone:chosen.timezone,ambiguous:false,otherMatches:matches.slice(1,4).map(x=>[x.name,x.admin1,x.country].filter(Boolean).join(', '))};
  cache.set(key,place);
  if(cache.size>100)cache.delete(cache.keys().next().value);
  return place;
}
function parts(date,tz){const p=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);return Object.fromEntries(p.map(x=>[x.type,Number(x.value)]));}
function localToUtc(dob,time,tz){
 const [y,m,d]=dob.split('-').map(Number),[h,min]=time.split(':').map(Number);const wanted=Date.UTC(y,m-1,d,h,min);
 const offsets=new Set();for(let i=-36;i<=36;i+=3){const t=wanted+i*3600000,p=parts(new Date(t),tz);offsets.add(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t);}
 const matches=[...offsets].map(o=>wanted-o).filter(t=>{const p=parts(new Date(t),tz);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)===wanted;});
 if(matches.length!==1)throw Error(matches.length?'Birth time occurs twice due to a clock change. Please consult a practitioner to resolve the offset.':'Birth time does not exist in this time zone due to a clock change. Check the entered time.');return new Date(matches[0]);}

function exploratoryPanchanga(date, tz){
 const sun=norm(Astronomy.Ecliptic(Astronomy.GeoVector('Sun',date,true)).elon-ayanamsa(date));
 const mlon=moon(date), phase=norm(mlon-sun), sum=norm(mlon+sun);
 const tithiIndex=Math.floor(phase/12), yogaIndex=Math.floor(sum/(360/27));
 const tithis=['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima / Amavasya'];
 const yogas=['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyan','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
 const karanas=['Bava','Balava','Kaulava','Taitila','Garaja','Vanija','Vishti'];
 const half=Math.floor(phase/6), karana=half===0?'Kimstughna':half>=57?['Shakuni','Chatushpada','Naga'][Math.min(2,half-57)]:karanas[(half-1)%7];
 return {vara:new Intl.DateTimeFormat('en-IN',{weekday:'long',timeZone:tz}).format(date),tithi:(tithiIndex<15?'Shukla ':'Krishna ')+(tithiIndex===14?'Purnima':tithiIndex===29?'Amavasya':tithis[tithiIndex%15]),yoga:yogas[yogaIndex],karana, nakshatra:result(mlon).nakshatra,method:'Exploratory instant-of-birth calculations with approximate Lahiri correction; not a certified local Panchanga. This is the instant-of-birth view; see the separate birth-date sunrise calculation when available.'};
}
function planetary(date){const out={};for(const [label,body] of [['Surya (Sun)','Sun'],['Budh (Mercury)','Mercury'],['Shukra (Venus)','Venus'],['Mangal (Mars)','Mars'],['Guru (Jupiter)','Jupiter'],['Shani (Saturn)','Saturn']]){try{const lon=norm(Astronomy.Ecliptic(Astronomy.GeoVector(body,date,true)).elon-ayanamsa(date));out[label]={rashi:SIGNS[Math.floor(lon/30)],siderealLongitudeDegrees:Number(lon.toFixed(3))};}catch{}}const t=(date.getTime()-Date.UTC(2000,0,1,12))/(36525*86400000);const node=norm(125.04452-1934.136261*t+0.0020708*t*t+t*t*t/450000-ayanamsa(date));for(const [label,lon] of [["Rahu",node],["Ketu",norm(node+180)]])out[label]={rashi:SIGNS[Math.floor(lon/30)],siderealLongitudeDegrees:Number(lon.toFixed(3)),method:"Approximate mean lunar node"};return out;}
// Whole-sign houses: the sidereal Lagna sign is house 1, and subsequent signs
// become houses 2..12. These are NOT quadrant cusps or validated bhava chalit.
function wholeSignHouses(lagna, planetarySigns, moonData){
 if(!lagna || !planetarySigns)return null;
 const signs=SIGNS.map((rashi,i)=>({house:((i-(lagna.signIndex-1)+12)%12)+1,rashi,planets:[]}));
 const placements={};
 const all={...planetarySigns};
 if(moonData)all['Chandra (Moon)']={rashi:moonData.rashi,siderealLongitudeDegrees:moonData.siderealLongitudeDegrees};
 for(const [planet,position] of Object.entries(all)){
  const idx=SIGNS.indexOf(position.rashi);
  if(idx<0)continue;
  const house=((idx-(lagna.signIndex-1)+12)%12)+1;
  placements[planet]={house,rashi:position.rashi,method:'whole-sign'};
  signs[idx].planets.push(planet);
 }
 // Classical sign dignity and whole-sign Parashari aspects (not degree-based strength).
 const rules={Sun:[0,6,[4]],Moon:[1,7,[3]],Mars:[9,3,[0,7]],Mercury:[5,11,[2,5]],Jupiter:[3,9,[8,11]],Venus:[11,5,[1,6]],Saturn:[6,0,[9,10]]};
 for(const [planet,v] of Object.entries(placements)){
  const n=planet.match(/\(([^)]+)\)/)?.[1]||planet, r=rules[n], idx=SIGNS.indexOf(v.rashi);
  v.dignity=r?(idx===r[0]?'Exalted sign':idx===r[1]?'Debilitated sign':r[2].includes(idx)?'Own sign':'Other sign'):'Not assigned (node traditions differ)';
  const offsets=n==='Mars'?[3,6,7]:n==='Jupiter'?[4,6,8]:n==='Saturn'?[2,6,9]:r?[6]:[];
  v.aspectHouses=offsets.map(o=>(v.house-1+o)%12+1);
  v.conjunctions=Object.keys(placements).filter(k=>k!==planet&&placements[k].house===v.house);
 }
 return {system:'Sidereal whole-sign (Rashi chart), exploratory',houses:signs.sort((a,b)=>a.house-b.house),planetPlacements:placements,note:'Each entire zodiac sign is one house, starting with Lagna. Not a Bhava Chalit or cusp-based house calculation. Approximate Lagna/planet longitudes may shift these results, especially near sign boundaries. Rahu and Ketu use approximate mean lunar nodes.'};
}
// D9 harmonic mapping and equal-bhava (ascendant-centred) Chalit variant.
export function supplementaryCharts(lagna, planets, moonData){
 const all={...planets,'Chandra (Moon)':moonData};
 const d9=x=>Math.floor(norm(x)*9/30)%12;
 const asc=d9(lagna.siderealLongitudeDegrees);
 const navamsa={method:'Traditional Navamsa D9; approximate input longitudes',lagna:SIGNS[asc],placements:{}};
 const bhavaChalit={method:'Equal bhava, ascendant as first house midpoint; not Sripati or quadrant houses',houses:[],placements:{}};
 for(let i=0;i<12;i++)bhavaChalit.houses.push({house:i+1,midpoint:norm(lagna.siderealLongitudeDegrees+30*i),start:norm(lagna.siderealLongitudeDegrees+30*i-15)});
 for(const [name,v] of Object.entries(all)){
  const x=v?.siderealLongitudeDegrees;if(!Number.isFinite(x))continue;
  const sign=d9(x);navamsa.placements[name]={rashi:SIGNS[sign],house:(sign-asc+12)%12+1};
  bhavaChalit.placements[name]={house:Math.floor(norm(x-lagna.siderealLongitudeDegrees+15)/30)+1,rashi:v.rashi};
 }
 return {navamsa,bhavaChalit};
}
function sunrisePanchanga(start,end,place){
 try{const observer=new Astronomy.Observer(place.latitude,place.longitude,0);const rise=Astronomy.SearchRiseSet('Sun',observer,+1,start,2);if(!rise||rise.date>end)return null;return {...exploratoryPanchanga(rise.date,place.timezone),sunrise:rise.date.toISOString(),localSunrise:new Intl.DateTimeFormat('en-IN',{timeZone:place.timezone,hour:'2-digit',minute:'2-digit'}).format(rise.date),method:'Approximate local birth-date sunrise, standard sea-level horizon; not certified Panchanga'};}catch{return null;}
}
function advancedAt(date,place){
 const positions={...planetary(date),'Chandra (Moon)':result(moon(date))};
 const before=planetary(new Date(date.getTime()-43200000)),after=planetary(new Date(date.getTime()+43200000));
 const motion={};for(const [k,v] of Object.entries(before)){const n=k.match(/\(([^)]+)\)/)?.[1]||k;if(after[k])motion[n]=((after[k].siderealLongitudeDegrees-v.siderealLongitudeDegrees+540)%360)-180;}
 motion.Moon=((moon(new Date(date.getTime()+43200000))-moon(new Date(date.getTime()-43200000))+540)%360)-180;
 return advancedIndicators(positions,wholeSignHouses(lagnaAt(date,place),positions,positions['Chandra (Moon)']).planetPlacements,motion);
}
export async function vedicProfile(p){const place=await locate([p.birthCity,p.birthState,p.birthCountry].filter(Boolean).join(', ')||p.city,p.birthplaceId);if(place.needsConfirmation)return {needsConfirmation:true,placeCandidates:place.candidates,notCalculated:['Birthplace not confirmed']};const [y,m,d]=p.dob.split('-').map(Number);const time=p.birthTime||'';if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Invalid birth time.');const start=localToUtc(p.dob,'00:00',place.timezone),end=localToUtc(p.dob,'23:59',place.timezone);const date=time?localToUtc(p.dob,time,place.timezone):null;const sample=Array.from({length:49},(_,i)=>result(moon(new Date(start.getTime()+(end.getTime()-start.getTime())*i/48))));const candidates=[...new Map(sample.map(x=>[x.nakshatra+' '+x.pada,x])).values()];const stableNakshatra=sample.every(x=>x.nakshatra===sample[0].nakshatra);const stableRashi=sample.every(x=>x.rashi===sample[0].rashi);return {calculation:'Astronomy Engine geocentric Moon and planets with APPROXIMATE Lahiri sidereal correction; exploratory beta, not certified ephemeris',birthplace:place.name,latitude:place.latitude,longitude:place.longitude,birthUtc:date?.toISOString(),timezone:place.timezone,placeAmbiguous:place.ambiguous,alternativePlaceMatches:place.ambiguous?place.otherMatches:[],birthTimeKnown:!!date,advanced:date?advancedAt(date,place):null,...(date?supplementaryCharts(lagnaAt(date,place),planetary(date),result(moon(date))):{}),sunrisePanchanga:sunrisePanchanga(start,end,place),lagna:date?lagnaAt(date,place):null,wholeSign:date?wholeSignHouses(lagnaAt(date,place),planetary(date),result(moon(date))):null,moon:date?result(moon(date)):null,withoutBirthTime:date?null:{nakshatra:stableNakshatra?sample[0].nakshatra:null,rashi:stableRashi?sample[0].rashi:null,possibleSamples:candidates,note:'49 evenly spaced samples cover the local birth date. Exact Pada and reliable Dasha dates require birth time; boundary uncertainty remains.'},planetarySigns:date?planetary(date):null,dasha:date?dashaAtBirth(moon(date),date):null,panchanga:date?exploratoryPanchanga(date,place.timezone):null,notCalculated:['validated Lagna','validated quadrant/Bhava Chalit houses','certified sunrise-based Panchanga','muhurta'],warning:'Lagna is an exploratory calculation using approximate Lahiri correction; verify near sign boundaries. Dasha dates are exploratory and can shift with birth-time, ayanamsa and ephemeris differences. Whole-sign houses are calculated provisionally from the exploratory Lagna and sign placements; never invent missing houses or claim validated Bhava Chalit cusps. Birthplace is explicitly selected from geocoding results; coordinates represent the locality, not necessarily the exact birth facility.'};}

export function currentTransits(date=new Date()){return {instant:date.toISOString(),moon:result(moon(date)),planetarySigns:planetary(date),method:"Approximate Lahiri geocentric positions at current instant; not certified ephemeris"};}
