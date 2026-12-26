// Small drawings for the cards of Endless Waves: one 32 x 32 picture for each, brown ink with a few flat colors.
(function(){
const S='#dfe6ea',G='#e8b63a',R='#c0452c',B='#4a6cb8',W='#8a5e3a',F='#ff9a2e',Y='#ffd95a',N='#5f9a48',P='#8a5cc0',T='#c9b79a',D='#6d7078';
const p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`,c=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`,l=(d,w=2.4,s='#3b2414')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
const flame=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${p('M0 7C-5 7-6 3-4-1-3 1-2 1-2 0-3-4 0-7 2-9 1-5 6-3 5 2 5 5 3 7 0 7z',F)}${p('M0 6C-2.500 6-2.500 3-1 1 0 2 1 0 1-1 3 2 3 6 0 6z',Y,'stroke="none"')}</g>`;
const arrow=(a,b,q,d,f=S)=>{const L=Math.hypot(q-a,d-b),u=(q-a)/L,v=(d-b)/L;return l(`M${a} ${b}L${q-u*3} ${d-v*3}`,2)+p(`M${q} ${d}L${q-u*6-v*3.2} ${d-v*6+u*3.2}L${q-u*6+v*3.2} ${d-v*6-u*3.2}z`,f)};
const wall=(y=14)=>p(`M4 28V${y}h4v3h4v-3h4v3h4v-3h4v3h4v-3h0V28z`,T)+l(`M4 21h24M10 21v7M17 ${y+3}v4M23 21v7`,1.1);
const heart=(x,y,k,f=R)=>`<g transform="translate(${x} ${y}) scale(${k})">${p('M0 8C-9 2-9-6-4-6-1-6 0-4 0-3 0-4 1-6 4-6 9-6 9 2 0 8z',f)}</g>`;
const tower=(x,f)=>p(`M${x-4} 29V14h8v15z`,T)+p(`M${x-6} 14L${x+2} 2L${x+6} 14z`,f)+p(`M${x-1.500} 18h3v5h-3z`,Y);
const I={
 sword:p('M25 3l4 0 0 4L14 22l-4-4z',S)+p('M6 17l9 9-2 2-9-9z',G)+p('M8 22l3 3-6 5-3-3z',W),
 bow:l('M9 4Q26 9 23 27',3.4)+l('M9 4L23 27',1.1)+arrow(6,25,27,6,F),
 axes:p('M15 8C10 2 5 6 4 12c5-1 8 0 10 3z',S)+l('M8 6L24 26',2.600)+p('M17 24c5 6 10 2 11-4-5 1-8 0-10-3z',S),
 trail:p('M8 4h7v12l9 5v5H8z',W)+flame(9,25,.7)+flame(18,26,.6)+flame(26,25,.7),
 light:c(16,16,11,'#fff3c4')+c(16,16,6,Y)+l('M16 1v5M16 26v5M1 16h5M26 16h5M5 5l4 4M23 23l4 4M27 5l-4 4M9 23l-4 4',2.4,G),
 hammer:l('M9 29L19 13',3.4,W)+p('M10 5l14 7-4 8-14-7z',S)+p('M10 5l3 1.500-4 8-3-1.500zM21 10.500l3 1.500-4 8-3-1.500z',G)+l('M3 25l3 2M27 24l3 2M25 28l2 3',2,F),
 spear:l('M3 29L22 10',3,W)+p('M30 2l-3 11-8-8z',S)+p('M20 9l3 3-3 3-3-3z',R)+l('M8 13l6-6M19 24l6-6',2,Y),
 storm:p('M7 13a5 5 0 0 1 4-8 7 7 0 0 1 13 2 4.500 4.500 0 0 1 1 9H9z',D)+p('M17 14l-7 9h5l-3 8 10-11h-5l4-6z',Y),
 hounds:p('M4 14l6-3 3-7 4 5 5 1 6 4-2 4-7 1-2 9H9V21z',W)+c(19,13,1.500,'#1c1008','stroke="none"')+l('M9 20l8 2',3,R),
 might:p('M8 28V17l-3-5 3-5 3 3V6h4v4l2-4h4v5l3-1 1 9-4 9z','#f0c096')+l('M11 10v5M15 10v5M20 11v4',1.200),
 haste:p('M4 20c4-9 11-12 13-17 1 5 5 6 11 5-1 8-6 17-16 20-4 1-8-3-8-8z','#fff')+l('M9 22c5-2 9-6 12-12M12 26c5-2 10-7 12-12',1.200),
 swift:p('M10 4h8v13l9 4v5H9z',W)+l('M9 23h18',2,G)+l('M1 12h6M0 17h7M2 22h5',2,B),
 vigor:heart(16,16,1.500)+l('M7 12c0-3 3-4 5-3',2,'#ffd0c0'),
 armor:p('M16 2l12 4v9c0 8-6 12-12 15C10 27 4 23 4 15V6z',S)+p('M16 2v28c6-3 12-7 12-15V6z',B)+l('M16 2v28',1.200),
 regrow:p('M16 30C15 20 5 20 4 9c9-1 13 5 12 12 0-8 4-13 12-13-1 10-11 11-12 22z',N)+l('M16 30C15 22 10 18 8 13M17 22c1-5 5-8 8-11',1.200),
 magnet:p('M16 12C12 3 4 5 6 11c-6 2-3 10 3 8 0 6 8 7 8 1 5 4 11-1 7-5 5-4 0-11-5-7 0-5-5-5-3 4z',N)+l('M16 15q0 9 6 14',2.400),
 reach:l('M3 29L25 7',2.800,W)+p('M30 2l-2 10-8-8z',S)+l('M4 12a12 12 0 0 1 8-8M20 28a12 12 0 0 0 8-8',2,G),
 luck:p('M2 16C8 6 24 6 30 16 24 26 8 26 2 16z','#fff')+c(16,16,6,B)+c(16,16,2.500,'#1c1008','stroke="none"')+c(18,14,1.300,'#fff','stroke="none"'),
 cry:p('M3 12l5-1L25 3v24L8 20l-5-1z',G)+l('M28 9q4 7 0 14',2.400,R)+p('M9 21l5 2v7h-5z',W),
 leech:p('M16 2C21 10 26 14 26 20a10 10 0 0 1-20 0C6 14 11 10 16 2z',R)+l('M11 20a5 5 0 0 0 5 5',2,'#ffb9a4'),
 banner:l('M7 2v28',2.800,W)+p('M7 4h20l-5 6 5 7H7z',B)+c(14,10.500,3,G),
 mason:p('M5 3h14v9H5z',D)+l('M12 12L25 29',4,'#3b2414')+l('M12 12L25 29',2,W)+p('M19 5l5 2-1 4-4 1z',D),
 life:heart(16,18,1.300,Y)+p('M4 12C1 7 2 3 2 3s6 0 8 5zM28 12c3-5 2-9 2-9s-6 0-8 5z','#fff'),
 feast:p('M5 19C5 8 27 8 27 19z',R)+p('M2 20h28l-4 6H6z',S)+l('M11 12l3 5M17 10l2 6',1.200),
 walls:wall(9)+p('M23 3l-5 7h3v6h4v-6h3z',N),
 sharp:arrow(5,27,27,5,F)+l('M4 16l3-3M16 28l-3 3',2,G)+p('M4 28l1-7 6 6z',B),
 quick:arrow(3,11,22,4)+arrow(3,20,26,13)+arrow(3,29,30,22),
 far:p('M8 29l2-14h8l2 14z',W)+p('M6 11h16v5H6z',W)+l('M9 24h10M12 16l6 13',1.200)+arrow(15,8,30,3,F),
 pitch:p('M5 12h22l-3 15H8z',D)+p('M4 9h24v4H4z',D)+flame(16,6,.9),
 oil:p('M6 3h16l-2 9H8z',D)+p('M17 12c0 5 3 5 3 10a4 4 0 0 1-8 0c0-5 2-5 1-10z',F)+flame(7,25,.6)+flame(25,25,.6),
 thorns:wall(16)+p('M5 15L7 4l3 11zM13 15l3-13 3 13zM22 15l3-11 2 11z',S),
 keep:tower(8,R)+tower(25,B)+p('M11 29V10h10v19z',T)+p('M9 11L18 0l5 11z',B)+p('M14 21h4v8h-4z',W),
 keepbow:p('M8 29V15h16v14z',T)+p('M6 11h4v3h3v-3h6v3h3v-3h4v6H6z',T)+arrow(13,9,3,2,F)+arrow(19,9,29,2,F),
 masons:p('M3 18h12v6H3zM17 18h12v6H17zM10 11h12v6H10zM10 25h12v5H10z',T)+c(24,6,4.500,Y)+c(26,4.500,4,'#fbf0d4','stroke="none"'),
 mud:p('M2 22c4-6 9-3 13-5s11-1 15 5c-3 7-25 8-28 0z','#7a5638')+l('M8 22c3 2 6 0 9 1M19 21c2 1 4 0 6 1',1.300)+p('M11 3h6v10l6 3v3H11z',W),
 guards:p('M9 14a7 7 0 0 1 14 0v5H9z',S)+p('M12 14h8v6h-8z','#f0c096')+p('M15 1h2l2 6h-6z',R)+p('M6 21h20v9H6z',R),
 drill:p('M9 13a7 7 0 0 1 14 0v5H9z',S)+p('M12 13h8v6h-8z','#f0c096')+l('M6 30l10-7 10 7M6 25l10-6 10 6',2.800,G),
 shrine:p('M4 21h24l-3 9H7z',T)+p('M7 21c1-4 17-4 18 0z','#7fd3f0')+l('M16 19V8M16 9c-1-5-6-5-7 0M16 9c1-5 6-5 7 0',2.200,'#59b7e0'),
 tower:p('M10 29V14h12v15z',T)+p('M7 11h4v3h3v-3h4v3h3v-3h4v6H7z',T)+p('M9 11L20 0l4 11z',R)+p('M14.500 20h3v5h-3z',Y),
 archers:c(8,9,4,B)+p('M3 27V16h10v11z',B)+c(24,9,4,B)+p('M19 27V16h10v11z',B)+c(16,7,4,B)+p('M11 28V14h10v14z',B)+arrow(12,22,22,12,F),
 spikes:p('M2 29L9 5l4 24zM11 29l6-27 4 27zM20 29l8-22 2 22z',W)+l('M2 26h28',2.400),
 stones:p('M3 21h12v8H3zM17 21h12v8H17zM10 12h12v8H10z',T)+l('M16 9V2M12 5l4-4 4 4',2.400,N),
 ballista:l('M5 7Q16 17 27 7',3.400,W)+l('M5 7L16 26 27 7',1.200)+arrow(16,29,16,1,F)+p('M12 22h8v8h-8z',W),
 mage:p('M10 30l3-16h6l3 16z','#b3a5c4')+p('M8 14L18 1l6 13z',P)+p('M27 9l-5 8h3l-2 7 7-10h-4l3-5z',Y),
 catapult:p('M4 24h20v4H4z',W)+l('M10 25L25 9',3,W)+c(26,8,4,F)+c(9,28,3.500,D)+c(21,28,3.500,D)+l('M15 24V13',2.600,W),
 fire:p('M6 17h20l-5 7H11zM13 24h6v6h-6z',G)+flame(16,9,1.300),
 mend:p('M10 29V10h12v19z',T)+p('M8 11L17 1l6 10z',B)+heart(24,23,.8),
 frostult:l('M16 2v28M4 9l24 14M28 9L4 23',2.8,'#59b7e0')+l('M12 4l4 4 4-4M12 28l4-4 4 4M3 14l5-2-1-5M29 18l-5 2 1 5M29 14l-5-2 1-5M3 18l5 2-1 5',2,'#8fd8f0')+c(16,16,3,'#fff'),
 starult:p('M20 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',Y)+l('M12 19L3 29M9 15l-6 6M17 23l-6 7',2.4,P),
 // the screen
 back:l('M20 5L9 16l11 11',4.500),moon:p('M20 3a13 13 0 1 0 9 19A11 11 0 0 1 20 3z','#dfe8ff'),sun:c(16,16,7,Y)+l('M16 1v5M16 26v5M1 16h5M26 16h5M5 5l4 4M23 23l4 4M27 5l-4 4M9 23l-4 4',2.600,G),
 castle:p('M4 29V11h4v3h3v-3h3V6h4v5h3v3h3v-3h4v18z',T)+p('M13 29v-7a3 3 0 0 1 6 0v7z',W),heart:heart(16,16,1.500),skull:p('M16 2C8 2 4 7 4 14c0 4 2 6 5 8v5h14v-5c3-2 5-4 5-8 0-7-4-12-12-12z','#f1ead2')+c(11,15,3.200,'#3b2414')+c(21,15,3.200,'#3b2414')+l('M13 27v-4M19 27v-4M16 19v2',1.600),
 pause:p('M8 5h6v22H8zM18 5h6v22h-6z','#40291a','stroke="none"'),undo:l('M8 6L3 12l6 5M4 12h14a8 8 0 0 1 0 15H9',3),bin:p('M7 10h18l-2 19H9z',S)+l('M5 9h22M12 5h8M13 14v10M19 14v10',2),erase:p('M12 28L3 19 17 5l11 11-12 12z','#f0a8a0')+l('M9 13l11 11M12 28h16',2),
 wall:wall(12),gate:p('M3 29V8h5v3h4V8h8v3h4V8h5v21z',T)+p('M10 29V19a6 6 0 0 1 12 0v10z',W)+l('M16 14v15',1.200),archer:wall(18)+c(16,8,4,B)+p('M12 18v-6h8v6z',B)+arrow(19,13,29,5,F),guard:p('M5 29V16h22v13z','#d9c7a2')+p('M2 17L14 3l16 14z',R)+p('M12 21h7v8h-7z',W),
 mirror:l('M16 2v28',1.600)+p('M12 8v16L3 24zM20 8v16l9 0z',B),trophy:p('M9 3h14v9c0 5-3 8-7 8s-7-3-7-8z',G)+l('M9 6H4c0 6 2 8 6 8M23 6h5c0 6-2 8-6 8M16 20v6',2.400,G)+p('M10 26h12v4H10z',W),dice:p('M5 5h22v22H5z','#fff')+c(11,11,2.200,'#3b2414')+c(21,21,2.200,'#3b2414')+c(16,16,2.200,'#3b2414')+c(21,11,2.200,'#3b2414')+c(11,21,2.200,'#3b2414')};
window.WavesIcon=(k,z=32)=>`<svg class="ic" width="${z}" height="${z}" viewBox="0 0 32 32" stroke="#3b2414" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${I[k]||''}</svg>`;window.WavesIcon.all=I})();
