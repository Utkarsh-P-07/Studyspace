const root=document.getElementById('floatingShell');
const popup=document.getElementById('petPopup');
const views={setup:document.getElementById('studyStart'),timer:document.getElementById('studyTimer'),finish:document.getElementById('studyFinish'),note:document.getElementById('noteView')};
const title=document.getElementById('popupTitle');
const kicker=document.getElementById('popupKicker');
let mode='',state={timer:null,finish:null,subjects:[]};
let dragState=null,suppressNextOpen=false;

function send(command,payload){window.studyspaceDesktop?.sendPetCommand(command,payload)}
function clock(seconds){const value=Math.max(0,Math.floor(Number(seconds)||0));return`${String(Math.floor(value/3600)).padStart(2,'0')}:${String(Math.floor(value/60)%60).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`}
function renderMode(){
  Object.values(views).forEach(view=>view.hidden=true);
  if(mode==='setup'){title.textContent='What are you studying?';kicker.textContent='NEW STUDY SESSION';views.setup.hidden=false}
  if(mode==='timer'){title.textContent=state.timer?.running?'Study timer':'Timer paused';kicker.textContent='MOCHI IS WITH YOU';views.timer.hidden=false;document.getElementById('timerValue').textContent=clock(state.timer?.activeSeconds);document.getElementById('timerStatus').textContent=state.timer?.running?'STUDYING':'PAUSED';document.getElementById('timerSubject').textContent=state.timer?.subject||'Study';document.getElementById('timerTopic').textContent=state.timer?.topic||'Session in progress';document.getElementById('toggleTimer').textContent=state.timer?.running?'Ⅱ Pause':'▶ Resume'}
  if(mode==='finish'){title.textContent='Session complete';kicker.textContent=`${clock(state.finish?.seconds)} STUDIED`;views.finish.hidden=false}
  if(mode==='note'){title.textContent='Quick note';kicker.textContent='SAVE A THOUGHT';views.note.hidden=false}
}
function openPopup(next){
  popup.hidden=false;root.classList.add('is-expanded');window.studyspaceDesktop?.setPetPopupOpen(true);
  mode=next==='study'?(state.finish?'finish':state.timer?'timer':'setup'):next;
  renderMode();
  const focus=mode==='setup'?'studySubject':mode==='note'?'noteTitle':mode==='finish'?'finishSummary':null;
  if(focus)setTimeout(()=>document.getElementById(focus)?.focus(),80);
}
function closePopup(){popup.hidden=true;root.classList.remove('is-expanded');window.studyspaceDesktop?.setPetPopupOpen(false);mode=''}
function sync(next){
  const priorFinish=state.finish?.endedAt;
  state=next||{timer:null,finish:null,subjects:[]};
  if(state.finish&&state.finish.endedAt!==priorFinish)document.getElementById('finishSummary').value='';
  const list=document.getElementById('petSubjects');
  list.replaceChildren(...(state.subjects||[]).map(subject=>{const option=document.createElement('option');option.value=subject;return option}));
  if(popup.hidden)return;
  if(mode!=='note'){
    if(state.finish)mode='finish';
    else if(state.timer)mode='timer';
    else if(mode==='timer')mode='setup';
  }
  renderMode();
}

document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>{
  const command=button.dataset.command;
  if(command==='open'){if(suppressNextOpen){suppressNextOpen=false;return}closePopup();send('open')}
  else if(command==='study')openPopup('study');
  else if(command==='note'){document.getElementById('noteTitle').value='';document.getElementById('noteSubject').value='';document.getElementById('noteBody').value='';openPopup('note')}
}));
const petWrap=document.getElementById('petWrap');
petWrap.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.target.closest('.actions')||event.target.closest('.pet-popup'))return;
  dragState={pointerId:event.pointerId,startX:event.screenX,startY:event.screenY,lastX:event.screenX,lastY:event.screenY,moved:false,mascot:Boolean(event.target.closest('.mascot'))};
  event.target.setPointerCapture?.(event.pointerId);
});
petWrap.addEventListener('pointermove',event=>{
  if(!dragState||event.pointerId!==dragState.pointerId)return;
  const distance=Math.hypot(event.screenX-dragState.startX,event.screenY-dragState.startY);
  if(!dragState.moved&&distance>6){dragState.moved=true;window.studyspaceDesktop?.movePetBy(event.screenX-dragState.startX,event.screenY-dragState.startY)}
  else if(dragState.moved)window.studyspaceDesktop?.movePetBy(event.screenX-dragState.lastX,event.screenY-dragState.lastY);
  dragState.lastX=event.screenX;dragState.lastY=event.screenY;
  if(dragState.moved)event.preventDefault();
});
petWrap.addEventListener('pointerup',event=>{
  if(!dragState||event.pointerId!==dragState.pointerId)return;
  if(dragState.moved)window.studyspaceDesktop?.finishPetMove();
  if(dragState.moved&&dragState.mascot){suppressNextOpen=true;setTimeout(()=>{suppressNextOpen=false},1000)}
  dragState=null;
});
petWrap.addEventListener('pointercancel',()=>{if(dragState?.moved)window.studyspaceDesktop?.finishPetMove();dragState=null});
document.getElementById('popupClose').addEventListener('click',closePopup);
document.getElementById('startTimer').addEventListener('click',()=>send('timer-start',{subject:document.getElementById('studySubject').value,topic:document.getElementById('studyTopic').value}));
document.getElementById('toggleTimer').addEventListener('click',()=>send('timer-pause'));
document.getElementById('stopTimer').addEventListener('click',()=>send('timer-stop'));
document.getElementById('saveSession').addEventListener('click',()=>{send('finish-save',{summary:document.getElementById('finishSummary').value});closePopup()});
document.getElementById('saveNote').addEventListener('click',()=>{const title=document.getElementById('noteTitle').value,subject=document.getElementById('noteSubject').value,body=document.getElementById('noteBody').value;if(!title.trim()&&!body.trim()){document.getElementById('noteBody').focus();return}send('quick-note-save',{title,subject,body});closePopup()});
document.querySelectorAll('.popup-view input,.popup-view textarea').forEach(input=>input.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.tagName==='INPUT'&&mode==='setup'){event.preventDefault();if(event.target.id==='studySubject')document.getElementById('studyTopic').focus();else document.getElementById('startTimer').click()}}));
window.studyspaceDesktop?.onPetTimerState(sync);
window.studyspaceDesktop?.onPetScale(scale=>root.style.setProperty('--pet-scale',String(scale)));
