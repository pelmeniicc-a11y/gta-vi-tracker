import guides from './weapon-guides.json';
import './weapon-guide.css';

export function guideText(row){
 const g=guides[row.id];
 return g?[g.type,g.buy,g.ammo,...(g.pickups||[])].join(' '):'';
}

export default function WeaponGuide({row}){
 if(!row.subcategory?.startsWith('Weapons · '))return null;
 const g=guides[row.id];
 const source=g?.source||row.sources?.find(url=>url.startsWith('https://'));
 return <div className="weapon-guide">
   <h3>How to obtain</h3>
   {g?.pickups&&<><strong>Find one at any of these locations</strong>
    <ul>{g.pickups.map(place=><li key={place}>{place}</li>)}</ul></>}
   <div>{g?.buy||row.region||row.walkthrough||'Acquisition details not yet documented.'}</div>
   {g?.note&&<p>{g.note}</p>}
   {g&&<>
    <h3>Performance <small>out of 10</small></h3>
    {Object.entries(g.ratings).map(([label,value])=><div className="weapon-score" key={label}>
      <span>{label}</span><meter min="0" max="10" value={value} aria-label={label}/><b>{value.toFixed(1)}</b>
    </div>)}
    <h3>Specifications</h3>
    <dl>{Object.entries({Type:g.type,Price:g.price,Capacity:g.capacity+' '+(g.capacity===1?'round':'rounds'),Ammo:g.ammo}).map(([label,value])=>value&&
     <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   </>}
   <small>{g?'Community-reported · ':'Ratings unavailable · '}{source&&<a href={source} target="_blank" rel="noopener noreferrer">{g?'Game Log (Japanese) ↗':'Catalog source ↗'}</a>}</small>
 </div>;
}
