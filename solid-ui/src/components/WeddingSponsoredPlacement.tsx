import {WeddingPartnerImage} from "./WeddingPartnerImage";
import { createEffect, createResource, createSignal, Show } from "solid-js";
import { apiFetch,readSession } from "@/lib/api";
import { loadPartnerContent } from "@/lib/weddingPartnerContent";
export function WeddingSponsoredPlacement(props:{kind?:"sponsor"|"favour";category?:string;enabled?:boolean}){
 const [dismissed,setDismissed]=createSignal(false),[confirm,setConfirm]=createSignal(false),[busy,setBusy]=createSignal(false),[error,setError]=createSignal("");
 const [content]=createResource(()=>props.enabled!==false ? `${props.kind??"sponsor"}:${props.category??""}`:false,()=>loadPartnerContent(props.kind??"sponsor",props.category).catch(()=>({items:[]})));
 const item=()=>content()?.items[0];
 const dismissKey=()=>`wedding:sponsor-dismissed:${readSession()?.user?.id??"anonymous"}:${item()?.id}:${item()?.revision}`;
 createEffect(()=>{item();try{setDismissed(sessionStorage.getItem(dismissKey())==="1");}catch{setDismissed(false);}});
 const dismiss=()=>{setDismissed(true);try{sessionStorage.setItem(dismissKey(),"1");}catch{}};
 const visit=async()=>{if(!item()||busy())return;setBusy(true);setError("");try{
  const result=await apiFetch<{website:string}>(`/wedding/partner-content/${item()!.id}/click`,{method:"POST",bodyJson:{event_id:crypto.randomUUID().replaceAll("-",""),confirmed:true}});
  // The destination is revalidated against the active server record at click time.
  const a=document.createElement("a");a.href=result.website;a.rel="noreferrer noopener";a.click();
 }catch{setError("The visit could not be recorded. Please try again.");setBusy(false);}};
 return <Show when={!dismissed()&&item()}>{entry=><aside class="relative mt-4 w-full overflow-hidden rounded-xl border border-wedding-border bg-white" aria-label="Sponsored listing">
  <div class="flex items-center justify-between px-3 py-1"><span class="text-[10px] font-medium tracking-wide text-slate-500">Sponsored</span><button type="button" class="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100" aria-label="Dismiss sponsored listing" onClick={dismiss}>×</button></div>
  <button type="button" class="block w-full focus-visible:outline-2 focus-visible:outline-teal-700" aria-label={`Visit ${new URL(entry().website).hostname}`} onClick={()=>setConfirm(true)}><WeddingPartnerImage src={entry().image_url} alt="Sponsored partner" class="max-h-64 w-full object-contain" onUnavailable={()=>setDismissed(true)}/></button>
  <Show when={confirm()}><div role="dialog" aria-modal="false" aria-label="Visit partner website" class="border-t bg-stone-50 p-4"><p class="text-sm text-slate-800">Continue to {new URL(entry().website).hostname} to explore or create your item? This is a third-party website. Your names, date and planning information will not be sent. This visit is counted with its date and time.</p><div class="mt-3 flex gap-3"><button type="button" class="min-h-11 rounded-lg bg-teal-800 px-4 text-white" disabled={busy()} onClick={()=>void visit()}>Continue to website</button><button type="button" class="min-h-11 rounded-lg border px-4" onClick={()=>setConfirm(false)}>Cancel</button></div><p role="status" class="mt-2 text-sm text-rose-800">{error()}</p></div></Show>
 </aside>}</Show>;
}
