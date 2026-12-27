import { defineConfig, loadEnv } from 'vite'

// The web foreground SDK and service worker must use the same Captain project.
// Only Firebase public web configuration is emitted; no service account keys.
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'VITE_FIREBASE_');
 const config={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,projectId:env.VITE_FIREBASE_PROJECT_ID,storageBucket:env.VITE_FIREBASE_STORAGE_BUCKET,messagingSenderId:env.VITE_FIREBASE_MESSAGING_SENDER_ID,appId:env.VITE_FIREBASE_APP_ID};
 const ready=config.projectId==='asan-driver-e8a38'&&config.messagingSenderId==='982270543420'&&Boolean(config.apiKey&&config.appId);
 const script='self.CAPTAIN_FIREBASE_CONFIG='+JSON.stringify(ready?config:null)+';';
 return {
  server:{port:5174},
  plugins:[{
   name:'captain-firebase-worker-config',
   configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url?.split('?')[0]!=='/captain-firebase-config.js')return next();res.setHeader('Content-Type','application/javascript');res.end(script);});},
   generateBundle(){this.emitFile({type:'asset',fileName:'captain-firebase-config.js',source:script});}
  }]
 };
});