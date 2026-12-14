/* Original SVG geometry. Rendering accepts illustrative attributes only. */
const species = {
  cosmos: { name: "波斯菊", leaf: "#718d58", vein: "#4e6f45", size: 1, bud: "#c7808d" },
  sunflower: { name: "向日葵", leaf: "#789754", vein: "#536d3f", size: 1.06, bud: "#c59849" },
  lavender: { name: "薰衣草", leaf: "#7a9772", vein: "#57766a", size: .92, bud: "#8877a3" },
  tulip: { name: "郁金香", leaf: "#6c9567", vein: "#486e4c", size: .94, bud: "#b66c6c" }
};
const health = ["健康", "轻度衰败", "重度衰败"];
const grow = { seed: "种子", sprout: "幼苗", growing: "成长", mature: "成熟" };

function petalRing(count, shape, x, y) {
  return Array.from({length: count}, (_, i) =>
    '<path d="' + shape + '" transform="translate(' + x + ' ' + y + ') rotate(' + (i * 360 / count) + ')"/>'
  ).join("");
}

function flower(kind, open, dry) {
  if (dry) return '<g fill="#9e7d59" stroke="#705b44" stroke-width="1.4"><path d="M0 6Q-13-14-17-4-19 9-5 13L0 6Z"/><path d="M0 6Q5-11 15 1l-4 10Z"/><path d="M-2 6l12 12-4 5-9-10Z"/></g>';
  if (!open && kind !== "lavender") return '<path d="M-9 9Q-13-5-5-13 0-18 4-11 13-4 9 8 0 15-9 9Z" fill="' + species[kind].bud + '" stroke="#6d7453" stroke-width="1.3"/><path d="M-9 7 0 13 9 7" fill="none" stroke="#67834f" stroke-width="2"/>';
  if (kind === "cosmos") return '<g fill="#cd889e" stroke="#99586f" stroke-width=".9">' + petalRing(8,"M-4 1Q-17-13-13-24-7-29 2-26 14-27 13-18 12-10 4 1Z",0,0) + '</g><circle r="8" fill="#dfb85f" stroke="#9b734c"/><circle r="4" fill="#977347"/>';
  if (kind === "sunflower") return '<g fill="#deb458" stroke="#ad8239" stroke-width="1">' + petalRing(13,"M-3 4Q-15-14-8-32-5-39 0-38 9-30 9-19 9-7 4 4Z",0,0) + '</g><circle r="17" fill="#805c43" stroke="#654a37" stroke-width="2"/><circle r="13" fill="#9b7650"/><g fill="#e0bd75"><circle cx="-6" cy="-2" r="1.3"/><circle cx="3" cy="-7" r="1.2"/><circle cx="7" cy="3" r="1.4"/><circle cx="-3" cy="6" r="1.3"/><circle r="1.4"/></g>';
  if (kind === "lavender") {
    const florets = [-22,-14,-6,2,10,18].map((y,i) => '<g transform="translate(0 '+y+')"><ellipse cx="-4" cy="1" rx="' +(4+i*.52)+'" ry="3.7" transform="rotate(27)"/><ellipse cx="4" rx="'+(4+i*.52)+'" ry="3.5" transform="rotate(-29)"/></g>').join("");
    return '<g transform="scale('+(open?"1.22 1.12":".75 .87")+')" fill="'+(open ? "#aa96bc":"#8e7ca6")+'" stroke="#6f5e89" stroke-width=".9">'+florets+'</g>';
  }
  return '<g stroke="#9b6558" stroke-width="1.1"><path d="M0 17Q-25 10-23-19-10-13-3-24 6-32 16-14l7-7Q28 11 0 17Z" fill="#dc908a"/><path d="M0 17Q-14 4-13-18-4-23 0-8 5-23 18-19 17 9 0 17Z" fill="#eab09c"/><path d="M1 12q10-14 9-25" fill="none" opacity=".6"/></g>';
}

function leaf(kind) {
  if(kind==="cosmos") return "M0 0Q-14-12-29-12L-24-5-40-8-34 0-45 4-32 8-25 6-29 13Q-12 14 0 0Z";
  if(kind==="sunflower") return "M0 0Q-13-25-40-18-53-11-54-5-39 20-18 14-7 11 0 0Z";
  if(kind==="lavender") return "M0 0Q-19-14-42-6-30 5-10 3Z";
  return "M0 0Q-5-23-40-36-41-9-23 5-10 7 0 0Z";
}

const plantRoot = { x: 80, y: 155 };
const plantHeight = 174;

function plant(kind, stage, damage = 0, result = "", {grounded = false, frame = "0 0 160 " + plantHeight} = {}) {
  const item = species[kind], dry = result === "wilt";
  const blossom = result === "bloom";
  const earthen = damage > 0 || dry;
  const start = '<svg class="plant" viewBox="'+frame+'" aria-hidden="true"'+(grounded?' style="--root-y:'+(plantRoot.y/plantHeight*100)+'%"':'')+'>';
  const ground = grounded ? "" : '<ellipse cx="80" cy="160" rx="37" ry="6" fill="#4d5335" opacity=".16"/>';
  const seed = '<g transform="translate('+plantRoot.x+' '+(grounded ? plantRoot.y : 152)+') rotate(-18)"><path d="M-19 2Q-21-12-7-15 9-17 19-2 23 11 7 12-9 14-19 2Z" fill="'+(earthen?"#9e7b5b":"#b88e60")+'" stroke="#725c45" stroke-width="2"/><path d="M-12-1Q-2-10 12 1" fill="none" stroke="#f3dbad" stroke-width="1.5" opacity=".75"/>'+ (damage||dry?'<path d="m-9 4 4-6 5 4 5-5 5 5m-13 3 3 2 4-5" fill="none" stroke="#614a37" stroke-width="'+(damage===2||dry?2:1)+'"/>':'')+'</g>';
  if(stage==="seed"&&dry) return start+ground+'<path d="M58 154q4-11 14-13l8 5-6 9-12 3Zm22 2 7-11 14 7 3 5-12 2Z" fill="#9a785b" stroke="#6c5541" stroke-width="1.7"/><path d="m54 158 5-2 4 1m36 1 6-1 5 1" stroke="#796147" stroke-width="1.5" fill="none"/></svg>';
  if(stage==="seed"&&!blossom) return start+ground+seed+'</svg>';
  const tier = blossom ? 3 : {sprout:1,growing:2,mature:3}[stage];
  const height = ([0,44,80,102][tier])*item.size;
  const bend = dry?37:[0,8,21][damage];
  const topX=plantRoot.x+bend, topY=152-height+(dry ? 22 : damage*4);
  const fill=dry?"#a48058":damage===2?"#a1815b":damage===1?"#9b955e":item.leaf;
  const stem=dry?"#796147":damage===2?"#846e50":item.vein;
  let leaves="";
  const count=tier===1?2:tier===2?4:6;
  for(let i=0;i<count;i++){
    const x=80+bend*(i/count)*.7, y=146-height*(i+1)/(count+1), left=i%2===0;
    const angle = (dry?-72:[17,-22,-50][damage]) + (i%3)*6;
    const scale=(tier===1?.50:tier===2?.67:.73)-(i*.035);
    leaves+='<g transform="translate('+x+' '+y+') scale('+(left?1:-1)+' 1) rotate('+angle+') scale('+scale+')"><path d="'+leaf(kind)+'" fill="'+fill+'" stroke="'+stem+'" stroke-width="1.5"/><path d="M-1 1Q-14-3-33-8" fill="none" stroke="'+stem+'" opacity=".75" stroke-width="1.4"/>'+ (damage===2||dry?'<path d="M-18 1l-4-5-4 3m5 4-5-2" stroke="'+stem+'" stroke-width="1.3" fill="none"/>':'')+'</g>';
  }
  const stalk='<path d="M'+plantRoot.x+' '+plantRoot.y+'Q'+(79+bend*.03)+' '+(148-height*.45)+' '+topX+' '+topY+'" fill="none" stroke="'+stem+'" stroke-width="'+(tier===1?3:4)+'" stroke-linecap="round"/>';
  const sides=kind==="lavender"&&tier===3&&!dry? [-1,1].map((side,i)=> '<path d="M80 146q'+(side*12)+'-47 '+(side*25)+'-73" fill="none" stroke="'+stem+'" stroke-width="2.5"/><g transform="translate('+(80+side*25)+' '+(73+i*8)+') scale(.58)">'+flower(kind,blossom,false)+'</g>').join(""):"";
  const bud=tier>=2 ? '<g transform="translate('+topX+' '+topY+') rotate('+(dry?43:damage*13)+') scale('+(blossom?0.97:tier===2?.55:.78)+')">'+flower(kind,blossom,dry)+'</g>' : '<path d="M'+topX+' '+topY+'q-8-10-15-4 3 11 15 4 7-12 17-8-1 9-17 8Z" fill="'+fill+'" stroke="'+stem+'" stroke-width="1.2"/>';
  return start+ground+(tier===1?seed:'')+stalk+sides+leaves+bud+'</svg>';
}
