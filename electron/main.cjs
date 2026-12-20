const {app,BrowserWindow,Tray,Menu,nativeImage,screen,ipcMain}=require('electron');
const path=require('node:path');

let mainWindow=null,petWindow=null,tray=null,quitting=false,petPopupOpen=false;
let petSettings={visible:false,alwaysOnTop:true,size:70};
let petTimerState={timer:null,finish:null,subjects:[]};
const dataRoot=app.isPackaged?path.join(path.dirname(app.getPath('exe')),'studyspace-data'):path.join(__dirname,'..','.studyspace-data');
app.setPath('userData',dataRoot);
app.setPath('sessionData',path.join(dataRoot,'session'));
app.setPath('cache',path.join(dataRoot,'cache'));
const gotLock=app.requestSingleInstanceLock();
if(!gotLock)app.quit();
else{
  app.setAppUserModelId('local.studyspace.app');
  app.whenReady().then(()=>{createMainWindow();createPet();createTray();app.on('activate',showMain)});
  app.on('second-instance',showMain);
  app.on('before-quit',()=>{quitting=true});
  app.on('window-all-closed',()=>{});
}
function dispatchToMain(command,payload){if(!mainWindow||mainWindow.isDestroyed())createMainWindow();const deliver=()=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('pet-command',command,payload)};if(mainWindow.webContents.isLoading())mainWindow.webContents.once('did-finish-load',deliver);else deliver()}
function showMain(command){if(!mainWindow||mainWindow.isDestroyed())createMainWindow();else{mainWindow.show();mainWindow.focus()}if(command)dispatchToMain(command)}
function petScale(value){const n=typeof value==='number'?value:value==='small'?60:value==='large'?95:70;return Math.max(55,Math.min(100,n))/100}
function applyPetBounds(){
  if(!petWindow||petWindow.isDestroyed())return;
  const scale=petScale(petSettings.size),closedWidth=Math.round(176*scale),closedHeight=Math.round(204*scale),width=petPopupOpen?250:closedWidth,height=petPopupOpen?445:closedHeight;
  const saved=petSettings.position,area=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?screen.getDisplayNearestPoint({x:saved.x+closedWidth/2,y:saved.y+closedHeight/2}).workArea:screen.getPrimaryDisplay().workArea;
  let anchor=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)?saved:{x:area.x+area.width-closedWidth-12,y:area.y+area.height-closedHeight-8};
  anchor={x:Math.min(Math.max(anchor.x,area.x),Math.max(area.x,area.x+area.width-closedWidth)),y:Math.min(Math.max(anchor.y,area.y),Math.max(area.y,area.y+area.height-closedHeight))};
  let x=anchor.x-(width-closedWidth)/2,y=anchor.y-(height-closedHeight),maxX=Math.max(area.x,area.x+area.width-width),maxY=Math.max(area.y,area.y+area.height-height);
  x=Math.min(Math.max(x,area.x),maxX);y=Math.min(Math.max(y,area.y),maxY);
  petSettings.position={x:x+(width-closedWidth)/2,y:y+height-closedHeight};
  petWindow.setBounds({x,y,width,height});petWindow.webContents.send('pet-scale',scale);
}
function createMainWindow(){
  mainWindow=new BrowserWindow({width:1240,height:850,minWidth:790,minHeight:620,show:false,backgroundColor:'#f8f8fc',title:'Studyspace',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  mainWindow.loadFile(path.join(__dirname,'..','dist','index.html'));
  mainWindow.once('ready-to-show',()=>mainWindow.show());
  mainWindow.on('close',event=>{if(!quitting){event.preventDefault();mainWindow.hide()}});
  mainWindow.on('closed',()=>{mainWindow=null});
}
function createPet(){
  const scale=petScale(petSettings.size),width=Math.round(176*scale),height=Math.round(204*scale),area=screen.getPrimaryDisplay().workArea;
  petWindow=new BrowserWindow({width,height,x:area.x+area.width-width-12,y:area.y+area.height-height-8,show:false,frame:false,transparent:true,resizable:false,hasShadow:false,skipTaskbar:true,alwaysOnTop:true,focusable:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  petWindow.setAlwaysOnTop(true,'screen-saver');
  petWindow.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});
  petWindow.loadFile(path.join(__dirname,'pet.html'));
  petWindow.webContents.on('did-finish-load',()=>{petWindow?.webContents.send('pet-scale',petScale(petSettings.size));petWindow?.webContents.send('pet-timer-state',petTimerState)});
  petWindow.once('ready-to-show',()=>{if(petSettings.visible)petWindow.showInactive()});
  petWindow.on('close',event=>{if(!quitting){event.preventDefault();petWindow.hide()}});
  ipcMain.on('pet:command',(_,command,payload)=>{if(command==='hide'){petSettings.visible=false;petWindow?.hide();return}if(command==='open'){showMain('open');return}dispatchToMain(command,payload)});
  ipcMain.on('pet:popup-state',(_,open)=>{petPopupOpen=Boolean(open);applyPetBounds();if(petPopupOpen){mainWindow?.hide();if(petSettings.visible)petWindow?.showInactive()}});
  ipcMain.on('pet:move-by',(_,deltaX,deltaY)=>{
    if(!petWindow||petWindow.isDestroyed())return;
    const bounds=petWindow.getBounds(),nextX=bounds.x+Math.round(Number(deltaX)||0),nextY=bounds.y+Math.round(Number(deltaY)||0),area=screen.getDisplayNearestPoint({x:nextX+bounds.width/2,y:nextY+bounds.height/2}).workArea;
    const x=Math.min(Math.max(nextX,area.x),Math.max(area.x,area.x+area.width-bounds.width)),y=Math.min(Math.max(nextY,area.y),Math.max(area.y,area.y+area.height-bounds.height));
    petWindow.setPosition(x,y,false);
    const scale=petScale(petSettings.size),closedWidth=Math.round(176*scale),closedHeight=Math.round(204*scale);
    petSettings.position={x:x+(bounds.width-closedWidth)/2,y:y+bounds.height-closedHeight};
  });
  ipcMain.on('pet:move-end',()=>mainWindow?.webContents.send('pet-position',petSettings.position));
  ipcMain.on('pet:timer-state',(_,state)=>{petTimerState=state||{timer:null,finish:null,subjects:[]};petWindow?.webContents.send('pet-timer-state',petTimerState)});
  ipcMain.on('pet:settings',(_,settings={})=>{
    if(typeof settings.visible==='boolean')petSettings.visible=settings.visible;
    if(typeof settings.alwaysOnTop==='boolean')petSettings.alwaysOnTop=settings.alwaysOnTop;
    if(typeof settings.size==='number'||['small','normal','large'].includes(settings.size))petSettings.size=settings.size;
    if(settings.position&&Number.isFinite(settings.position.x)&&Number.isFinite(settings.position.y))petSettings.position={x:settings.position.x,y:settings.position.y};
    applyPetBounds();
    petWindow?.setAlwaysOnTop(petSettings.alwaysOnTop,'screen-saver');
    if(petSettings.visible)petWindow?.showInactive();else petWindow?.hide();
  });
  ipcMain.on('pet:show',()=>{petSettings.visible=true;petWindow?.showInactive()});
}
function createTray(){
  const icon=nativeImage.createFromDataURL('data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="8" fill="#7568d7"/><text x="16" y="24" text-anchor="middle" font-size="24" fill="white">✦</text></svg>').toString('base64'));
  tray=new Tray(icon);tray.setToolTip('Studyspace — study companion');
  tray.setContextMenu(Menu.buildFromTemplate([{label:'Open Studyspace',click:()=>showMain('open')},{label:'Start studying',click:()=>showMain('start')},{label:'Quick note',click:()=>showMain('note')},{type:'separator'},{label:'Toggle study pet',click:()=>{petSettings.visible=!petSettings.visible;if(petSettings.visible)petWindow?.showInactive();else petWindow?.hide()}},{type:'separator'},{label:'Quit Studyspace',click:()=>{quitting=true;app.quit()}}]));
  tray.on('double-click',()=>showMain('open'));
}
