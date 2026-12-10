import { createHash, timingSafeEqual } from 'node:crypto';
import { handleUpload } from '@vercel/blob/client';

const MAX=1024*1024*1024;
const extensions=new Set(['mp4','webm','mov','mkv','avi','m4v','mpeg','mpg','ogv','3gp','3g2','wmv','flv','ts','mts','m2ts']);
const types=['video/*','application/ogg','application/mp4','application/octet-stream','application/vnd.rn-realmedia'];
const digest=value=>createHash('sha256').update(value,'utf8').digest();
function storeId(){
 const value=(process.env.BLOB_STORE_ID||process.env.BLOB_READ_WRITE_TOKEN?.split('_')[3]||'').replace(/^store_/i,'').toLowerCase();
 return /^[a-z0-9]+$/.test(value)?value:null;
}
function publicUrl(store,id){return 'https://'+store+'.public.blob.vercel-storage.com/mallabs-videos/'+id;}

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
 res.setHeader('X-Content-Type-Options','nosniff');
 const store=storeId();
 if(req.method==='GET'||req.method==='HEAD'){
  const id=req.query?.id;
  if(typeof id!=='string'||!(/^[a-f0-9]{32}\.[a-z0-9]{2,5}$/).test(id)||!extensions.has(id.split('.').pop()))return res.status(404).end();
  if(!store)return res.status(503).end();
  res.setHeader('Location',publicUrl(store,id));
  return res.status(307).end();
 }
 if(req.method!=='POST'){res.setHeader('Allow','GET, HEAD, POST');return res.status(405).json({error:'Method not allowed.'});}
 const secret=process.env.VIDEO_UPLOAD_PASSWORD;
 const token=process.env.BLOB_READ_WRITE_TOKEN;
 if(!store||!token||!secret||secret.length<24)return res.status(503).json({error:'Video storage is not configured.'});
 let body;
 try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;}
 catch{return res.status(400).json({error:'Invalid request.'});}
 try{
  const result=await handleUpload({body,request:req,token,
   onBeforeGenerateToken:async(pathname,clientPayload)=>{
    let payload;
    try{payload=JSON.parse(clientPayload||'{}');}catch{throw new Error('Invalid upload request.');}
    if(typeof payload.password!=='string'||payload.password.length>1024||!timingSafeEqual(digest(payload.password),digest(secret)))throw new Error('Incorrect upload password.');
    if(typeof pathname!=='string'||!/^mallabs-videos\/[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(pathname)||!extensions.has(pathname.split('.').pop()))throw new Error('Unsupported video path.');
    if(!Number.isSafeInteger(payload.size)||payload.size<1||payload.size>MAX)throw new Error('File must be between 1 byte and 1 GiB.');
    return {allowedContentTypes:types,maximumSizeInBytes:payload.size,validUntil:Date.now()+4*60*60*1000,addRandomSuffix:false,allowOverwrite:false};
   },
   onUploadCompleted:async()=>{}
  });
  return res.status(200).json(result);
 }catch(error){
  const safe=['Incorrect upload password.','Invalid upload request.','Unsupported video path.','File must be between 1 byte and 1 GiB.'];
  return res.status(400).json({error:safe.includes(error?.message)?error.message:'Video upload authorization failed.'});
 }
}
