const{contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studyspaceDesktop',{
  onPetCommand(callback){const listener=(_,command,payload)=>callback(command,payload);ipcRenderer.on('pet-command',listener);return()=>ipcRenderer.removeListener('pet-command',listener)},
  sendPetCommand(command,payload){ipcRenderer.send('pet:command',command,payload)},
  setPetSettings(settings){ipcRenderer.send('pet:settings',settings)},
  setPetPopupOpen(open){ipcRenderer.send('pet:popup-state',Boolean(open))},
  movePetBy(deltaX,deltaY){ipcRenderer.send('pet:move-by',deltaX,deltaY)},
  finishPetMove(){ipcRenderer.send('pet:move-end')},
  onPetPosition(callback){const listener=(_,position)=>callback(position);ipcRenderer.on('pet-position',listener);return()=>ipcRenderer.removeListener('pet-position',listener)},
  setPetTimerState(state){ipcRenderer.send('pet:timer-state',state)},
  onPetTimerState(callback){const listener=(_,state)=>callback(state);ipcRenderer.on('pet-timer-state',listener);return()=>ipcRenderer.removeListener('pet-timer-state',listener)},
  onPetScale(callback){const listener=(_,scale)=>callback(scale);ipcRenderer.on('pet-scale',listener);return()=>ipcRenderer.removeListener('pet-scale',listener)},
  showPet(){ipcRenderer.send('pet:show')}
});
