import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { issueSignedToken, presignUrl } from '@vercel/blob';

const MAX=500*1024*1024;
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
 if(!store||!secret||secret.length<24)return res.status(503).json({error:'Video storage is not configured. The site owner must connect a public Blob store and configure an upload password of at least 24 characters.'});
 let body;
 try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;}
 catch{return res.status(400).json({error:'Invalid request.'});}
 if(typeof body?.password!=='string'||body.password.length>1024||!timingSafeEqual(digest(body.password),digest(secret)))return res.status(403).json({error:'Incorrect upload password.'});
 const ext=typeof body.name==='string'?body.name.split('.').pop().toLowerCase():'';
 if(!extensions.has(ext))return res.status(400).json({error:'Unsupported video file extension.'});
 if(!Number.isSafeInteger(body.size)||body.size<1||body.size>MAX)return res.status(400).json({error:'File must be between 1 byte and 500 MiB.'});
 const id=randomBytes(16).toString('hex')+'.'+ext;
 const pathname='mallabs-videos/'+id;
 const validUntil=Date.now()+60*60*1000;
 try{
  const constraints={allowedContentTypes:types,maximumSizeInBytes:body.size};
  const token=await issueSignedToken({pathname,operations:['put'],validUntil,...constraints});
  const {presignedUrl}=await presignUrl(token,{operation:'put',pathname,access:'public',validUntil,...constraints,addRandomSuffix:false,allowOverwrite:false});
  return res.status(200).json({uploadUrl:presignedUrl,id,publicUrl:publicUrl(store,id)});
 }catch(error){
  console.error('Video storage signing failed:',error?.name||'Error');
  return res.status(503).json({error:'Unable to prepare upload. Check that a public Vercel Blob store is connected to this project.'});
 }
}
