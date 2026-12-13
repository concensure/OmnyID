import {createEffect,createSignal,onCleanup,Show} from "solid-js";
import {apiUrlForPath,sessionBearerToken} from "@/lib/api";

/** Fetch authenticated bytes, then render a revocable blob permitted by the workspace CSP. */
export function WeddingPartnerImage(props:{src:string;alt:string;class?:string;onUnavailable?:()=>void}){
 const [url,setUrl]=createSignal("");
 createEffect(()=>{
  const path=props.src;setUrl("");
  if(/^data:image\/(png|jpeg|webp);base64,/.test(path)){setUrl(path);return;}
  if(!/^\/wedding\/partner-content\/[0-9A-HJKMNP-TV-Z]{26}\/image$/.test(path))return;
  const abort=new AbortController();let objectUrl="";let current=true;
  const headers=new Headers({Accept:"image/png"});const token=sessionBearerToken();if(token)headers.set("Authorization",`Bearer ${token}`);
  void fetch(apiUrlForPath(path),{credentials:"include",headers,signal:abort.signal}).then(async response=>{
   if(!response.ok||!response.headers.get("content-type")?.startsWith("image/png"))throw new Error("Image unavailable");
   const blob=await response.blob();if(!current)return;objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);
  }).catch(()=>{if(current)props.onUnavailable?.();});
  onCleanup(()=>{current=false;abort.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);});
 });
 return <Show when={url()}><img src={url()} alt={props.alt} class={props.class} referrerpolicy="no-referrer" onError={()=>props.onUnavailable?.()}/></Show>;
}
