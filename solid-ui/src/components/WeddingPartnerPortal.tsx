import {WeddingPartnerImage} from "./WeddingPartnerImage";
import { createEffect,createResource,createSignal,onCleanup,Show } from "solid-js";
import { apiFetch } from "@/lib/api";
import { partnerProfile,partnerProfileReady,setPartnerProfile,setPartnerProfileReady,type PartnerContent } from "@/lib/weddingPartnerContent";
import {WeddingExperimentalBadge} from "./WeddingExperimentalBadge";
export function WeddingPartnerPortal(props:{userId?:string;onSignIn:()=>void}){
 const slug=new URLSearchParams(location.search).get("partner")??"";
 const [landing]=createResource(()=>slug||false,s=>apiFetch<PartnerContent>(`/wedding/partner-portal/${encodeURIComponent(s)}`));
 const [error,setError]=createSignal("");const [busy,setBusy]=createSignal(false);
 createEffect(()=>{const id=props.userId;setError("");setPartnerProfile(null);setPartnerProfileReady(false);if(!id){setPartnerProfileReady(true);return;}let current=true;
  apiFetch<PartnerContent|null>("/wedding/partner-profile").then(p=>{if(current){setPartnerProfile(p);setPartnerProfileReady(true);}}).catch(()=>{if(current)setError("Your portal settings could not be loaded. Reload before planning.");});
  // Account transitions invalidate late responses.
  onCleanup(()=>{current=false;});
 });
 const join=async()=>{if(!props.userId){props.onSignIn();return;}setBusy(true);try{setPartnerProfile(await apiFetch<PartnerContent>("/wedding/partner-profile",{method:"POST",bodyJson:{slug}}));setPartnerProfileReady(true);location.assign("/workspace/?source=wedding&view=response_queue");}catch{setError("This portal could not be joined. Please try again.");}finally{setBusy(false);}};
 const display=()=>partnerProfile()??(landing.error?null:landing());
 return <><Show when={props.userId&&!partnerProfileReady()&&!error()}><p role="status" class="mb-3 text-sm text-slate-600">Loading your planner settings…</p></Show><Show when={display()||landing.error||error()}><section class="mx-auto mb-4 max-w-5xl rounded-2xl border border-stone-200 bg-stone-50 p-4"><WeddingExperimentalBadge/><Show when={display()}>{p=><div class="flex flex-wrap items-center gap-4"><WeddingPartnerImage src={p().image_url} alt={p().heading??"Partner portal"} class="h-20 w-32 rounded-lg object-contain"/><div class="min-w-0 flex-1"><h2 class="text-xl font-semibold text-teal-950">{p().heading}</h2><p class="text-sm text-slate-600">{p().subheading}</p><p class="mt-1 text-xs text-slate-500">Private planning, hosted by OmnyID. Your venue or celebrant cannot read your plan unless you explicitly share it.</p></div><Show when={slug&&!partnerProfile()}><button type="button" disabled={busy()} class="min-h-11 rounded-lg bg-teal-800 px-4 text-white" onClick={()=>void join()}>{props.userId?"Use this planning portal":"Register or sign in"}</button></Show><Show when={partnerProfile()?.active===false}><p role="status">This partner portal is currently paused. Your saved plan is retained.</p></Show></div>}</Show><p role="status" class="text-sm text-rose-800">{error()|| (landing.error?"This partner portal is unavailable.":"")}</p></section></Show></>;
}
