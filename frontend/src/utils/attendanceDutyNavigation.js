import {Capacitor,registerPlugin} from '@capacitor/core';
import {dutyProtected} from './captainSystemStatus.js';
const plugin=registerPlugin('CaptainSystem');
export async function mayOpenAttendance(path){
 if(dutyProtected(path)||document.documentElement.dataset.captainDutyActive==='true')return false;
 if(Capacitor.getPlatform()!=='android')return true;
 if(!Capacitor.isPluginAvailable('CaptainSystem'))return false;
 let timer;
 try{const state=await Promise.race([plugin.trackingStatus(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1500);})]);return state?.trackingActive===false&&!dutyProtected(window.location.pathname)&&document.documentElement.dataset.captainDutyActive!=='true';}
 catch{return false;}finally{clearTimeout(timer);}
}
