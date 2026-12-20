import {REORDER_PRESET,createReorderState,beginReorder,updateReorder,endReorder,springStep,validateIds} from './reorder-core.mjs';
export {REORDER_PRESET};
/**
 * Vertical, equal-height list adapter. Dedicated motion wrappers are required.
 * Host owns data and DOM order; adapter only writes temporary visual transforms.
 * onCommit receives a new ID array once per changed drop/keyboard action.
 */
export function mountReorder(list,config={}){
  if(!list?.ownerDocument)throw new TypeError('A list element is required');
  const doc=list.ownerDocument,win=doc.defaultView,opts={...REORDER_PRESET,...config};
  const scroller=config.scroller??list.parentElement;
  const selector=config.itemSelector??'[data-motion-id]';
  const handleSelector=config.handleSelector??'[data-motion-handle]';
  const longPressSelector=config.longPressSelector??'[data-motion-id]';
  const nodes=new Map(),reduce=win.matchMedia('(prefers-reduced-motion: reduce)');
  const originalListHeight=list.style.height;
  const originalRowHeight=list.style.getPropertyValue('--jm-row-height');
  const originalRowPriority=list.style.getPropertyPriority('--jm-row-height');
  for(const key of ['rowHeight','stiffness','damping','mass','dragScale','edge','maxScrollSpeed'])if(!Number.isFinite(opts[key])||opts[key]<=0)throw new RangeError('Invalid '+key);
  if(!Number.isFinite(opts.gap)||opts.gap<0||!Number.isFinite(opts.overlap)||opts.overlap<=0||opts.overlap>1||!Number.isFinite(opts.hysteresis)||opts.hysteresis<0)throw new RangeError('Invalid reorder geometry');
  let state=createReorderState([]),committed=[],active=null,settling=null,raf=0,last=0,disposed=false,pending=null,suppressClick=false;
  const step=()=>opts.rowHeight+opts.gap;
  const emit=(name,...args)=>config[name]?.(...args);
  const clone=()=>state.order.slice();
  const setHeight=()=>{list.style.height=(state.order.length?state.order.length*step()-opts.gap:0)+'px';};
  function paint(n,scale=1){n.el.style.transform='translate3d(0,'+n.y.toFixed(2)+'px,0) scale('+scale+')';}
  function restore(n){n.el.style.transform=n.originalTransform;n.el.style.zIndex=n.originalZ;n.el.classList.remove('jm-dragging','jm-settling');}
  function sync(ids){
    if(disposed)return;
    if(active)finish(true,'sync');
    const incoming=Array.from(list.children).filter(el=>el.matches(selector));
    const found=new Map();
    for(const el of incoming){const id=el.getAttribute('data-motion-id');if(!id||found.has(id))throw new Error('Missing/duplicate data-motion-id');found.set(id,el);}
    const wanted=validateIds(ids??[...found.keys()]);
    if(wanted.length!==found.size||wanted.some(id=>!found.has(id)))throw new Error('Order and mounted IDs must match');
    for(const [id,n] of nodes){if(found.get(id)!==n.el){restore(n);nodes.delete(id);}}
    wanted.forEach((id,i)=>{if(!nodes.has(id)){const el=found.get(id);nodes.set(id,{el,y:i*step(),v:0,originalTransform:el.style.transform,originalZ:el.style.zIndex});}});
    state=createReorderState(wanted);committed=wanted.slice();setHeight();for(const n of nodes.values())paint(n);request();
  }
  function request(){if(!disposed&&!raf){last=0;raf=win.requestAnimationFrame(tick);}}
  function clearSettling(){if(settling){const n=nodes.get(settling);if(n){n.el.classList.remove('jm-settling');n.el.style.zIndex=n.originalZ;}settling=null;}}
  function start(e,id,handle){
    if(active||e.button!==0||e.isPrimary===false||!nodes.has(id))return;
    clearSettling();const n=nodes.get(id);
    if(!beginReorder(state,id,n.y))return;
    e.preventDefault();handle.focus({preventScroll:true});
    const scale=listScale();
    active={id,handle,pointerId:e.pointerId,clientY:e.clientY,offset:(e.clientY-list.getBoundingClientRect().top)/scale-n.y};
    n.v=0;n.el.classList.add('jm-dragging');n.el.style.zIndex='3';
    try{handle.setPointerCapture(e.pointerId);}catch{/* window listeners still receive mouse events */}
    emit('onDragStart',{id,order:clone()});request();
  }
  function listScale(){const rect=list.getBoundingClientRect();return list.offsetHeight>0&&rect.height>0?rect.height/list.offsetHeight:1;}
  function update(){
    if(!active)return;
    const n=nodes.get(active.id);
    const raw=(active.clientY-list.getBoundingClientRect().top)/listScale()-active.offset;
    const y=Math.max(-opts.rowHeight*.35,Math.min((state.order.length-1)*step()+opts.rowHeight*.35,raw));
    n.y=y;n.v=0;paint(n,reduce.matches?1:opts.dragScale);
    const swaps=updateReorder(state,y,opts);
    if(swaps.length)emit('onPreview',clone(),{id:active.id,swaps});
  }
  function finish(cancel=false,reason='drop'){
    if(!active)return;
    const old=active,n=nodes.get(old.id),result=endReorder(state,cancel);
    active=null;n.el.classList.remove('jm-dragging');n.el.classList.add('jm-settling');n.el.style.zIndex='2';settling=old.id;
    if(old.handle.hasPointerCapture?.(old.pointerId))old.handle.releasePointerCapture(old.pointerId);
    if(cancel)emit('onPreview',clone(),{id:old.id,swaps:[],cancelled:true});
    else if(result.changed){committed=clone();emit('onCommit',committed.slice(),{id:old.id,reason});}
    emit('onDragEnd',{id:old.id,order:clone(),cancelled:cancel,changed:result.changed,reason});
    request();
  }
  function tick(now){
    raf=0;if(disposed)return;
    const dt=last?Math.min(.033,(now-last)/1000):1/60;last=now;
    if(active&&scroller){
      const b=scroller.getBoundingClientRect(),edge=opts.edge,cy=active.clientY;
      let velocity=cy<b.top+edge?-Math.min(opts.maxScrollSpeed,(b.top+edge-cy)*14.4):cy>b.bottom-edge?Math.min(opts.maxScrollSpeed,(cy-b.bottom+edge)*14.4):0;
      const before=scroller.scrollTop;if(velocity)scroller.scrollTop+=velocity*dt;
      if(before!==scroller.scrollTop)update();
    }
    let moving=!!active;
    state.order.forEach((id,i)=>{
      const n=nodes.get(id);if(!n||active?.id===id)return;
      const target=i*step();
      if(reduce.matches){n.y=target;n.v=0;}else if(springStep(n,target,dt,opts))moving=true;
      paint(n);
      if(settling===id&&n.y===target&&n.v===0)clearSettling();
    });
    if(moving&&!raf)raf=win.requestAnimationFrame(tick);
  }
  function itemFromEvent(e,allowCard=false){
    const handle=e.target?.closest?.(handleSelector),el=handle?.closest(selector);
    const card=!handle&&allowCard?e.target?.closest?.(selector):null;
    const item=el??card;
    if(!item||item.parentElement!==list)return null;
    const id=item.getAttribute('data-motion-id');
    const resolvedHandle=handle??item.querySelector(handleSelector)??item;
    return nodes.has(id)&&resolvedHandle?{id,handle:resolvedHandle}:null;
  }
  const clearPending=()=>{if(pending){win.clearTimeout(pending.timer);pending=null;}};
  const down=e=>{
    if(e.pointerType==='touch'&&opts.allowLongPress&&e.target?.closest?.(longPressSelector))return;
    const direct=itemFromEvent(e);
    if(direct){start(e,direct.id,direct.handle);return;}
    if(!opts.allowLongPress||!e.isPrimary||e.button!==0||e.target?.closest?.('button,a,input,textarea,select'))return;
    if(!e.target?.closest?.(longPressSelector))return;
    const hit=itemFromEvent(e,true);if(!hit)return;
    pending={pointerId:e.pointerId,id:hit.id,handle:hit.handle,startX:e.clientX,startY:e.clientY,event:e,timer:0};
    pending.timer=win.setTimeout(()=>{
      if(!pending||pending.pointerId!==e.pointerId)return;
      const next=pending;pending=null;
      start(next.event,next.id,next.handle);
      if(active){active.clientY=e.clientY;win.navigator.vibrate?.(20);}
    },Math.max(0,opts.longPressDelay??350));
  };
  const move=e=>{
    if(pending?.pointerId===e.pointerId){
      if(Math.abs(e.clientX-pending.startX)>8||Math.abs(e.clientY-pending.startY)>8)clearPending();
      return;
    }
    if(active?.pointerId!==e.pointerId)return;active.clientY=e.clientY;update();request();
  };
  const up=e=>{
    if(pending?.pointerId===e.pointerId)clearPending();
    if(active?.pointerId!==e.pointerId)return;
    active.clientY=e.clientY;update();finish();suppressClick=true;win.setTimeout(()=>{suppressClick=false},0);
  };
  const cancel=e=>{if(pending?.pointerId===e.pointerId)clearPending();if(active?.pointerId===e.pointerId)finish(true,e.type);};
  const touchStart=e=>{
    if(!opts.allowLongPress||e.touches.length!==1||e.target?.closest?.('button,a,input,textarea,select'))return;
    if(!e.target?.closest?.(longPressSelector))return;
    const hit=itemFromEvent({target:e.target},true);if(!hit)return;
    const touch=e.touches[0];
    pending={pointerId:'touch-'+touch.identifier,id:hit.id,handle:hit.handle,startX:touch.clientX,startY:touch.clientY,event:{button:0,isPrimary:true,pointerId:'touch-'+touch.identifier,clientY:touch.clientY,preventDefault(){}},timer:0};
    pending.timer=win.setTimeout(()=>{
      if(!pending||pending.pointerId!=='touch-'+touch.identifier)return;
      const next=pending;pending=null;
      start(next.event,next.id,next.handle);
      if(active){active.clientY=touch.clientY;win.navigator.vibrate?.(20);update();request();}
    },Math.max(0,opts.longPressDelay??350));
  };
  const touchMove=e=>{
    const touch=[...e.touches].find(item=>pending?.pointerId==='touch-'+item.identifier||active?.pointerId==='touch-'+item.identifier);
    if(!touch)return;
    if(pending){
      if(Math.abs(touch.clientX-pending.startX)>8||Math.abs(touch.clientY-pending.startY)>8)clearPending();
      return;
    }
    if(!active)return;
    e.preventDefault();active.clientY=touch.clientY;update();request();
  };
  const touchEnd=e=>{
    const touch=[...e.changedTouches].find(item=>pending?.pointerId==='touch-'+item.identifier||active?.pointerId==='touch-'+item.identifier);
    if(!touch)return;
    if(pending){clearPending();return;}
    if(!active)return;
    active.clientY=touch.clientY;update();finish();suppressClick=true;win.setTimeout(()=>{suppressClick=false},0);
  };
  const touchCancel=e=>{
    const touch=[...e.changedTouches].find(item=>pending?.pointerId==='touch-'+item.identifier||active?.pointerId==='touch-'+item.identifier);
    if(!touch)return;
    if(pending)clearPending();
    else if(active)finish(true,'touchcancel');
  };
  const click=e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}};
  const blur=()=>finish(true,'blur');
  const key=e=>{
    if(e.key==='Escape'&&active){e.preventDefault();finish(true,'escape');return;}
    if(active||!['ArrowUp','ArrowDown'].includes(e.key))return;
    const hit=itemFromEvent(e);if(!hit)return;
    const i=state.order.indexOf(hit.id),next=i+(e.key==='ArrowUp'?-1:1);
    if(next<0||next>=state.order.length)return;
    e.preventDefault();state.order.splice(i,1);state.order.splice(next,0,hit.id);committed=clone();
    emit('onPreview',clone(),{id:hit.id,swaps:[{id:hit.id,from:i,to:next}]});emit('onCommit',clone(),{id:hit.id,reason:'keyboard'});request();
  };
  const scroll=()=>{if(active){update();request();}};
  const listeners=[[list,'pointerdown',down],[win,'pointermove',move],[win,'pointerup',up],[win,'pointercancel',cancel],[list,'touchstart',touchStart, {passive:true}],[win,'touchmove',touchMove,{passive:false}],[win,'touchend',touchEnd,{passive:false}],[win,'touchcancel',touchCancel,{passive:false}],[list,'lostpointercapture',cancel],[list,'click',click],[win,'blur',blur],[win,'keydown',key],[scroller,'scroll',scroll],[win,'resize',scroll]];
  sync(config.ids);list.style.setProperty('--jm-row-height',opts.rowHeight+'px');listeners.forEach(([target,event,fn,options])=>target?.addEventListener(event,fn,options??(event==='click'?true:undefined)));
  return {
    sync,
    getOrder:clone,getCommittedOrder:()=>committed.slice(),
    cancel:()=>finish(true,'api'),
    destroy(){if(disposed)return;clearPending();finish(true,'destroy');disposed=true;if(raf)win.cancelAnimationFrame(raf);listeners.forEach(([target,event,fn,options])=>target?.removeEventListener(event,fn,options??(event==='click'?true:undefined)));nodes.forEach(restore);nodes.clear();list.style.height=originalListHeight;if(originalRowHeight)list.style.setProperty('--jm-row-height',originalRowHeight,originalRowPriority);else list.style.removeProperty('--jm-row-height');},
  };
}
