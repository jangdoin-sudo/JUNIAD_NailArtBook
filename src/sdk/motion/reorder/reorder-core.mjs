/** JUNIAD Motion SDK — deterministic early-yield ordering, no DOM or dependencies. */
export const REORDER_PRESET = Object.freeze({
  rowHeight:86, gap:9, overlap:0.30, hysteresis:8,
  stiffness:380, damping:32, mass:0.8, dragScale:1.025,
  edge:45, maxScrollSpeed:1080
});
export function validateIds(ids) {
  if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length) throw new TypeError('Unique nonempty string IDs required');
  return ids.slice();
}
export function createReorderState(ids) {
  return {order:validateIds(ids), drag:null};
}
export function beginReorder(state,id,y) {
  if(state.drag||!state.order.includes(id)||!Number.isFinite(y))return false;
  state.drag={id,y,original:state.order.slice(),lastSwap:null};
  return true;
}
/** y = dragged row's TOP in unscaled list CSS pixels. */
export function updateReorder(state,y,options=REORDER_PRESET) {
  if(!state.drag||!Number.isFinite(y))return [];
  const {rowHeight,gap,overlap,hysteresis}={...REORDER_PRESET,...options};
  if(!(rowHeight>0&&gap>=0&&overlap>0&&overlap<=1&&hysteresis>=0))throw new RangeError('Invalid reorder geometry');
  const step=rowHeight+gap, drag=state.drag, direction=Math.sign(y-drag.y),swaps=[];
  drag.y=y;
  if(!direction)return swaps;
  let i=state.order.indexOf(drag.id);
  const advance=gap+rowHeight*overlap;
  while(i+direction>=0&&i+direction<state.order.length){
    const next=i+direction;
    let boundary=i*step+direction*advance;
    if(drag.lastSwap?.from===next&&drag.lastSwap?.to===i){
      const reverse=drag.lastSwap.boundary+direction*hysteresis;
      boundary=direction>0?Math.max(boundary,reverse):Math.min(boundary,reverse);
    }
    if(direction<0?y>boundary:y<boundary)break;
    state.order.splice(i,1);state.order.splice(next,0,drag.id);
    drag.lastSwap={from:i,to:next,boundary};
    swaps.push({id:drag.id,from:i,to:next,boundary});
    i=next;
  }
  return swaps;
}
export function endReorder(state,cancel=false){
  if(!state.drag)return null;
  const original=state.drag.original;
  if(cancel)state.order=original.slice();
  state.drag=null;
  return {order:state.order.slice(),changed:!cancel&&state.order.some((id,i)=>id!==original[i]),cancelled:cancel};
}
export function springStep(body,target,dt,options=REORDER_PRESET){
  const {stiffness,damping,mass}={...REORDER_PRESET,...options};
  if(!(stiffness>0&&damping>0&&mass>0))throw new RangeError('Invalid spring');
  if(!Number.isFinite(dt)||dt<=0)return false;
  dt=Math.min(dt,.033);
  const count=Math.max(1,Math.ceil(dt/.008)),h=dt/count;
  for(let i=0;i<count;i++){
    body.v+=((target-body.y)*stiffness-damping*body.v)/mass*h;
    body.y+=body.v*h;
  }
  if(Math.abs(target-body.y)<.15&&Math.abs(body.v)<.4){body.y=target;body.v=0;return false;}
  return true;
}
