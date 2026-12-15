import { renderInvitation } from "./invitation-render-core.js?v=wed471-private";
(() => {
  "use strict";
  const root = document.getElementById("invitation");
  const publicId = location.pathname.split("/").filter(Boolean).at(-1) || "";
  const token = location.hash.slice(1).trim();
  const apiOrigin = /^(www\.)?omnyid\.com$/.test(location.hostname) ? "https://api.omnyid.com" : location.origin;
  let dispose = () => {};
  const element = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  const paragraph = text => text ? element("p", "", text) : null;
  const append = (parent, ...children) => children.filter(Boolean).forEach(child => parent.append(child));
  const section = className => element("section", `invite-block ${className}`);
  function unavailable(message) {
    root.replaceChildren();
    const card = section("state-card"); append(card, element("p", "eyebrow", "OmnyID Wedding"), element("h1", "", "Invitation unavailable"), paragraph(message), element("button", "button retry", "Try again"));
    card.querySelector("button").addEventListener("click", load); root.append(card);
  }
  async function load() {
    if (!/^[a-z0-9_-]{24,128}$/i.test(publicId)) { unavailable("Check the link or ask the couple for a fresh invitation."); return; }
    try {
      const response = await fetch(`${apiOrigin}/wedding/rsvp/sites/public/${encodeURIComponent(publicId)}`, { credentials: "include", headers: { Accept: "application/json" } });
      if (response.status === 403) {
        unavailable("This invitation is private. Sign in with the verified email address invited by the couple, then reopen the original invitation link.");
        const signIn = element("a", "button", "Sign in to your invited account");
        signIn.href = "/workspace/?auth=signin&source=wedding";
        signIn.target = "_blank"; signIn.rel = "noopener noreferrer";
        root.querySelector("section").append(signIn); return;
      }
      if (!response.ok) throw new Error("not available");
      const site = await response.json();
      dispose();
      const assetUrls = {};
      if (site.accessMode === "recipient_only") {
        const refs = [...new Set(JSON.stringify(site.blocks).match(/public_wedding_asset:[0-9A-HJKMNP-TV-Z]{26}/gi) || [])];
        await Promise.all(refs.map(async ref => {
          const image = await fetch(`${apiOrigin}/wedding/rsvp/sites/assets/public/${ref.split(":")[1]}`, { credentials: "include" });
          if (image.ok) assetUrls[ref] = URL.createObjectURL(await image.blob());
        }));
      }
      const stop = renderInvitation(root, site, { token, publicId, assetUrls: site.accessMode === "recipient_only" ? assetUrls : undefined });
      dispose = () => { stop(); Object.values(assetUrls).forEach(url => URL.revokeObjectURL(url)); };
      document.title = `${root.querySelector("h1")?.textContent || "Wedding invitation"} — OmnyID Wedding`;
    } catch { unavailable(navigator.onLine ? "This website may have been unpublished or replaced. Ask the couple for the latest link." : "You appear to be offline. Reconnect and try again."); }
  }
  window.addEventListener("offline", () => unavailable("You appear to be offline. Reconnect and try again."));
  load();
})();
