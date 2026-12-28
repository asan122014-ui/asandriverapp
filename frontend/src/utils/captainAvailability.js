import {Capacitor,registerPlugin} from '@capacitor/core';
import axios from './axiosInstance';
const native=Capacitor.getPlatform()==='android';
const plugin=registerPlugin('CaptainAvailability');
const endpoint='/driver/dispatch-availability';
const rawBase='https://asan-driverapp.onrender.com/api'+endpoint;
let lease=null,timer=null,busy=false;
const heartbeatMs=300000;
function browserFix(){
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation)return reject(new Error('Location is not available.'));
  navigator.geolocation.getCurrentPosition(({coords,timestamp})=>resolve({latitude:coords.latitude,longitude:coords.longitude,accuracy:coords.accuracy,timestamp}),
   ()=>reject(new Error('Allow location access and turn on GPS to go on duty.')),
   {enableHighAccuracy:true,maximumAge:0,timeout:25000});
 });
}
const fix=()=>native?plugin.getFix():browserFix();
async function raw(path,token,body={}){
 const response=await fetch(rawBase+'/'+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error'});
 if(!response.ok)throw Object.assign(Error('Availability session unavailable.'),{status:response.status});
 return response.json();
}
function stopLocal(){
 if(timer)clearInterval(timer);timer=null;
 const old=lease;lease=null;
 if(native)return plugin.stop().catch(()=>{});
 if(old)return raw('stop',old).catch(()=>{});
 return Promise.resolve();
}
async function update(){
 if(!lease||busy)return;busy=true;const current=lease;
 try{const position=await fix();if(current!==lease)return;await raw('heartbeat',current,{position});}
 catch(e){if([401,403,409].includes(e.status)&&current===lease)await stopLocal();}
 finally{busy=false;}
}
export async function getAvailability(){
 const {data}=await axios.get(endpoint);
 if(!data?.success)throw Error('Availability is unavailable.');
 const state=data.data;
 if(state.onDuty){
  const running=native?(await plugin.status()).running:!!lease;
  // A restart must never silently resume collecting locations. If the old
  // device service was stopped, close the stale availability session.
  if(!running){await axios.put(endpoint,{onDuty:false});return {onDuty:false};}
 }
 return state;
}
export async function enableAvailability(){
 const position=await fix();
 const {data}=await axios.put(endpoint,{onDuty:true,position});
 const next=data?.data?.lease;
 if(!data?.success||!data?.data?.onDuty||!/^[0-9a-f]{64}$/.test(next??''))throw Error('Could not enable availability.');
 try{
  if(native){await plugin.start({lease:next});}
  else{lease=next;timer=setInterval(update,heartbeatMs);}
 }catch(error){await raw('stop',next).catch(()=>{});await stopLocal();throw error;}
 return {onDuty:true};
}
export async function disableAvailability(){
 // Location collection stops locally before the server confirms Off duty.
 await stopLocal();
 const {data}=await axios.put(endpoint,{onDuty:false});
 if(!data?.success||data.data?.onDuty!==false)throw Error('Could not confirm off duty. Check your connection.');
 return {onDuty:false};
}
if(typeof window!=='undefined'){
 window.addEventListener('asan:session-updated',()=>{if(!localStorage.getItem('accessToken'))void stopLocal();});
 window.addEventListener('asan:unauthorized',()=>{void stopLocal();});
}