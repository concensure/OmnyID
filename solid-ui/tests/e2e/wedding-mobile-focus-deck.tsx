import { createSignal } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { MobileFocusDeck } from "../../src/components/MobileFocusDeck";
import { MobileFocusHome } from "../../src/components/MobileFocusHome";
import { DecisionCard } from "../../src/components/DecisionCard";
import { WeddingDateEntryControl } from "../../src/components/WeddingDateEntryControl";
import { WeddingMobilePage } from "../../src/components/WeddingMobilePage";
import { decisionCardFromFocusDeckItem } from "../../src/lib/decisionCardState";
import type { FocusDeckItem } from "../../src/lib/mobileFocusHomeState";

const items: FocusDeckItem[] = [{
  id: "transport",
  kind: "decision",
  sourceSurface: "wedding",
  title: "Book limousine or wedding transport and pickup schedule",
  recommendedActionLabel: "The saved evidence identifies ranked by hard constraints first, then fit",
  whyNowLabel: "This planning check is backed by the wedding plan and ready to review.",
  dueAt: "2028-09-18T00:00:00.000Z",
  evidenceLabels: ["Transport budget A$2,000", "Prepared wedding research brief"],
  deferCount: 0,
  returnedFromLater: false,
  external: false,
}, {
  id: "confirm-catering",
  kind: "decision",
  sourceSurface: "wedding",
  title: "Confirm catering",
  recommendedActionLabel: "Review task",
  whyNowLabel: "This can follow the photographer search.",
  dueAt: null,
  evidenceLabels: [],
  deferCount: 0,
  returnedFromLater: false,
  external: false,
}];

function Fixture() {
  const [position, setPosition] = createSignal(0);
  const [notice, setNotice] = createSignal("Ready");
  const dateMode = new URLSearchParams(window.location.search).get("mode") === "date";
  return (
    <div data-general-workspace-shell style={{ "padding-top": "72px", "min-height": "110dvh" }}>
      <WeddingMobilePage title="" activeMenu="home" onSelectMenu={() => undefined}>
        <MobileFocusHome title="" attentionCount={0} immersive>
          {dateMode ? (
            <div class="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 pb-3">
              <section class="min-w-0 max-w-full overflow-hidden rounded-xl border border-pink-200 bg-white p-3 text-pink-950" aria-label="Set your wedding date">
                <p class="text-sm font-semibold">Choose the date here</p>
                <p class="mt-1 text-xs leading-5 text-pink-950/75">This updates the date used by your countdown, supplier timing and RSVP deadlines.</p>
                <div class="mt-3 min-w-0 max-w-full">
                  <WeddingDateEntryControl startOpen hideTrigger compact onSave={() => undefined} />
                </div>
              </section>
            </div>
          ) : (
            <MobileFocusDeck
              items={items}
              position={position()}
              onPositionChange={setPosition}
              onApprove={(item, method) => setNotice(`Opened ${decisionCardFromFocusDeckItem(item).actions[0]?.label} by ${method}`)}
              onDefer={(item, method, deferredUntilAt) => { setNotice(`Deferred ${item.title} by ${method}${deferredUntilAt ? ` until ${deferredUntilAt.slice(0, 10)}` : ""}`); return true; }}
              defaultReminderAt={() => "2028-09-15T00:00:00.000Z"}
              renderCard={(item) => <DecisionCard card={decisionCardFromFocusDeckItem(item)} showActions={false} class="h-full w-full overflow-y-auto" />}
              renderEnd={() => <p>All decisions reviewed</p>}
              label="Decision"
              sequential
              primaryActionLabel={(item) => decisionCardFromFocusDeckItem(item).actions[0]?.label ?? "Open next step"}
            />
          )}
          <p class="sr-only" role="status">{notice()}</p>
        </MobileFocusHome>
      </WeddingMobilePage>
    </div>
  );
}

render(() => <Fixture />, document.getElementById("root")!);
