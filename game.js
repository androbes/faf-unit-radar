const $=id=>document.getElementById(id)
const labels=['Юнит','Фракция','Уровень','Тип','Масса','Энергия','Здоровье','Время постройки','Способности','Тип атаки']
const tech=['БК','T1','T2','T3','EXP']
const date=()=>new Date().toISOString().slice(0,10)
const fields=[1,3,4,5,6,7,8,9,10,11]
const captions={
 'Земля':'Наземный юнит','Авиация':'Воздушный юнит','Флот':'Морской юнит',
 'На воздушной подушке':'Юнит на воздушной подушке','Постройка':'Здание',
 'Морская постройка':'Здание на воде','ПВО':'Огонь по воздуху','По флоту':'Огонь по флоту',
 'Перехват':'Защитный огонь','Экспериментальная':'Экспериментальное оружие',
 'Жертва':'Самопожертвование','Купол щита':'Защитный купол','Антиторпеды':'Защита от торпед',
 'Перевозка EXP':'Перевозка экспериментальных юнитов','Помехи':'Радиопомехи',
 'Транспорт':'Перевозка юнитов','Стратегическая ПРО':'Защита от ядерных ракет',
 'Тактическая ПРО':'Защита от тактических ракет','Утилизация':'Сбор ресурсов из обломков'
}
const caption=value=>captions[value]??value
function hash(s){
 let h=2166136261
 for(const c of s) h=Math.imul(h^c.charCodeAt(0),16777619)
 return h>>>0
}
let code,key,pool,target,historyRows,revealed,hidden,active
function start(){
 const params=new URLSearchParams(location.hash.slice(1))
 code=params.get('r')||date()
 if(!/^(\d{4}-\d\d-\d\d|[A-Z0-9]{7})$/.test(code)) code=date()
 $('day').value=code.includes('-')?code:''
 $('nom').checked=params.has('n')
 $('hard').checked=params.has('h')
 pool=units.filter(u=>$('nom').checked||u[3]!=='Nomads')
 key='unit-radar-1/'+code+Number($('nom').checked)+Number($('hard').checked)
 target=pool[hash(key)%pool.length]
 hidden=[3+hash(key+'a')%3,6+hash(key+'b')%4]
 let state
 try{state=JSON.parse(localStorage.getItem(key))}catch{}
 historyRows=(state?.ids||[]).map(id=>pool.find(u=>u[0]===id)).filter(Boolean)
 revealed=!!state?.revealed
 $('round').textContent=($('day').value?'ДЕНЬ / ':'РАУНД / ')+code
 $('pool').textContent=pool.length+' юнитов'
 updateGuide()
 render()
}
function updateGuide(){
 const list=$('columns')
 list.replaceChildren()
 const options=f=>[...new Set(pool.flatMap(u=>u[f]).map(caption))].sort((a,b)=>a.localeCompare(b,'ru')).join(', ')
 const range=f=>{
  const values=pool.map(u=>u[f])
  return Math.min(...values).toLocaleString('ru')+'–'+Math.max(...values).toLocaleString('ru')
 }
 const notes=[
  'Название и изображение выбранного юнита.',
  [...new Set(pool.map(u=>factions[u[3]]+' ('+u[3]+')'))].join(', ')+'.',
  'БК — командир. T1, T2 и T3 — уровни технологий. EXP — экспериментальный юнит. Жёлтый означает разницу в один уровень.',
  options(5)+'.',
  'Сколько массы нужно для постройки. '+range(6)+'.',
  'Сколько энергии нужно для постройки. '+range(7)+'.',
  'Запас здоровья без щита. '+range(8)+'.',
  'Раздели число на мощность строителя, чтобы получить время в секундах. '+range(9)+'.',
  'Что умеет юнит. '+options(10)+'.',
  'Как юнит атакует или отражает атаки. '+options(11)+'.'
 ]
 labels.forEach((label,i)=>{
  const group=add(list,'div','')
  add(group,'dt',label)
  add(group,'dd',notes[i]+(i>=8?' «Нет» означает, что у юнита нет таких свойств. Жёлтый означает совпадение части списка.':''))
 })
}
function navigate(r){
 location.hash='r='+r+($('nom').checked?'&n=1':'')+($('hard').checked?'&h=1':'')
}
function add(parent,tag,text,cls=''){
 const el=document.createElement(tag)
 el.textContent=text
 el.className=cls
 parent.append(el)
 return el
}
function nameOf(u){return u[1]+' · '+tech[u[4]]+' '+u[3]}
const factions={UEF:'ОФЗ',Cybran:'Кибран',Aeon:'Эон',Seraphim:'Серафим',Nomads:'Номады'}
function summary(u){return tech[u[4]]+' '+u[12]+' · '+factions[u[3]]}
function compareList(a,b){
 const shared=a.filter(item=>b.includes(item)).length
 const same=shared===a.length&&shared===b.length
 return {text:(a.map(caption).join(' · ')||'Нет')+(same?' ✓':shared?' ≈':''),cls:same?'yes':shared?'near':''}
}
function outcome(solved,celebrate){
 window.stopBurst?.()
 const box=$('win')
 box.replaceChildren()
 box.className=''
 box.hidden=!solved&&!revealed
 if(!solved){
  if(revealed) add(box,'strong','Ответ — '+target[1]+' · '+summary(target))
  return
 }
 box.className=celebrate?'victory celebrate':'victory'
 const medal=add(box,'div','','medal')
 addIcon(medal,target)
 if(celebrate) window.playBurst?.(medal)
 const copy=add(box,'div','','result-copy')
 add(copy,'small','ЦЕЛЬ ОПОЗНАНА')
 add(copy,'h2','Победа!')
 add(copy,'strong',target[1])
 add(copy,'div',summary(target))
 const score=add(box,'div','','score')
 add(score,'strong',String(historyRows.length))
 add(score,'div','Попытки')
 add(box,'button','Ещё раунд','primary').onclick=()=>$('next').click()
}
function render(celebrate=false){
 const solved=historyRows.includes(target), done=solved||revealed
 try{localStorage.setItem(key,JSON.stringify({ids:historyRows.map(u=>u[0]),revealed}))}catch{}
 $('query').value=''
 $('results').replaceChildren()
 $('quick').replaceChildren()
 for(const u of pool.filter(u=>!historyRows.includes(u)).sort((a,b)=>hash(key+a[0])-hash(key+b[0])).slice(0,4)){
  const btn=add($('quick'),'button','')
  add(btn,'strong',u[1])
  add(btn,'span',summary(u))
  addIcon(btn,u)
  btn.style.color=colors[u[3]]||'#ff9f61'
  btn.title=nameOf(u)
  btn.onclick=()=>guess(u)
 }
 $('play').hidden=done
 $('give').hidden=done
 outcome(solved,celebrate)
 $('count').textContent=String(historyRows.length)
 const board=$('board')
 board.replaceChildren()
 const head=add(board,'div','','grid head')
 labels.forEach(label=>add(head,'div',label))
 for(const u of historyRows.length?historyRows:[null]){
  const row=add(board,'div','','grid')
  fields.forEach((f,i)=>{
   let val='?',cls='unknown'
   if(u&&(!i||done||!$('hard').checked||!hidden.includes(f))){
    const a=u[f],b=target[f],num=typeof a==='number'
    if(Array.isArray(a)){
     const result=compareList(a,b)
     add(row,'div',result.text,result.cls).dataset.label=labels[i]
     return
    }
    const match=i?a===b:u[0]===target[0]
    const near=num&&Math.abs(a-b)<=(f===4?1:b*.2)
    cls=match?'yes':near?'near':''
    val=f===4?tech[a]:num?a.toLocaleString('ru'):caption(a)
    val+=match?' ✓':num?a<b?' ↑':' ↓':''
   }
   const cell=add(row,'div',u&&!i?'':val,cls)
   cell.dataset.label=labels[i]
   if(u&&!i){
    addIcon(cell,u)
    add(cell,'span',val,'unit-name')
   }
  })
 }
}
function guess(u){
 if(!u||revealed||historyRows.includes(target)||historyRows.includes(u))return
 historyRows.unshift(u)
 render(u===target)
}
const silhouettes={
 fighter:'M24 4L28 12L29 19L43 31V35L28 30L29 36L34 40H14L19 36L20 30L5 35V31L19 19L20 12Z',
 bomber:'M24 7L42 27V36L31 31L24 37L17 31L6 36V27Z',
 transport:'M20 9H28L30 16V31H18V16ZM7 13H14V32H7ZM34 13H41V32H34ZM10 18H38V24H10ZM15 34H33V38H15Z',
 boat:'M4 27H44L35 36H11ZM12 25V20H21V13H28V20H36V25ZM24 8H26V14H24ZM30 18L41 15V18L30 21Z',
 sub:'M5 26Q8 21 17 21H20V15H27L30 21Q39 21 44 26Q40 32 31 32H15L6 35L8 29ZM23 15V10H30V12H25V15Z',
 factory:'M6 36V18L18 12V19L30 12V19H34V8H40V36H32V25H15V36ZM17 28H30V31H17ZM17 33H30V36H17Z',
 energy:'M26 4L10 26H21L18 41L38 17H26Z',
 radar:'M8 11L35 28Q10 37 8 11ZM21 18L30 9L32 11L24 20ZM18 30H25L28 35H34V38H11V35H16Z',
 shield:'M24 5L40 11L37 27L31 35L24 40L17 35L11 27L8 11ZM24 11L14 15L17 26L24 34L31 26L34 15Z',
 mine:'M5 35L15 12H33L43 35H36L29 19H19L12 35ZM21 21H27V31L24 37L21 31Z',
 bot:'M19 6H29V13H19ZM14 15H34L30 27H18ZM5 15H12V29H5ZM36 15H43V29H36ZM15 28H22V38H10V35H14ZM26 28H33L34 35H38V38H26Z',
 missile:'M32 6L41 5L40 14L24 30L18 24ZM16 23L9 22L20 15L23 16ZM25 32L26 39L33 28L32 25ZM14 27L21 34L6 41Z',
 artillery:'M5 29H37L33 37H9ZM12 27L16 18H26L31 27ZM23 19L40 6L43 10L27 23Z',
 tank:'M5 27H42L37 36H10ZM7 25L13 19H32L39 25ZM16 17L19 11H28L31 17ZM28 12H44V15H28Z'
}
function picture(u){
 const type=u[2], domain=u[5]
 const kind=domain==='Авиация'? /Bomber/.test(type)?'bomber':/Transport|Gunship/.test(type)?'transport':'fighter':
 domain==='Флот'? /Submar/.test(type)?'sub':'boat':
 /Shield|Stealth/.test(type)?'shield':/Radar|Sonar|Omni/.test(type)?'radar':
 /Power|Energy/.test(type)?'energy':/Mass/.test(type)?'mine':
 /Missile|Launcher/.test(type)?'missile':/Artillery|Defense|Turret|Anti-Air/.test(type)?'artillery':
 domain.toLowerCase().includes('постройка')?'factory':/Bot|Command|Engineer/.test(type)?'bot':'tank'
 const color={UEF:'#73bcff',Cybran:'#ff8177',Aeon:'#91ed92',Seraphim:'#ffdc73',Nomads:'#ff9c54'}[u[3]]
 const bars=Array.from({length:u[4]||5},(_,i)=>'<rect x="'+(4+i*8)+'" y="43" width="6" height="2"/>').join('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="'+color+'"><rect width="48" height="48" rx="8" fill="#0b1016"/><path fill-rule="evenodd" d="'+silhouettes[kind]+'"/>'+bars+'</svg>'
 return 'data:image/svg+xml,'+encodeURIComponent(svg)
}
const colors={UEF:'#61b8ff',Cybran:'#ff625a',Aeon:'#50e679',Seraphim:'#ffc637'}
const fallback=new Map(units.filter(u=>tiles[u[0]]===undefined).map(u=>[u[0],picture(u)]))
function addIcon(parent,u){
 const tile=tiles[u[0]]
 if(tile===undefined){
  const icon=add(parent,'img','','unit-icon')
  icon.alt=''
  icon.src=fallback.get(u[0])
  return
 }
 const icon=add(parent,'i','','unit-icon sprite')
 icon.style.backgroundPosition=((tile%256)*100/255)+'% '+Math.floor(tile/256)*100+'%'
 icon.style.color=colors[u[3]]
 icon.dataset.badge=u[2].endsWith(' HQ')?'HQ':tech[u[4]]
 icon.setAttribute('aria-hidden','true')
}
const words=s=>s.toLowerCase().replace(/ё/g,'е').match(/[a-zа-я0-9]+/g)||[]
const factionTags={
 UEF:'uef офз уеф юеф',Cybran:'cybran cyb cybr кибран кибр киб',
 Aeon:'aeon эон аеон',Seraphim:'seraphim sera seraph сера серы серафим сераф',
 Nomads:'nomads nomad nom номады номад'
}
const tierTags=['acu бк','t1 т1','t2 т2','t3 т3','t4 т4 exp experimental эксп экспериментал']
const factionTerms=new Set(Object.values(factionTags).flatMap(words))
const tierTerms=new Set(tierTags.flatMap(words))
const roles=[
 [/Air Superiority Fighter/,'asf асф'],
 [/Point Defense/,'pd пд турель'],
 [/Anti-Air|\bAA\b/,'aa пво зенитка'],
 [/Mass Extractor/,'mex мекс массэкстрактор'],
 [/Mass Fabricator/,'fab massfab фаб'],
 [/Power Generator/,'pgen pgn ген генератор'],
 [/Engineer$/,'eng engi инж'],
 [/Support Armored Command Unit/,'sacu scu саку'],
 [/Armored Command Unit/,'командир'],
 [/Tactical Missile Defense/,'tmd тмд'],
 [/Strategic Missile Defense/,'smd antinuke антинюк'],
 [/Strategic Missile Launcher/,'sml nuke нюк'],
 [/Tactical Missile Launcher/,'tml тмл'],
 [/Artillery/,'arty арт арта'],
 [/Interceptor/,'int intie инт'],
 [/Gunship/,'ганшип'],
 [/Submarine/,'sub подлодка'],
 [/Shield/,'щит шилд']
]
const roleTerms=new Set(roles.flatMap(([,terms])=>words(terms)))
const searchIndex=new Map(units.map(u=>{
 const name=words(u[1]).join('')
 const tags=words(factionTags[u[3]]+' '+tierTags[u[4]])
 const aliases=roles.filter(([pattern])=>pattern.test(u[2])).map(([,terms])=>terms)
 const tokens=new Set([name,...tags,...words([u[1],u[2],u[5],u[12],...[u[5],...u[10],...u[11]].map(caption),...aliases,...u[10],...u[11]].join(' '))])
 return [u,{name,tags,tokens,parts:[...tokens]}]
}))
// A single insertion, deletion, substitution or adjacent transposition.
function oneTypo(a,b){
 if(Math.abs(a.length-b.length)>1)return false
 if(a.length>b.length)return oneTypo(b,a)
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
function termRank(entry,term){
 if(factionTerms.has(term)||tierTerms.has(term))return entry.tags.includes(term)?0:Infinity
 if(term===entry.name)return 0
 if(entry.tokens.has(term))return 1
 if(roleTerms.has(term))return Infinity
 if(entry.parts.some(s=>s.startsWith(term)))return 2
 if(entry.parts.some(s=>s.includes(term)))return 3
 if(term.length>=4&&!/\d/.test(term)&&entry.parts.some(s=>oneTypo(term,s)))return 6
 return Infinity
}
function findUnits(query){
 query=query.replace(/(наземный|воздушный|морской)\s+юнит(?![а-яё])/gi,(_,type)=>
  ({наземный:'земля',воздушный:'авиация',морской:'флот'})[type.toLowerCase()])
 const terms=[...new Set(words(query.replace(/\b(?:tech|tier|t)\s*[- ]?([1-4])/gi,'t$1').replace(/т\s*([1-4])/gi,'т$1')))]
 const ranked=[]
 for(const u of pool){
  if(historyRows.includes(u))continue
  const entry=searchIndex.get(u)
  let score=0
  for(const term of terms){
   score+=termRank(entry,term)
   if(!Number.isFinite(score))break
  }
  if(Number.isFinite(score))ranked.push({u,score})
 }
 return ranked.sort((a,b)=>a.score-b.score||a.u[1].localeCompare(b.u[1])).map(item=>item.u)
}
function search(){
 const matches=findUnits($('query').value)
 const results=$('results')
 results.replaceChildren()
 active=0
 for(const u of matches){
  const btn=add(results,'button','')
  addIcon(btn,u)
  add(btn,'div',u[1]+(u[1]===u[2]?'':' · '+u[2]))
  add(btn,'span',summary(u))
  btn.onclick=()=>guess(u)
 }
 if(!matches.length)add(results,'p','Нет доступных юнитов')
 results.firstElementChild?.classList.add('selected')
 results.scrollTop=0
}
$('query').oninput=search
$('query').onfocus=search
$('query').onkeydown=e=>{
 const buttons=$('results').querySelectorAll('button')
 if(e.key==='Escape')$('results').replaceChildren()
 if(e.key==='Enter')buttons[active]?.click()
 if(!buttons.length||!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return
 if(e.shiftKey||e.ctrlKey||e.altKey||e.metaKey)return
 const input=$('query')
 if(e.key==='ArrowLeft'&&input.selectionEnd>0)return
 if(e.key==='ArrowRight'&&input.selectionStart<input.value.length)return
 const cols=Number(getComputedStyle($('results')).getPropertyValue('--columns'))
 const delta={ArrowDown:cols,ArrowUp:-cols,ArrowLeft:-1,ArrowRight:1}
 e.preventDefault()
 buttons[active].classList.remove('selected')
 active=Math.max(0,Math.min(buttons.length-1,active+delta[e.key]))
 buttons[active].classList.add('selected')
 buttons[active].scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('results').replaceChildren()})
$('next').onclick=()=>{
 let r
 do{r=crypto.getRandomValues(new Uint32Array(1))[0].toString(36).padStart(7,'0').toUpperCase()}
 while(pool[hash(key.replace(code,r))%pool.length]===target)
 navigate(r)
}
$('nom').onchange=$('hard').onchange=()=>navigate(code)
$('day').onchange=()=>navigate($('day').value||date())
$('give').onclick=()=>{if(confirm('Завершить раунд и открыть ответ?')){revealed=true;render()}}
$('share').onclick=async()=>{
 const url=location.href.split('#')[0]+(location.hash||'#r='+code)
 try{await navigator.clipboard.writeText(url);$('shareLabel').textContent='Скопировано';setTimeout(()=>$('shareLabel').textContent='Ссылка на раунд',1600)}
 catch{prompt('Ссылка на раунд',url)}
}
$('help').onclick=()=>document.querySelector('dialog').showModal()
$('closeHelp').onclick=()=>document.querySelector('dialog').close()
window.onhashchange=start
start()
