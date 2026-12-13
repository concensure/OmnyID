import { render } from "solid-js/web";
import { createSignal } from "solid-js";
import "../../src/index.css";
import { WeddingRsvpInvitationTemplateGallery } from "../../src/components/WeddingRsvpInvitationTemplateGallery";
import { WeddingRsvpInvitationPreview } from "../../src/components/WeddingRsvpInvitationPreview";
import { createWeddingRsvpInvitationSiteDraft } from "../../src/lib/weddingRsvpInvitationSiteState";
import { applyGiftDraft } from "../../src/lib/weddingGiftRegistryState";
function Fixture() {
  const [chosen, setChosen] = createSignal("none");
  const site = applyGiftDraft(createWeddingRsvpInvitationSiteDraft("editorial", undefined, { coupleNames: "Taylor & Morgan", introduction: "Our own welcome", eventDate: "2027-03-20" }), { mode: "registry", heading: "Gift note", message: "Your company is our favourite gift.", links: [{ label: "Our registry", url: "https://example.com/gifts" }] });
  return <div class="mx-auto max-w-5xl p-3"><h1>RSVP</h1><WeddingRsvpInvitationTemplateGallery onChoose={setChosen} /><p data-testid="chosen">Chosen: {chosen()}</p><details><summary>Current draft</summary><WeddingRsvpInvitationPreview site={site} label="Current draft preview" /></details></div>;
}
render(() => <Fixture />, document.getElementById("root")!);
