import {render} from "solid-js/web";
import {createSignal,For,Show} from "solid-js";
import "../../src/index.css";
import {WeddingSponsoredPlacement} from "../../src/components/WeddingSponsoredPlacement";
import {WeddingPartnerPortal} from "../../src/components/WeddingPartnerPortal";
import UsageAdminWeddingPartners from "../../src/components/UsageAdminWeddingPartners";
import {WeddingCelebrantPriceCheck} from "../../src/components/WeddingCelebrantPriceCheck";
import {favourCreativeEligible,partnerFeatureAllowed} from "../../src/lib/weddingPartnerContent";
function Fixture(){
 const [requested,setRequested]=createSignal(false),[names,setNames]=createSignal(""),[date,setDate]=createSignal("");
 const mode=new URLSearchParams(location.search).get('mode');
 if(mode==='admin')return <UsageAdminWeddingPartners/>;
 if(mode==='portal')return <><WeddingPartnerPortal userId="couple-one" onSignIn={()=>{}}/><nav aria-label="Available sections"><For each={['people','budget','seating','rsvp','registry']}>{f=><Show when={partnerFeatureAllowed(f)}><button>{f}</button></Show>}</For></nav></>;
 if(mode==='slider')return <WeddingCelebrantPriceCheck weddingPlanId="fixture"/>;
 return <div class="mx-auto max-w-4xl p-3"><h2>Vendor comparison</h2><WeddingSponsoredPlacement category="venue"/>
 <label>Couple names<input value={names()} onInput={e=>setNames(e.currentTarget.value)}/></label><label>Wedding date<input value={date()} onInput={e=>setDate(e.currentTarget.value)}/></label><button onClick={()=>setRequested(true)}>Research personalised favours</button><WeddingSponsoredPlacement kind="favour" enabled={requested()&&favourCreativeEligible(names(),date())}/></div>;
}
render(()=><Fixture/>,document.getElementById('root')!);
