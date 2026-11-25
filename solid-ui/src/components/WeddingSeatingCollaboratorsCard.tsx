import { createSignal, For, onMount, Show } from "solid-js";

import {
  inviteWeddingPartner,
  listWeddingPartnerMembers,
  revokeWeddingPartner,
  type WeddingPartnerMember,
  type WeddingPartnerScope,
} from "@/lib/api";

type SeatingRole = "seating_editor" | "seating_viewer";

function roleLabel(role: SeatingRole): string {
  return role === "seating_editor" ? "Seating editor" : "Seating viewer";
}

export function WeddingSeatingCollaboratorsCard(props: { weddingPlanId: string; responseWorkspaceId: string }) {
  const [scope, setScope] = createSignal<WeddingPartnerScope | null>(null);
  const [members, setMembers] = createSignal<WeddingPartnerMember[]>([]);
  const [email, setEmail] = createSignal("");
  const [role, setRole] = createSignal<SeatingRole>("seating_editor");
  const [busy, setBusy] = createSignal(false);
  const [notice, setNotice] = createSignal<string | null>(null);

  async function refresh(): Promise<void> {
    try {
      const result = await listWeddingPartnerMembers(props.weddingPlanId, props.responseWorkspaceId);
      setScope(result.scope);
      setMembers(result.members.filter((member) => member.role === "seating_editor" || member.role === "seating_viewer"));
    } catch {
      // Membership controls are intentionally absent for collaborators who cannot manage them.
    }
  }

  onMount(() => void refresh());

  async function invite(): Promise<void> {
    const address = email().trim();
    if (!address.includes("@")) {
      setNotice("Enter the collaborator's email address.");
      return;
    }
    setBusy(true);
    try {
      const result = await inviteWeddingPartner({
        weddingPlanId: props.weddingPlanId,
        responseWorkspaceId: props.responseWorkspaceId,
        email: address,
        role: role(),
      });
      setEmail("");
      setNotice(result.delivered
        ? `${roleLabel(role())} invitation sent. It expires ${new Date(result.expires_at).toLocaleString()}.`
        : `Email delivery needs retry. Copy this private link: ${result.invite_url}`);
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The seating invitation could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(member: WeddingPartnerMember): Promise<void> {
    setBusy(true);
    try {
      await revokeWeddingPartner(props.weddingPlanId, props.responseWorkspaceId, member.user_id);
      setNotice(`${member.display_name}'s seating access was revoked.`);
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The seating access could not be revoked.");
    } finally {
      setBusy(false);
    }
  }

  return <Show when={scope()?.role === "owner"}>
    <section class="mt-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-3" aria-labelledby="seating-collaborators-title">
      <h3 id="seating-collaborators-title" class="text-sm font-semibold text-violet-950">Seating-only collaborators</h3>
      <p class="mt-1 text-xs leading-5 text-violet-950/75">Editors can change this seating projection. Viewers can only inspect it. Neither role can open the guest list, budget, vendor work, files or the rest of the account.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
        <label class="text-xs font-semibold text-violet-950">Email<input type="email" autocomplete="email" value={email()} onInput={(event) => setEmail(event.currentTarget.value)} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3" /></label>
        <label class="text-xs font-semibold text-violet-950">Access<select value={role()} onChange={(event) => setRole(event.currentTarget.value as SeatingRole)} class="mt-1 min-h-10 w-full rounded-lg border border-violet-200 bg-white px-3"><option value="seating_editor">Can edit seating</option><option value="seating_viewer">View only</option></select></label>
        <button type="button" disabled={busy()} onClick={() => void invite()} class="min-h-10 rounded-lg bg-violet-900 px-4 text-xs font-semibold text-white disabled:opacity-50">Send invite</button>
      </div>
      <Show when={members().length > 0}><ul class="mt-3 space-y-2"><For each={members()}>{(member) => <li class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-100 bg-white p-2 text-xs"><span><strong>{member.display_name}</strong> · {member.role === "seating_editor" ? "Can edit seating" : "View only"}</span><button type="button" disabled={busy()} onClick={() => void revoke(member)} class="font-semibold text-rose-800 underline disabled:opacity-50">Revoke</button></li>}</For></ul></Show>
      <Show when={notice()}><p class="mt-2 break-words text-xs font-semibold text-violet-950" role="status">{notice()}</p></Show>
    </section>
  </Show>;
}
