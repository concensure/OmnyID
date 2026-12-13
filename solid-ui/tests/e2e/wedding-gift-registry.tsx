import { render } from "solid-js/web";
import { createSignal, Show } from "solid-js";
import "../../src/index.css";
import { WeddingGiftRegistryView } from "../../src/components/WeddingGiftRegistryView";
import { WeddingWorkspaceMoreMenu } from "../../src/components/WeddingWorkspaceMoreMenu";
import { weddingWorkspaceMoreItemsForEmail } from "../../src/lib/weddingWorkspaceDesktopMenuState";
function Fixture() {
  const [menu, setMenu] = createSignal("home");
  return <div class="p-3"><WeddingWorkspaceMoreMenu items={weddingWorkspaceMoreItemsForEmail("couple@example.test")} onSelect={item => setMenu(item.id)} /><Show when={menu() === "registry"}><WeddingGiftRegistryView weddingPlanId="test-plan" responseWorkspaceId="test-workspace" onOpenRsvp={() => setMenu("rsvp")} /></Show><Show when={menu() === "rsvp"}><h2>RSVP editor destination</h2></Show></div>;
}
render(() => <Fixture />, document.getElementById("root")!);
