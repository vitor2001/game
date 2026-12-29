(() => {
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const coupleSprite = new Image(); coupleSprite.src = 'assets/sprites/couple-walk.png';
// Use o mesmo spritesheet validado também quando parado: o arquivo idle antigo
// tinha áreas transparentes que faziam o casal desaparecer em alguns aparelhos.
const coupleIdleSprite = coupleSprite;
const memoryPhotoIndex = [0,1,2,3,4,5,6,7];
let memoryViewerOpen=false;
let animClock=0, walkFrame=0, isWalking=false, facing=1;
let musicEnabled=false, audioCtx=null, musicTimer=null, noteStep=0;
const melody=[523,659,784,659,587,698,880,698,523,659,784,988,880,784,659,587];
function playNote(freq,duration=0.22){ if(!audioCtx) return; const osc=audioCtx.createOscillator(), gain=audioCtx.createGain(); osc.type='triangle'; osc.frequency.value=freq; gain.gain.setValueAtTime(0.0001,audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.022,audioCtx.currentTime+0.025); gain.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+duration); osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime+duration+0.03); }
function toggleMusic(){ if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){notify('Áudio não disponível neste navegador.');return;}audioCtx=new AC();} if(audioCtx.state==='suspended')audioCtx.resume(); musicEnabled=!musicEnabled; const b=$('music-button'); b.classList.toggle('music-on',musicEnabled); b.setAttribute('aria-label',musicEnabled?'Desligar música':'Ligar música'); if(musicEnabled){playNote(melody[0]);musicTimer=setInterval(()=>{if(musicEnabled){playNote(melody[noteStep%melody.length]);if(noteStep%4===0)playNote(melody[noteStep%melody.length]/2,.34);noteStep++;}},310);}else{clearInterval(musicTimer);musicTimer=null;} }
const $ = id => document.getElementById(id);
const photos = [
 {src:'assets/photos/01-bosque-casal.jpg',title:'Entre hortênsias',caption:'Bosque do Silêncio — um lugar bonito, flores que ela ama e um momento só nosso.'},
 {src:'assets/photos/02-hortensias-lari.jpg',title:'A dona do jardim',caption:'Ela e as hortênsias. Acho que as duas combinam.'},
 {src:'assets/photos/03-cafe-no-chale.jpg',title:'Café sem pressa',caption:'Café da manhã no chalé. As coisas simples também viram lembranças enormes.'},
 {src:'assets/photos/04-capivari-torre.jpg',title:'Um passeio por Capivari',caption:'Mais um cantinho da viagem registrado juntinhos.'},
 {src:'assets/photos/05-capivari-passeio.jpg',title:'Ela explorando o mundo',caption:'Uma caminhada, algumas fotos e mais uma memória para guardar.'},
 {src:'assets/photos/06-carde-casal.jpg',title:'Um sonho compartilhado',caption:'Museu CARDE. Um sonho antigo meu ficou ainda mais especial porque ela estava lá.'},
 {src:'assets/photos/07-cadillac.jpg',title:'O Cadillac azul',caption:'Carros clássicos, olhos brilhando e aquela conversa inesperada com o gringo.'},
 {src:'assets/photos/08-noite-no-chale.jpg',title:'Noite no nosso chalé',caption:'Depois de um dia cheio, nosso lugar favorito era ficar ali, juntinhos.'}
];
function renderGallery(){ $('photo-grid').innerHTML=photos.map((p,i)=>`<article class="photo-card"><img src="${p.src}" alt="${p.title}" loading="eager"><div class="photo-copy"><strong>${p.title}</strong><p>${p.caption}</p></div></article>`).join(''); }
function openGallery(){renderGallery();$('gallery-panel').classList.remove('hidden');}
function closeGallery(){$('gallery-panel').classList.add('hidden');}
function openMemoryPhoto(index){const p=photos[memoryPhotoIndex[index]];if(!p)return; $('memory-photo').onerror=()=>{$('memory-photo').alt='Não foi possível carregar esta foto. Abra o álbum depois de conferir os arquivos.';};$('memory-photo').src=p.src;$('memory-photo-title').textContent=p.title;$('memory-photo-caption').textContent=p.caption;$('memory-photo-panel').classList.remove('hidden');memoryViewerOpen=true;}
function closeMemoryPhoto(){$('memory-photo-panel').classList.add('hidden');memoryViewerOpen=false;}

const startScreen = $('start-screen'), gameScreen = $('game-screen');
const dialogue = $('dialogue'), pausePanel = $('pause-panel'), chapterPanel = $('chapter-panel');
const W=960,H=640, VIEW_W=480, VIEW_H=320;
const chapters = [{
 title:'Nossa aventura', scene:'world', goal:12,
 items:['Lista do Assaí','Lanche do BK','Placa da serra','Chave do chalé','Panela de macarrão','Ingresso do CARDE','Miniatura Cadillac','Ímã de Capivari','Hortênsia azul','Foto na Ducha de Prata','Taça do fondue','Lembrança final'],
 done:'Você encontrou cada pedacinho da viagem. Mas a melhor parte nunca foi o destino: foi viver tudo isso com ela. ♡',
 intro:['Vitor: Nossa aventura começa aqui. Vamos revisitar cada cantinho?','Lari: Só se tiver flores, comida boa e muitas fotos!','Narrador: Explore o mapa, converse com as pessoas e encontre as lembranças espalhadas pelo caminho.']
}];
let chapter=0, player={x:470,y:420,dir:0}, collected=[], letterReady=false, letterTaken=false, letterPos={x:500,y:560}, activeDialog=null, dialogIndex=0, paused=false, moving={up:false,down:false,left:false,right:false}, lastTime=0, toastTimer=null, sceneObjects=[], nearbyNpc=null, worldTime=0;
const npcs=[
 {x:245,y:205,name:'Atendente do Assaí',color:'#e1a65e',lines:['Atendente: Casal em modo mercado? Essa lista parece grande!','Vitor: Estamos abastecendo para nossa viagem.','Atendente: Então levem um lanchinho para a estrada também!']},
 {x:675,y:210,name:'Senhor da Cadillac',color:'#9fbdc5',lines:['Senhor: Ah, vocês também gostam de carros clássicos?','Vitor: Esse museu era um sonho antigo meu!','Lari: Eu estava tentando escapar da conversa... mas foi engraçado.']},
 {x:790,y:490,name:'Jardineira',color:'#d8a1d1',lines:['Jardineira: Essas hortênsias ficam lindas nesta época.','Lari: Eu poderia passar o dia inteiro aqui tirando fotos!']},
 {x:535,y:580,name:'Músico do fondue',color:'#d9bd79',lines:['Músico: Uma música para acompanhar esse fondue?','Narrador: O violino, o fondue e aquela noite ficaram guardados na memória.']},
 {x:560,y:300,name:'Guia da viagem',color:'#d78b78',lines:['Guia: O segredo é não ter pressa.','Guia: Às vezes, o melhor destino é estar ao lado de quem a gente ama.']}
];
const palettes={
 market:{sky:'#b7d9d2',ground:'#8eaa79',path:'#d8c18f',accent:'#d78b78'},
 road:{sky:'#a8cbd8',ground:'#668d72',path:'#b69b76',accent:'#d9bd82'},
 cabin:{sky:'#b7cbd0',ground:'#6d9277',path:'#c9a67f',accent:'#e2b77f'},
 museum:{sky:'#a9c7d2',ground:'#7b9b7c',path:'#c9b99b',accent:'#d9a66f'},
 flowers:{sky:'#a9cbd9',ground:'#668b65',path:'#c5b18c',accent:'#c7a5d8'},
 final:{sky:'#f1b78c',ground:'#617b73',path:'#c7a17b',accent:'#f5d68e'}
};
function updateMemoryCount(){const count=`${collected.length}/${chapters[0].goal}`;$('collect-count').textContent=`♡ ${count}`;$('objective-count').textContent=count;}
function save(){localStorage.setItem('nossaViagemSave',JSON.stringify({chapter,collected,letterReady,letterTaken,letterPos}));}
function load(){try{const s=JSON.parse(localStorage.getItem('nossaViagemSave'));if(s&&Number.isInteger(s.chapter)){chapter=Math.min(s.chapter,chapters.length-1);collected=Array.isArray(s.collected)?s.collected:[];letterReady=!!s.letterReady||collected.length>=chapters[0].goal;letterTaken=!!s.letterTaken;letterPos=s.letterPos||letterPos;}}catch(e){}updateMemoryCount();}
function setChapter(n,reset=true){chapter=n;if(reset){collected=[];letterReady=false;letterTaken=false;}player={x:470,y:420,dir:0};save();$('chapter-title').textContent=chapters[chapter].title;updateMemoryCount();makeObjects();showDialog(chapters[chapter].intro);}
function makeObjects(){
 const c=chapters[0];
 const positions=[[90,190],[220,185],[465,85],[520,400],[330,320],[785,205],[845,255],[650,430],[810,520],[710,545],[520,500],[475,590]];
 sceneObjects=c.items.map((name,i)=>({x:positions[i][0],y:positions[i][1],name,got:collected.includes(name),kind:[8,9].includes(i)?'flower':i===5||i===6?'car':'memory'}));
}
function showDialog(lines){activeDialog=lines;dialogIndex=0;dialogue.classList.remove('hidden');renderDialog();}
function renderDialog(){if(!activeDialog)return;$('dialogue-name').textContent=activeDialog[dialogIndex].split(':')[0];$('dialogue-text').textContent=activeDialog[dialogIndex].includes(':')?activeDialog[dialogIndex].split(':').slice(1).join(':').trim():activeDialog[dialogIndex];}
function nextDialog(){if(!activeDialog)return;dialogIndex++;if(dialogIndex>=activeDialog.length){activeDialog=null;dialogue.classList.add('hidden');return;}renderDialog();}
$('dialogue-next').addEventListener('click',nextDialog);
function notify(t){const el=$('toast');el.textContent=t;el.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),1900);}
function roundedRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function pixelText(t,x,y,size=10,color='#fff2dc'){ctx.fillStyle=color;ctx.font=`bold ${size}px Nunito`;ctx.fillText(t,x,y);}
// Mundo em visão superior, inspirado nos RPGs portáteis clássicos.
const TILE=32;
function tile(x,y,color){ctx.fillStyle=color;ctx.fillRect(x,y,TILE,TILE);}
function drawGrass(){
 const colors=['#70a968','#76af6d','#6ba163','#7ab371'];
 for(let y=0;y<H;y+=TILE)for(let x=0;x<W;x+=TILE){
   tile(x,y,colors[((x/TILE*7+y/TILE*3)%4)|0]);
   if(((x/TILE*13+y/TILE*5)%7)<2){ctx.fillStyle='rgba(38,100,55,.22)';ctx.fillRect(x+7,y+9,3,3);ctx.fillRect(x+22,y+23,2,3);}
 }
}
function pathTile(x,y){ctx.fillStyle='#c9ae7c';ctx.fillRect(x,y,TILE,TILE);ctx.fillStyle='rgba(255,239,190,.25)';ctx.fillRect(x+5,y+6,8,3);ctx.fillRect(x+19,y+22,5,3);ctx.fillStyle='rgba(111,83,54,.12)';ctx.fillRect(x+2,y+28,11,2);}
function drawPath(){
 // Trilha sinuosa de terra atravessando o mapa
 for(let y=0;y<H;y+=TILE){let center=240+Math.sin(y/78)*42;for(let x=0;x<W;x+=TILE)if(Math.abs(x+16-center)<66)pathTile(x,y);}
}
function tree(x,y){
 // sombra e copa em camadas, estilo tile RPG
 ctx.fillStyle='rgba(34,68,43,.28)';ctx.fillRect(x+3,y+22,28,12);
 ctx.fillStyle='#315f43';ctx.fillRect(x+1,y+5,30,25);ctx.fillRect(x-4,y+11,38,17);
 ctx.fillStyle='#4e8953';ctx.fillRect(x+3,y,24,22);ctx.fillRect(x-1,y+7,32,14);
 ctx.fillStyle='#78b96b';ctx.fillRect(x+6,y+3,8,7);ctx.fillRect(x+20,y+10,7,5);
 ctx.fillStyle='#244f3b';ctx.fillRect(x+13,y+25,8,8);
}
function flowersPatch(x,y,color='#d8a5df'){
 for(let i=0;i<5;i++){let fx=x+(i%3)*8,fy=y+Math.floor(i/3)*9;ctx.fillStyle='#3f774a';ctx.fillRect(fx+3,fy+5,2,8);ctx.fillStyle=color;ctx.fillRect(fx,fy,5,5);ctx.fillRect(fx+4,fy+2,5,5);ctx.fillStyle='#f7e7a2';ctx.fillRect(fx+3,fy+2,2,2);}
}
function building(x,y,w,h,roof,label,wall='#e4d2a7'){
 ctx.fillStyle='rgba(35,53,40,.25)';ctx.fillRect(x+5,y+h-2,w,h/3);
 ctx.fillStyle=wall;ctx.fillRect(x,y+13,w,h-13);
 ctx.fillStyle='#6b5545';ctx.fillRect(x-4,y+9,w+8,8);
 ctx.fillStyle=roof;ctx.fillRect(x-5,y,w+10,15);ctx.fillRect(x+5,y-4,w-10,7);
 ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(x+4,y+2,w-12,3);
 ctx.fillStyle='#805b49';ctx.fillRect(x+w/2-8,y+h-25,16,25);
 ctx.fillStyle='#9fc9d0';ctx.fillRect(x+10,y+24,15,12);ctx.fillRect(x+w-25,y+24,15,12);
 if(label){ctx.font='bold 8px Nunito';ctx.textAlign='center';ctx.fillStyle='#fff4dc';ctx.fillText(label,x+w/2,y-8);ctx.textAlign='left';}
}
function car(x,y,color='#bd5148'){
 ctx.fillStyle='rgba(20,35,38,.25)';ctx.fillRect(x+2,y+17,37,8);
 ctx.fillStyle='#293a42';ctx.fillRect(x+3,y+5,8,18);ctx.fillRect(x+30,y+5,8,18);
 ctx.fillStyle=color;ctx.fillRect(x,y+4,40,16);ctx.fillRect(x+8,y,24,23);
 ctx.fillStyle='#9fcbd0';ctx.fillRect(x+11,y+3,18,7);ctx.fillStyle='#f3d38a';ctx.fillRect(x+2,y+7,4,4);ctx.fillRect(x+34,y+7,4,4);
}
function drawSceneLandmarks(){
 // Bairro da partida: mercado e lanchonete
 building(65,65,155,110,'#bd6252','ASSAÍ','#e6d3a9');
 building(255,78,110,90,'#d9a54d','BURGER KING','#ead8b5');
 // Chalé no centro-oeste, com jardim e lago
 building(390,260,150,115,'#95614e','NOSSO CHALÉ','#d9c39b');
 ctx.fillStyle='#7bb9c7';ctx.fillRect(405,390,120,34);ctx.fillStyle='#c6e7e8';ctx.fillRect(414,397,99,8);
 // Museu e exposição de carros
 building(700,70,190,120,'#875447','MUSEU CARDE','#e5d8bf');
 car(715,220,'#b84c43');car(785,232,'#d7b55f');car(850,218,'#537f91');
 // Centro de Capivari, praça, lojas, Natal
 building(65,390,105,85,'#9d6551','LOJINHAS','#e5d2ae');
 building(190,390,105,85,'#b66e5a','CAPIVARI','#e5d2ae');
 ctx.fillStyle='#c8b28a';ctx.fillRect(70,500,245,90);ctx.fillStyle='#e9d7ae';ctx.fillRect(82,510,220,68);
 for(let i=0;i<5;i++){ctx.fillStyle=['#d86e5e','#e5bd61','#6d9e9a'][i%3];ctx.fillRect(95+i*40,520,22,36);}
 // Bosque das hortênsias e Ducha de Prata
 for(let x=625;x<900;x+=48)for(let y=350;y<580;y+=46)flowersPatch(x,y,['#c7a0df','#9baee0','#e8a9c7'][((x+y)/10|0)%3]);
 ctx.fillStyle='#8bc4d0';ctx.fillRect(570,430,80,130);ctx.fillStyle='#c9e5e7';ctx.fillRect(580,438,60,12);ctx.fillRect(590,454,42,8);ctx.fillRect(600,466,25,7);
 // Restaurante e fondue, com mesas e luzes
 building(365,465,135,95,'#9d574d','PARIS STATION','#e5d2ae');
 for(const [x,y] of [[540,465],[590,500],[550,545]]){ctx.fillStyle='#805b49';ctx.fillRect(x,y,30,5);ctx.fillRect(x+4,y+5,3,14);ctx.fillRect(x+23,y+5,3,14);ctx.fillStyle='#f2d89c';ctx.fillRect(x+10,y-7,10,7);}
 // mirante/serra ao norte
 for(let i=0;i<6;i++){let x=370+i*90;ctx.fillStyle=['#668f79','#5d806e','#719b80'][i%3];ctx.beginPath();ctx.moveTo(x,30);ctx.lineTo(x+55,110);ctx.lineTo(x-25,110);ctx.fill();}
}
function drawBackground(){
 // Campo base com variação de tons, manchas de grama e pequenas pedras
 const colors=['#70a968','#76af6d','#6ba163','#7ab371'];
 for(let y=0;y<H;y+=TILE)for(let x=0;x<W;x+=TILE){
  tile(x,y,colors[((x/TILE*7+y/TILE*3)%4)|0]);
  if(((x/TILE*13+y/TILE*5)%7)<2){ctx.fillStyle='rgba(38,100,55,.22)';ctx.fillRect(x+7,y+9,3,3);ctx.fillRect(x+22,y+23,2,3);}
 }
 // Rede de trilhas de terra ligando os bairros
 for(let x=0;x<W;x+=TILE){pathTile(x,285);pathTile(x,317);pathTile(x,349);}
 for(let y=0;y<H;y+=TILE){pathTile(430,y);pathTile(462,y);pathTile(494,y);}
 for(let x=0;x<430;x+=TILE)pathTile(x,445);
 for(let x=495;x<W;x+=TILE)pathTile(x,445);
 for(let y=350;y<640;y+=TILE){pathTile(110,y);pathTile(270,y);pathTile(650,y);pathTile(760,y);}
 // Trechos de trilha curva, pedras e bordas de jardim
 for(let i=0;i<30;i++){let x=(i*137+25)%W,y=(i*83+22)%H;if((x<350&&y<210)||(x>680&&y<270))continue;ctx.fillStyle='rgba(67,88,59,.18)';ctx.fillRect(x,y,5,3);}
 // árvores formando bosques e bordas, sem bloquear visualmente os prédios
 for(let i=0;i<24;i++){let x=(i*113+18)%W,y=(i*71+14)%H;if((x<370&&y<200)||(x>680&&y<260)||(x>350&&x<570&&y>240&&y<430))continue;tree(x,y);}
 for(const [x,y] of [[20,20],[330,35],[600,55],[920,25],[30,600],[350,600],[600,610],[920,600],[600,300],[925,320]])tree(x,y);
 // cercas, canteiros e placas
 for(let x=0;x<W;x+=24){ctx.fillStyle='#8b694c';ctx.fillRect(x,4,16,4);ctx.fillRect(x,H-8,16,4);}
 flowersPatch(325,250,'#d8a5df');flowersPatch(555,240,'#e8a9c7');flowersPatch(910,390,'#a8b2e4');flowersPatch(35,330,'#e8a9c7');
 drawSceneLandmarks();
}
function drawNpcs(){
 npcs.forEach((n,i)=>{let bob=Math.sin(worldTime*2+i)*1.5;ctx.fillStyle='rgba(20,35,30,.22)';ctx.fillRect(n.x-8,n.y+13,18,4);ctx.fillStyle='#293c42';ctx.fillRect(n.x-6,n.y+3+bob,13,12);ctx.fillStyle=n.color;ctx.fillRect(n.x-7,n.y-7+bob,15,12);ctx.fillStyle='#f0c6a3';ctx.fillRect(n.x-5,n.y-17+bob,11,10);ctx.fillStyle='#46352f';ctx.fillRect(n.x-6,n.y-19+bob,13,5);ctx.fillStyle='#fff4d9';ctx.fillRect(n.x+8,n.y-20+bob,9,9);ctx.fillStyle='#536d4a';ctx.font='bold 7px Nunito';ctx.textAlign='center';ctx.fillText(n.name,n.x,n.y-25+bob);ctx.textAlign='left';});
}
function drawPlayer(){
 // player.y representa o centro de colisão; o ponto de apoio visual fica nos pés.
 const bob=isWalking?Math.abs(Math.sin(animClock*18))*1.1:0;
 const x=Math.round(player.x), footY=Math.round(player.y+18+bob);
 ctx.fillStyle='rgba(28,35,40,.30)';ctx.beginPath();ctx.ellipse(x,player.y+19,19,4,0,0,Math.PI*2);ctx.fill();
 // O primeiro quadro do spritesheet original é usado no repouso. Assim o casal
 // nunca troca para uma imagem alternativa que possa sumir por transparência.
 const sprite=coupleSprite;
 if(sprite && sprite.complete && sprite.naturalWidth){
   const frames=4, fw=sprite.naturalWidth/frames, fh=sprite.naturalHeight;
   const dh=58, dw=dh*(fw/fh), frame=isWalking?walkFrame:0;
   ctx.save();
   if(facing<0){ctx.translate(x*2,0);ctx.scale(-1,1);}
   ctx.drawImage(sprite,frame*fw,0,fw,fh,x-dw/2,footY-dh,dw,dh);
   ctx.restore();
 }else{
   ctx.fillStyle='#222b3b';ctx.fillRect(x-13,player.y-24,26,42);ctx.fillStyle='#d69a78';ctx.fillRect(x-10,player.y-47,20,22);
 }
}
function drawObjects(){sceneObjects.forEach((o,i)=>{if(o.got)return;let pulse=Math.sin(Date.now()/220+i)*2;ctx.fillStyle=o.kind==='flower'?'#c9a6e5':'#f3d078';ctx.fillRect(o.x-8,o.y-8+pulse,16,16);ctx.fillStyle='#fff1d6';ctx.fillRect(o.x-3,o.y-3+pulse,6,6);ctx.fillStyle='rgba(30,40,55,.8)';ctx.fillRect(o.x-17,o.y+13,34,11);ctx.font='7px Nunito';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('✦',o.x,o.y+21);ctx.textAlign='left';});}
function draw(){const camX=Math.max(0,Math.min(W-VIEW_W,player.x-VIEW_W/2)),camY=Math.max(0,Math.min(H-VIEW_H,player.y-VIEW_H/2));
 ctx.save();ctx.translate(-camX,-camY);drawBackground();drawObjects();if(letterReady&&!letterTaken)drawLetter();drawNpcs();drawPlayer();ctx.restore();

 const nearNpc=npcs.find(n=>Math.hypot(n.x-player.x,n.y-player.y)<43);
 const nearObj=sceneObjects.find(o=>!o.got&&Math.hypot(o.x-player.x,o.y-player.y)<48);
 const nearLetter=letterReady&&!letterTaken&&Math.hypot(letterPos.x-player.x,letterPos.y-player.y)<48;
 if(nearNpc||nearObj||nearLetter){ctx.fillStyle='rgba(39,57,42,.9)';ctx.fillRect(165,7,308,25);pixelText('APERTE AGIR  •  '+(nearLetter?'Carta especial':nearNpc?nearNpc.name:nearObj.name),172,23,8,'#fff0d7');}}
function drawLetter(){const bob=Math.sin(Date.now()/180)*2;ctx.fillStyle='rgba(40,35,25,.22)';ctx.fillRect(letterPos.x-12,letterPos.y+10,25,6);ctx.fillStyle='#f8e7bd';ctx.fillRect(letterPos.x-10,letterPos.y-9+bob,20,16);ctx.fillStyle='#c66f79';ctx.beginPath();ctx.moveTo(letterPos.x-10,letterPos.y-9+bob);ctx.lineTo(letterPos.x,letterPos.y+1+bob);ctx.lineTo(letterPos.x+10,letterPos.y-9+bob);ctx.fill();ctx.fillStyle='#9b4f61';ctx.fillRect(letterPos.x-3,letterPos.y-2+bob,6,4);}
const solidRects=[{x:58,y:55,w:170,h:128},{x:248,y:68,w:124,h:105},{x:382,y:250,w:166,h:130},{x:692,y:60,w:206,h:137},{x:57,y:380,w:121,h:98},{x:182,y:380,w:121,h:98},{x:357,y:455,w:151,h:108}];
const treeSolids=[[20,20],[330,35],[600,55],[920,25],[30,600],[350,600],[600,610],[920,600],[600,300],[925,320],[18,14],[131,85],[260,220],[575,180],[610,250],[900,280],[335,520],[560,600],[920,570],...Array.from({length:24},(_,i)=>[(i*113+18)%W,(i*71+14)%H]).filter(([x,y])=>!((x<370&&y<200)||(x>680&&y<260)||(x>350&&x<570&&y>240&&y<430)))];
function blocked(x,y){const r=9; if(x<r||y<r||x>W-r||y>H-r)return true;for(const b of solidRects){if(x+r>b.x&&x-r<b.x+b.w&&y+8>b.y&&y-5<b.y+b.h)return true;}for(const [tx,ty] of treeSolids){if(Math.abs(x-(tx+13))<19&&Math.abs(y-(ty+25))<19)return true;}return false;}
function update(dt){animClock+=dt;worldTime+=dt;if(paused||activeDialog||memoryViewerOpen||chapterPanel.classList.contains('hidden')===false){isWalking=false;return;}let speed=104*dt;let dx=(moving.right?1:0)-(moving.left?1:0),dy=(moving.down?1:0)-(moving.up?1:0);isWalking=!!(dx||dy);if(dx<0)facing=-1;else if(dx>0)facing=1;if(dx&&dy){dx*=.707;dy*=.707;}const nx=player.x+dx*speed,ny=player.y+dy*speed;if(!blocked(nx,player.y))player.x=nx;if(!blocked(player.x,ny))player.y=ny;if(isWalking){walkFrame=Math.floor(animClock*9)%4;}else{walkFrame=0;}}
function interact(){if(activeDialog){nextDialog();return;}if(paused||!chapterPanel.classList.contains('hidden'))return;
 if(letterReady&&!letterTaken&&Math.hypot(letterPos.x-player.x,letterPos.y-player.y)<54){letterTaken=true;save();showFinalLetter();return;}
 let npc=npcs.map(n=>({n,d:Math.hypot(n.x-player.x,n.y-player.y)})).sort((a,b)=>a.d-b.d)[0];
 if(npc&&npc.d<48){showDialog(npc.n.lines);return;}
 let nearest=null,dist=999;sceneObjects.forEach(o=>{if(o.got)return;let d=Math.hypot(o.x-player.x,o.y-player.y);if(d<dist){dist=d;nearest=o;}});
 if(nearest&&dist<52){nearest.got=true;const memoryIndex=chapters[0].items.indexOf(nearest.name);collected.push(nearest.name);updateMemoryCount();notify('Memória encontrada: '+nearest.name+' ♡');if(memoryIndex>=0&&memoryIndex<8)openMemoryPhoto(memoryIndex);if(collected.length>=chapters[0].goal){letterReady=true;letterPos={x:player.x+26,y:player.y+8};notify('Você recuperou todas! Uma carta apareceu pertinho de você. ♡');}save();return;}
 notify('Explore o mapa e aproxime-se de alguém ou de uma lembrança!');}
function showFinalLetter(){ $('chapter-panel-title').textContent='Uma carta para você, meu amor ♡';$('chapter-panel-text').textContent=`Lari, se você chegou até aqui, encontrou cada pedacinho da nossa viagem. Mas nenhuma dessas lembranças é tão bonita quanto aquilo que elas representam: ter vivido tudo isso ao seu lado.

Eu guardo o mercado, a estrada, o chalé, o café, as hortênsias, os carros, as risadas, os banhos demorados, as conversas e até os pequenos imprevistos. Porque com você até o simples ganha um lugar especial na memória.

Obrigado por ser minha companhia, minha parceira e por construir essa história comigo. Que essa aventura seja só uma entre tantas que ainda vamos viver.

Eu amo você.

Com todo meu carinho, Vitor. ♡`;$('next-chapter-button').textContent='Fechar carta ♡';chapterPanel.classList.remove('hidden');save();}
$('next-chapter-button').addEventListener('click',()=>{chapterPanel.classList.add('hidden');gameScreen.classList.add('hidden');$('end-screen').classList.remove('hidden');localStorage.setItem('nossaViagemFinished','1');});
// A tela final é o encerramento da história, mas oferece saída explícita para a capa.
$('end-home-button').addEventListener('click',()=>{localStorage.removeItem('nossaViagemFinished');localStorage.removeItem('nossaViagemSave');$('end-screen').classList.add('hidden');startScreen.classList.remove('hidden');});
function loop(t){let dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;update(dt);draw();requestAnimationFrame(loop);}
// Joystick analógico: movimento contínuo, diagonais e zona morta central.
const joystick=$('joystick'), joystickKnob=$('joystick-knob');let joystickPointer=null;
function resetJoystick(){joystickPointer=null;moving={up:false,down:false,left:false,right:false};joystickKnob.style.transform='translate(-50%,-50%)';}
function updateJoystick(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=Math.min(r.width,r.height)*.34,dist=Math.hypot(dx,dy);if(dist>max){dx=dx/dist*max;dy=dy/dist*max;}joystickKnob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;const nx=dx/max,ny=dy/max,dead=.22;moving.left=nx< -dead;moving.right=nx>dead;moving.up=ny< -dead;moving.down=ny>dead;}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);updateJoystick(e);});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer){e.preventDefault();updateJoystick(e);}});
['pointerup','pointercancel','lostpointercapture'].forEach(type=>joystick.addEventListener(type,e=>{if(e.pointerId===joystickPointer)resetJoystick();}));
$('action-button').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
$('pause-button').addEventListener('click',()=>{paused=true;pausePanel.classList.remove('hidden');});
$('music-button').addEventListener('click',toggleMusic);
$('gallery-button').addEventListener('click',openGallery);
$('gallery-close').addEventListener('click',closeGallery);
$('memory-photo-close').addEventListener('click',closeMemoryPhoto);
$('resume-button').addEventListener('click',()=>{paused=false;pausePanel.classList.add('hidden');});
$('restart-button').addEventListener('click',()=>{localStorage.removeItem('nossaViagemSave');paused=false;pausePanel.classList.add('hidden');setChapter(0);});
$('start-button').addEventListener('click',()=>{startScreen.classList.add('hidden');$('tutorial-screen').classList.remove('hidden');});
$('tutorial-start-button').addEventListener('click',()=>{$('tutorial-screen').classList.add('hidden');gameScreen.classList.remove('hidden');setChapter(chapter,false);});
window.addEventListener('keydown',e=>{const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};if(map[e.key]){moving[map[e.key]]=true;e.preventDefault();}if(e.key==='Escape'&&memoryViewerOpen)closeMemoryPhoto();else if(e.key===' '||e.key==='Enter')interact();});
window.addEventListener('keyup',e=>{const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};if(map[e.key])moving[map[e.key]]=false;});
load();$('chapter-title').textContent=chapters[chapter].title;if(localStorage.getItem('nossaViagemFinished')==='1'){$('start-screen').classList.add('hidden');$('end-screen').classList.remove('hidden');}requestAnimationFrame(loop);
})();