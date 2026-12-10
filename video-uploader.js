
import { upload } from '@vercel/blob/client';
const el=id=>document.getElementById(id);
const MAX=1024*1024*1024;
el('upload').addEventListener('submit',async e=>{
 e.preventDefault();
 const file=el('file').files[0];
 if(!file||!file.size||file.size>MAX){el('status').textContent='Select a non-empty video no larger than 1 GiB (1024 MiB).';return;}
 el('result').hidden=true;el('submit').disabled=true;el('file').disabled=true;el('password').disabled=true;el('progress').hidden=false;el('progress').value=0;el('status').textContent='Preparing upload…';
 try{
  const ext=file.name.split('.').pop().toLowerCase();
  const allowed=new Set(['mp4','webm','mov','mkv','avi','m4v','mpeg','mpg','ogv','3gp','3g2','wmv','flv','ts','mts','m2ts']);
  if(!allowed.has(ext))throw new Error('Unsupported video file extension.');
  const id=crypto.randomUUID().replaceAll('-','')+'.'+ext;
  const types={mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',mkv:'video/x-matroska',avi:'video/x-msvideo',m4v:'video/x-m4v',mpeg:'video/mpeg',mpg:'video/mpeg',ogv:'video/ogg','3gp':'video/3gpp','3g2':'video/3gpp2',wmv:'video/x-ms-wmv',flv:'video/x-flv',ts:'video/mp2t',mts:'video/mp2t',m2ts:'video/mp2t'};
  el('status').textContent='Uploading…';
  await upload('mallabs-videos/'+id,file,{
   access:'public',contentType:types[ext],handleUploadUrl:'/api/video-upload',multipart:file.size>=100*1024*1024,
   clientPayload:JSON.stringify({password:el('password').value,size:file.size}),
   onUploadProgress:({percentage})=>{const pct=Math.min(99,Math.round(percentage));el('progress').value=pct;el('status').textContent=pct===99?'Finishing upload…':'Uploading… '+pct+'%';}
  });
  const watch=new URL('/watch/'+id,location.origin).href;
  el('watch').value=watch;el('direct').value=new URL('/video/'+id,'https://www.mallabs.co.za').href;el('preview').href=watch;
  el('progress').value=100;el('status').textContent='Upload complete.';el('result').hidden=false;
 }catch(error){el('status').textContent=error.message||'Upload failed.';}
 finally{el('submit').disabled=false;el('file').disabled=false;el('password').disabled=false;}
});
for(const button of document.querySelectorAll('[data-copy]')){
 button.addEventListener('click',async()=>{
  const field=el(button.dataset.copy);
  try{await navigator.clipboard.writeText(field.value);button.textContent='Copied!';setTimeout(()=>button.textContent='Copy',1500);}
  catch{field.focus();field.select();el('status').textContent='Link selected. Press Ctrl+C or use your device’s copy command.';}
 });
}
