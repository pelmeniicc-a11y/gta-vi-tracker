import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root='public/gta-data/map';
const svg=await fs.readFile(root+'/leonida.svg','utf8');
const clip=(view,width,height)=>Buffer.from(svg.replace(/viewBox="[^"]+" width="[^"]+" height="[^"]+"/,'viewBox="'+view+'" width="'+width+'" height="'+height+'"'));
const manifest=JSON.parse(await fs.readFile('public/gta-data/manifest.json','utf8'));
const rows=JSON.parse(await fs.readFile(path.join('public/gta-data',manifest.catalog),'utf8'));
const points=rows.flatMap(r=>r.coordinates?[r.coordinates,...(r.additionalLocations||[])]:[]);
const xs=points.map(p=>(p.x+16384)/32),ys=points.map(p=>(16384-p.y)/32);
const extent=[Math.floor(Math.min(...xs)-30),Math.floor(Math.min(...ys)-30),Math.ceil(Math.max(...xs)+30),Math.ceil(Math.max(...ys)+30)];
const levels=[];
for(let z=0;z<=3;z++){
 const unit=256/2**z, minX=Math.max(0,Math.floor(extent[0]/unit)),maxX=Math.min(4*2**z-1,Math.floor(extent[2]/unit)),minY=Math.max(0,Math.floor(extent[1]/unit)),maxY=Math.min(4*2**z-1,Math.floor(extent[3]/unit));
 levels.push([minX,minY,maxX,maxY]);
 for(let x=minX;x<=maxX;x+=4)for(let y=minY;y<=maxY;y+=4){
  const nx=Math.min(4,maxX-x+1),ny=Math.min(4,maxY-y+1);
  const buffer=await sharp(clip([x*unit,y*unit,nx*unit,ny*unit].join(' '),nx*256,ny*256)).png().toBuffer();
  const jobs=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const dir=path.join(root,'tiles',String(z),String(x+i));await fs.mkdir(dir,{recursive:true});
   jobs.push(sharp(buffer).extract({left:i*256,top:j*256,width:256,height:256}).webp({quality:90}).toFile(path.join(dir,(y+j)+'.webp')));
  }await Promise.all(jobs);
 }
}
await fs.writeFile(root+'/tile-levels.json',JSON.stringify(levels));
await sharp(clip('315 395 290 186',1200,770)).webp({quality:86}).toFile(root+'/vice-dale.webp');
console.log('Rendered tile bounds',levels);
