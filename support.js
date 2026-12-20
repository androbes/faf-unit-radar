;(()=>{
 // Enter the two public Rewarded IDs issued by Yandex for this site.
 const blocks={desktop:'',touch:''}
 const configured=Object.values(blocks).every(id=>/^R-A-\d+-\d+$/.test(id))&&blocks.desktop!==blocks.touch
 const dialog=document.getElementById('supportDialog')
 const status=document.getElementById('supportStatus')
 const notice=document.getElementById('supportNotice')
 const watch=document.getElementById('watchAd')
 const key='unit-radar-gold-until'
 let expiry=0,expiryTimer,pending=null
 function readExpiry(){
  try{return Number(localStorage.getItem(key))||0}catch{return 0}
 }
 function applyTheme(){
  clearTimeout(expiryTimer)
  const remaining=expiry-Date.now()
  document.documentElement.classList.toggle('gold',remaining>0)
  if(remaining>0)expiryTimer=setTimeout(()=>{applyTheme();notice.textContent='';if(dialog.open)describe()},remaining)
 }
 expiry=readExpiry()
 applyTheme()
 window.addEventListener('storage',e=>{
  if(e.key===key){expiry=readExpiry();applyTheme()}
 })
 function describe(message=''){
  watch.hidden=true
  if(message)status.textContent=message
  else if(expiry>Date.now())status.textContent='Спасибо за поддержку! Золотая тема активна в этом браузере до '+new Date(expiry).toLocaleString('ru-RU')+'.'
  else if(!configured)status.textContent='Спасибо за желание поддержать игру! Просмотр рекламы пока недоступен. Все игровые режимы остаются бесплатными.'
  else if(pending)status.textContent='Загружаем рекламу…'
  else{
   status.textContent='После полного просмотра рекламы Яндекса в этом браузере на 24 часа включится золотая тема. Это добровольно и не влияет на игру.'
   watch.hidden=false
  }
 }
 document.getElementById('support').onclick=()=>{
  notice.textContent=''
  describe()
  dialog.showModal()
 }
 const unavailable='Реклама сейчас недоступна. Можно продолжить игру и попробовать позже.'
 function finish(request,completed,message){
  if(pending!==request)return
  clearTimeout(request.timer)
  pending=null
  if(completed){
   expiry=Date.now()+86400000
   try{localStorage.setItem(key,String(expiry))}catch{}
   applyTheme()
  }
  describe(message)
  if(!dialog.open)notice.textContent=status.textContent
 }
 function render(request){
  if(pending!==request||request.started||!dialog.open)return
  try{
   const manager=window.Ya.Context.AdvManager
   const platform=manager.getPlatform()==='desktop'?'desktop':'touch'
   request.started=true
   clearTimeout(request.timer)
   dialog.close()
   request.timer=setTimeout(()=>{if(pending===request)pending=null},180000)
   manager.render({
    blockId:blocks[platform],platform,type:'rewarded',
    onRewarded:ok=>finish(request,ok===true,ok===true?'':'Просмотр не завершён. Золотая тема не активирована.'),
    onError:()=>finish(request,false,unavailable),
    onRender:result=>{if(result?.isEmpty)finish(request,false,unavailable)}
   })
  }catch{finish(request,false,unavailable)}
 }
 function cancelLoading(){
  if(!pending||pending.started)return
  clearTimeout(pending.timer)
  pending=null
 }
 dialog.addEventListener('cancel',cancelLoading)
 dialog.addEventListener('close',()=>{if(!dialog.open)cancelLoading()})
 watch.onclick=()=>{
  if(!configured||pending||expiry>Date.now()||!dialog.open||watch.hidden)return
  const request=pending={started:false}
  describe()
  request.timer=setTimeout(()=>finish(request,false,unavailable),10000)
  if(window.Ya?.Context?.AdvManager)return render(request)
  window.yaContextCb=window.yaContextCb||[]
  window.yaContextCb.push(()=>render(request))
  if(document.getElementById('yanLoader'))return
  const script=document.createElement('script')
  script.id='yanLoader'
  script.async=true
  script.src='https://yandex.ru/ads/system/context.js'
  script.onerror=()=>{
   script.remove()
   if(pending&&!pending.started)finish(pending,false,unavailable)
  }
  document.head.append(script)
 }
})()
