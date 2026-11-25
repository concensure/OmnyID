import { createSignal } from "solid-js";
import { render } from "solid-js/web";

import "../../src/index.css";
import { WeddingSeatingConstraintEditor } from "../../src/components/WeddingSeatingConstraintEditor";
import type { WeddingSeatingConstraintAction } from "../../src/lib/weddingSeatingConstraintActionState";

const people = [{ id: "alex", label: "Alex" }, { id: "billie", label: "Billie" }];

function Fixture() {
  const [constraints, setConstraints] = createSignal<WeddingSeatingConstraintAction[]>([]);
  const [notice, setNotice] = createSignal<string | null>(null);
  return <WeddingSeatingConstraintEditor
    people={people}
    constraints={constraints()}
    saving={false}
    notice={notice()}
    onPreview={(action) => setNotice(`Preview: ${action.instruction}`)}
    onSave={(action) => {
      setConstraints([action]);
      setNotice("Private rule saved without moving a guest.");
    }}
    onStatus={(action, status) => setConstraints([{ ...action, status }])}
    onDescribePreview={() => setNotice("Described preference previewed.")}
    onDescribeSave={() => setNotice("Described preference saved.")}
  />;
}

render(() => <Fixture />, document.getElementById("root")!);
