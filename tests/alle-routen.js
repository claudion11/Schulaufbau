// Prüft ALLE Routen zwischen allen Orten: gibt es einen Weg, finden Dijkstra und A*
// dieselbe Länge, klappt die Textanleitung? Start: node tests/alle-routen.js (ca. 3 Min.)
const fs=require('fs');const dir=require('path').join(__dirname,'..')+'/';
let code=['js/data.js','js/graph.js','js/dijkstra.js','js/astar.js','js/anleitung.js'].map(f=>fs.readFileSync(dir+f,'utf8')).join('\n');
code+='\n;module.exports={GEBAEUDE,dijkstra,astar,erstelleAnleitung,pruefeDaten,dijkstraZumNaechsten,luftlinieIstSicher};';
const m={exports:{}};new Function('module','console',code)(m,console);
const {GEBAEUDE:G,dijkstra,astar,erstelleAnleitung,pruefeDaten,dijkstraZumNaechsten,luftlinieIstSicher}=m.exports;
console.log('pruefe', pruefeDaten(G), 'luftlinie sicher', luftlinieIstSicher(G));
const orte=G.knoten.filter(k=>k.typ!=='flur');
let n=0,keinWeg=[],keinBF={},diff=[],anlFehler=[],t=Date.now();
for(const a of orte)for(const b of orte){if(a===b)continue;n++;
 const d=dijkstra(G,a.id,b.id,{}),s=astar(G,a.id,b.id,{});
 if(!d){keinWeg.push(a.id+'>'+b.id);continue;}
 if(!s||Math.abs(d.laenge-s.laenge)>0.01)diff.push(a.id+'>'+b.id+' '+d.laenge+'/'+(s&&s.laenge));
 try{const an=erstelleAnleitung(G,d.weg);if(!an.length||an.some(x=>!x.text||/undefined|NaN/.test(x.text)))anlFehler.push(a.id+'>'+b.id+JSON.stringify(an.map(x=>x.text)));}catch(e){anlFehler.push(a.id+'>'+b.id+' '+e.message)}
 if(a.typ!=='treppe'&&b.typ!=='treppe'){const bf=dijkstra(G,a.id,b.id,{barrierefrei:true});if(!bf){keinBF[b.id]=(keinBF[b.id]||0)+1}}
}
console.log('paare',n,'ms',Date.now()-t);
console.log('keinWeg',keinWeg.length,keinWeg.slice(0,20));
console.log('diff',diff.length,diff.slice(0,10));
console.log('anl',anlFehler.length,anlFehler.slice(0,5));
console.log('keinBF (Ziel: anzahl Starts)',JSON.stringify(keinBF));
for(const a of orte){const w=dijkstraZumNaechsten(G,a.id,k=>k.kategorie==='wc',{});if(!w)console.log('kein WC von',a.id)}
