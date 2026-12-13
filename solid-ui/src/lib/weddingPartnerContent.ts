import { createSignal } from "solid-js";
import { apiFetch } from "./api";
export type PartnerContent = { id:string; kind:string; revision:number; image_url:string; website:string; category?:string; heading?:string; subheading?:string; slug?:string; features?:string[]; active?:boolean };
export const [partnerProfile,setPartnerProfile] = createSignal<PartnerContent|null>(null);
export const [partnerProfileReady,setPartnerProfileReady] = createSignal(false);
export function partnerFeatureAllowed(feature:string):boolean {
 const aliases:Record<string,string>={timeline:"plan",actions:"plan",guests:"people",family:"people",inspiration:"plan",vision:"plan",tasks:"plan",helpers:"plan"};
 feature=aliases[feature]??feature;
 if(!partnerProfileReady())return feature==="home";
 const p=partnerProfile();
 if(!p) return true;
 if(!p.active) return false;
 if(["rsvp","registry","memories"].includes(feature)&&!p.features?.includes("experimental"))return false;
 return feature==="home" || Boolean(p.features?.includes(feature));
}
export const FAVOUR_RESEARCH_EVENT="wedding:favour-research-requested";
export function requestFavourCreative(title:string){
 if(/\b(favou?rs?|bonbonni[eè]res?)\b/i.test(title) && /personalised|personalized|custom|engraved|candles?|chocolates?|soaps?|biscuits?|cookies?|seeds?|plants?|jars?|keyrings?|magnets?|coasters?|bottles?/i.test(title))window.dispatchEvent(new Event(FAVOUR_RESEARCH_EVENT));
}
export function favourCreativeEligible(names:string,date:string):boolean {
 return names.trim().split(/\s+(?:and|&)\s+|\s*\+\s*/i).filter(x=>x.trim()).length>=2 && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date));
}
export const loadPartnerContent=(kind:string,category="")=>apiFetch<{items:PartnerContent[]}>(`/wedding/partner-content?${new URLSearchParams({kind,category})}`);
