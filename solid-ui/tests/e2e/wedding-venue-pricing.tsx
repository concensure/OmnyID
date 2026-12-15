import { createMemo, createSignal, For } from "solid-js";
import { render } from "solid-js/web";
import "../../src/index.css";
import { WeddingVendorChoiceCard } from "../../src/components/WeddingVendorChoiceCard";
import { repriceVenueComparison } from "../../src/lib/weddingVenueComparisonPricing";
import { vendorComparisonCardsForArtifact } from "../../src/lib/weddingVendorComparisonArtifactState";
import type { WeddingVendorRankingSource } from "../../src/lib/weddingVendorRankingState";
const source: WeddingVendorRankingSource = { id:"venue-a",title:"Harbour venue",category:"venue",provider:"Directory",url:"https://example.com/venue",websiteUrl:null,mapUrl:null,imageUrl:null,address:null,phone:null,email:null,instagramUrl:null,snippet:"",attributes:{seasonal_price_list:{status:"estimated",confidence:.3,authority:"inferred",value:JSON.stringify({model:"sydney-package-2",currency:"AUD",region:"greater_sydney",low:160,high:220,anchor:"seasonal_range",observedOn:"2026-12-15",sourceUrl:"https://www.wedlockers.com.au/wedding-venues/sydney/",conditions:"Evening package; ceremony separate."})}}};
function Fixture() {
 const [date,setDate]=createSignal("2027-07-03");
 const cards=createMemo(()=>vendorComparisonCardsForArtifact(repriceVenueComparison({weddingPlanId:"plan-a",venuePricingSnapshot:{sources:[source],requirements:{dateOrSeason:"2027-07-03",guestCount:"100"},policy:"2"}}, {eventDate:date(),guestCount:"100"},new Date("2026-12-15T12:00:00Z"))));
 return <div class="mx-auto max-w-xl p-4"><label>Wedding date<input aria-label="Wedding date" type="date" value={date()} onInput={event=>setDate(event.currentTarget.value)}/></label><For each={cards()}>{card=><WeddingVendorChoiceCard card={card}/>}</For></div>;
}
render(()=> <Fixture/>, document.getElementById("root")!);
