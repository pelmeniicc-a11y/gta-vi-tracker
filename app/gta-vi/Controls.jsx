'use client';
export function Select({label,value,onChange,options,empty,...rest}) {
 return <label className="g-field"><span>{label}</span><select aria-label={label} {...rest} value={value??''} onChange={e=>onChange(e.target.value)}>{empty!==undefined&&<option value="">{empty}</option>}{options.map(o=>{const [key,text]=Array.isArray(o)?o:[o,o];return <option value={key} key={key}>{text}</option>;})}</select></label>;
}
export function Glyph({name,size=18}){
 const paths={Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',Route:'M5 18c0-6 14 0 14-7 0-5-7-2-7-6 M4 18h2v2H4z M11 3h2v2h-2z',Map:'m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3z M8 3v15 M16 6v15',Checklist:'m3 6 2 2 4-5 M12 6h9 M3 14l2 2 4-5 M12 14h9 M12 20h9',Progress:'M3 20h18 M5 16v-5 M11 16V4 M17 16V8',Coverage:'m12 2 9 5-9 5-9-5z M3 12l9 5 9-5 M3 17l9 5 9-5',pin:'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0z M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',check:'m4 12 5 5L20 6',search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M15 15l6 6'};
 return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
export function Links({urls=[]}){return <div className="g-links">{[...new Set(urls)].filter(u=>/^https?:\/\//.test(u)).map(u=><a key={u} href={u} target="_blank" rel="noreferrer">{new URL(u).hostname.replace(/^www\./,'')}</a>)}</div>;}
