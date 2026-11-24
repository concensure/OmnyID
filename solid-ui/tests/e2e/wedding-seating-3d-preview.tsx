import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import WeddingSeating3DPreview from "../../src/components/WeddingSeating3DPreview";
import { buildWeddingSeating3DFixture } from "../../src/lib/weddingSeating3DFixtureState";
import { buildWeddingSeating3DProjection } from "../../src/lib/weddingSeating3DProjectionState";

const guestCount = new URLSearchParams(globalThis.location.search).get("guests") === "120" ? 120 : 40;
const fixture = buildWeddingSeating3DFixture(guestCount);
const projection = buildWeddingSeating3DProjection({ ...fixture, fingerprint: `e2e:${guestCount}` });

function Fixture() {
  const [open, setOpen] = createSignal(true);
  return <Show when={open()} fallback={<button type="button" onClick={() => setOpen(true)}>Open preview again</button>}>
    <WeddingSeating3DPreview projection={projection} onBack={() => setOpen(false)} />
  </Show>;
}

render(() => <Fixture />, document.getElementById("root")!);
