// Zeigt, was die Suche bei typischen Eingaben (auch Tippfehlern) findet.
// Start: node tests/suche.js   oder   node tests/suche.js mesna "R 215"
const fs=require('fs');const dir=require('path').join(__dirname,'..')+'/';
let code=['js/data.js','js/graph.js','js/suche.js'].map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')+';module.exports={G:GEBAEUDE,sucheKnoten,idAusEingabe};';
const m={exports:{}};new Function('module',code)(m);const {G,sucheKnoten,idAusEingabe}=m.exports;
const qs=process.argv.slice(2).length?process.argv.slice(2):['215','r215','R 215','Raum 215','raum215','mensa','mesna','mnesa','kunstsaal','kunst saal','Kunst','wc','toilete','klo','sekretariat','sekreteriat','direktor','schulleitung','schullietung','aula','bibliothek','bibliotek','bücherei','buecherei','u29','U 29','physik','fysik','phsyik','lift','fahrstuhl','treppe','trepe','theater','teater','105','3o5','2 15','lehrerzimmer','lehrezimmer','musik','muisk','erste hilfe','sani','computer','haupteingang','hauptengang','xyzq','1','21','klassenzimmer','eltern','psychologe','hof'];
for(const q of qs){const r=sucheKnoten(G,q,true);console.log(q.padEnd(14),'=>',r.slice(0,4).map(k=>k.id).join(', ')+(r.length>4?' …('+r.length+')':''),'| eindeutig:',idAusEingabe(G,{value:q,dataset:{}},true))}
