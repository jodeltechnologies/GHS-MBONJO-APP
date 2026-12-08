import {readFile} from 'node:fs/promises';
import {storyPhoto, storyHead, validStoryId} from '../src/story-share.js';
import {trustedOrigin} from '../src/origin.js';

export default async function story(req,res){
 res.setHeader('Cache-Control','no-store');
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
 const id=req.query?.story;
 if(typeof id!=='string'||!validStoryId.test(id))return res.status(404).send('Story not found.');
 try{
  const base=process.env.SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const query=new URL('/rest/v1/school_records',base);
  query.search=new URLSearchParams({select:'data',id:'eq.'+id,kind:'in.(post,event)','data->>status':'eq.published',limit:'1'});
  const response=await fetch(query,{headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Unavailable');
  const [row]=await response.json();
  if(!row)return res.status(404).send('Story not found.');
  const photo=storyPhoto(row.data);
  if(req.query.image==='1'){
   if(!photo)return res.status(404).send('Photo not found.');
   const [header,encoded]=photo.source.split(',');
   res.setHeader('Content-Type',header.slice(5,-7));
   return res.send(Buffer.from(encoded,'base64'));
  }
  const requestedOrigin=`https://${req.headers.host}`;
  const origin=trustedOrigin(requestedOrigin)?requestedOrigin:'https://ghs-mbonjo-app.vercel.app';
  const url=`${origin}/story/${id}`;
  const shell=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
  const head=storyHead(row.data,url,photo?`${url}/image`:`${origin}/crest.jpg`);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  return res.send(shell.replace(/<meta name="description"[^>]*><title>[^<]*<\/title>/,()=>head));
 }catch{
  return res.status(503).send('School news is temporarily unavailable.');
 }
}
