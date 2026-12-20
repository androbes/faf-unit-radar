if(window.lottie){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scanner=document.getElementById('scanner')
 let sweep,burst
 function play(container,name,loop){
  return lottie.loadAnimation({container,renderer:'svg',loop,autoplay:true,path:'motion/'+name+'.json'})
 }
 window.stopBurst=()=>{
  burst?.destroy()
  burst=null
 }
 window.playBurst=medal=>{
  if(reduced.matches)return
  const layer=document.createElement('div')
  layer.className='sparks'
  layer.setAttribute('aria-hidden','true')
  medal.append(layer)
  burst=play(layer,'sparkles',false)
  burst.addEventListener('complete',window.stopBurst)
 }
 function update(){
  if(reduced.matches){
   window.stopBurst()
   sweep?.destroy()
   sweep=null
   scanner.parentElement.classList.remove('scanning')
  }else if(!sweep){
   sweep=play(scanner,'radar',true)
   sweep.setSpeed(.63)
   sweep.addEventListener('DOMLoaded',()=>scanner.parentElement.classList.add('scanning'))
  }
 }
 reduced.addEventListener('change',update)
 update()
}
