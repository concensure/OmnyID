import { weddingDecisionSuggestions } from "../../src/lib/weddingDecisionSuggestions";
import type { AfpMessage } from "../../src/lib/api";
import { render } from "solid-js/web";
import { createSignal, type ComponentProps } from "solid-js";
import { WeddingSiteIntakeWizard } from "../../src/components/WeddingSiteIntakeWizard";
import "../../src/index.css";
import { DiaryView } from "../../src/components/DiaryView";
import { WeddingDateCalendar } from "../../src/components/WeddingDateCalendar";
import { WeddingDecisionPlanControls } from "../../src/components/WeddingDecisionPlanControls";
import { createWeddingDecisionPlanEditController, weddingCustomDecisionItem } from "../../src/lib/weddingDecisionPlanEditController";
import { newCustomPlanDecision, notApplicableDecisionIds } from "../../src/lib/decisionPlanEditState";
import { weddingDatePopularity } from "../../src/lib/weddingDatePopularity";
import type { SendAfpMessageInput } from "../../src/lib/api";

function Fixture() {
  const [date, setDate] = createSignal("2027-11-27");
  const [messages, setMessages] = createSignal<SendAfpMessageInput[]>([]);
  const intakeProps = {
    ...Object.fromEntries(["weddingExtractionText", "weddingExtractionNotice", "weddingFollowUpLocation", "weddingFollowUpGuests", "weddingFollowUpFormat", "weddingFollowUpBudget", "weddingFollowUpPriorities", "weddingFollowUpAtmosphere", "weddingFollowUpImageLinks", "weddingFollowUpCoupleNames", "weddingFollowUpVowPreference", "weddingFollowUpVowStyle", "weddingFollowUpRelationshipFacts", "weddingFollowUpVowChecklist", "weddingFollowUpNoim", "weddingFollowUpCelebrant"].map(name => [name, () => ""])),
    ...Object.fromEntries(["onWeddingExtractionTextInput", "onExtractFromMessage", "onWeddingFollowUpLocationInput", "onWeddingFollowUpGuestsInput", "onWeddingFollowUpFormatChange", "onWeddingFollowUpBudgetInput", "onWeddingFollowUpPrioritiesInput", "onWeddingFollowUpAtmosphereInput", "onWeddingFollowUpImageLinksInput", "onWeddingFollowUpCoupleNamesInput", "onClearVendors", "onToggleVendor", "onWeddingFollowUpVowPreferenceChange", "onWeddingFollowUpVowStyleChange", "onWeddingFollowUpRelationshipFactsInput", "onWeddingFollowUpVowChecklistInput", "onWeddingFollowUpNoimChange", "onWeddingFollowUpCelebrantChange", "onAdminDataConsentChange", "onSaveProgress", "onGenerateFollowUp"].map(name => [name, () => {}])),
    launch: { starterCards: [], nextQuestionLabel: "Tell us about your wedding" }, weddingFollowUpDate: date, onWeddingFollowUpDateInput: setDate, weddingFollowUpVendorIds: () => [], adminDataConsentEnabled: () => false, weddingTemplateFollowUp: () => null,
  } as unknown as ComponentProps<typeof WeddingSiteIntakeWizard>;
  const suggestions = weddingDecisionSuggestions({ scope: { kind: "wedding", key: "coverage-fixture", weddingPlanId: "plan-fixture", responseWorkspaceId: "coverage-fixture" }, artifacts: [], messages: [{ id: "intake-fixture", timestamp: "2026-12-15T01:00:00Z", subtype: "wedding_intake_profile", content: { kind: "wedding_intake_profile", wedding_plan_id: "plan-fixture", response_workspace_id: "coverage-fixture", atmosphere_description: "Garden ceremony", top_priorities: ["Music"] } } as AfpMessage] });
  const save = async (input: SendAfpMessageInput) => { setMessages([...messages(), input]); };
  const item = { ...weddingCustomDecisionItem(newCustomPlanDecision({ title: "Find a florist", nowIso: "2026-01-01T12:00:00Z" })), id: "florist-real", actionMetadata: { vendor_lead_time_category_id: "floral_designer" } };
  const decor = { ...item, id: "decor-real", title: "Choose candles", actionMetadata: { vendor_lead_time_category_id: "decor" } };
  const editor: ReturnType<typeof createWeddingDecisionPlanEditController> = createWeddingDecisionPlanEditController({ scope: { kind: "wedding", key: "coverage-fixture", accountId: "fixture-couple" }, messages: [], getItems: () => [item, decor, ...editor.state().customDecisions.map(weddingCustomDecisionItem)], saveProjection: save });
  return <div class="mx-auto max-w-3xl space-y-8 p-3"><DiaryView saveProjection={save} /><WeddingDateCalendar value={date()} onChange={setDate} /><section aria-label="Existing onboarding"><WeddingSiteIntakeWizard {...intakeProps} /></section><WeddingDecisionPlanControls editor={editor} suggestions={suggestions} items={[item, decor, ...editor.state().customDecisions.map(weddingCustomDecisionItem)]} /><output data-testid="hidden">{JSON.stringify([...notApplicableDecisionIds(editor.state(), [item, decor])])}</output><output data-testid="custom-count">{editor.state().customDecisions.length}</output><pre class="hidden" data-testid="afp">{JSON.stringify(messages())}</pre><pre class="hidden" data-testid="popularity">{JSON.stringify({ fourth: weddingDatePopularity("2027-11-27"), third: weddingDatePopularity("2027-11-20"), leap: weddingDatePopularity("2028-02-29"), fifth: weddingDatePopularity("2027-11-29"), invalid: weddingDatePopularity("2027-02-29") })}</pre></div>;
}
render(() => <Fixture />, document.getElementById("root")!);
