import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { WeddingSeatingCanvas } from "../../src/components/WeddingSeatingCanvas";

const people = [
  { id: "alex", label: "Alex", householdId: "household-one" },
  { id: "billie", label: "Billie", householdId: "household-one" },
];
function Fixture() {
  const [saved, setSaved] = createSignal(false);
  return <>
    <WeddingSeatingCanvas workspaceId="fixture-workspace" people={people} tables={[]} result={null} onApply={() => setSaved(true)} />
    <Show when={saved()}><p role="status">Fixture save prepared.</p></Show>
  </>;
}

render(() => <Fixture />, document.getElementById("root")!);
