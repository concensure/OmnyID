(() => {
  "use strict";
  const root = document.getElementById("invitation");
  const publicId = location.pathname.split("/").filter(Boolean).at(-1) || "";
  const token = location.hash.slice(1).trim();
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const paragraph = (text, className) => text ? element("p", className || "", String(text)) : null;
  const append = (parent, ...children) => children.filter(Boolean).forEach((child) => parent.append(child));
  const safeHref = (value) => {
    try { const url = new URL(String(value), location.origin); return url.protocol === "https:" || url.origin === location.origin ? url.href : ""; }
    catch { return ""; }
  };
  const assetHref = (content) => {
    if (typeof content.assetRef !== "string") return "";
    const match = content.assetRef.match(/^public_wedding_asset:([0-9A-HJKMNP-TV-Z]{26})$/i);
    return match ? `/wedding/rsvp/sites/assets/public/${match[1]}` : "";
  };
  const section = (className = "") => element("section", `invite-block ${className}`);
  function button(label, href, secondary = false) {
    const link = element("a", `button${secondary ? " secondary" : ""}`, label);
    link.href = href; return link;
  }
  function calendarLink(details) {
    const date = String(details?.dateText || "").match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
    if (!date) return null;
    const stamp = date.replaceAll("-", "");
    const title = root.querySelector("h1")?.textContent?.trim() || "Wedding";
    const venue = [details.venueName, details.address].filter(Boolean).join(", ");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", `DTSTART;VALUE=DATE:${stamp}`, `SUMMARY:${title.replace(/[\\,;]/g, "\\$&")}`, venue ? `LOCATION:${venue.replace(/[\\,;]/g, "\\$&")}` : "", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const link = button("Add to calendar", url, true); link.download = "wedding.ics"; return link;
  }
  function renderBlock(block) {
    const content = block.content || {};
    const node = section(block.type === "hero" ? "hero" : "");
    if (block.type === "hero") {
      append(node, element("p", "eyebrow", "You’re invited"), element("h1", "", content.heading), paragraph(content.introduction, "muted"));
      const asset = assetHref(content);
      if (asset) { const image = element("img", "photo"); image.src = asset; image.alt = content.decorative ? "" : String(content.altText || ""); append(node, image); }
      append(node, button(content.rsvpJumpLabel || "RSVP", "#rsvp"));
    } else if (block.type === "details") {
      append(node, element("h2", "", "Wedding details"));
      const list = element("div", "facts");
      [["Date", content.dateText], ["Time", content.timeText], ["Venue", content.venueName], ["Address", content.address], ["Dress", content.dressGuidance], ["Transport and parking", content.transportAndParking]].forEach(([label, value]) => {
        if (!value) return; const fact = element("div", "fact"); append(fact, element("strong", "", label), paragraph(value)); list.append(fact);
      });
      node.append(list); const calendar = calendarLink(content); if (calendar) node.append(calendar);
    } else if (block.type === "schedule") {
      append(node, element("h2", "", content.heading || "The day"));
      const list = element("ul", "schedule");
      (Array.isArray(content.events) ? content.events : []).forEach((event) => { const item = element("li"); append(item, element("strong", "", event.label), paragraph(event.timeText, "muted"), paragraph(event.detail)); list.append(item); });
      node.append(list);
    } else if (block.type === "map") {
      append(node, element("h2", "", content.heading || "Getting there"), paragraph(content.venueName), paragraph(content.address, "muted"));
      const href = safeHref(content.directionsUrl); if (href) append(node, button("Open directions", href, true));
    } else if (block.type === "rsvp") {
      node.id = "rsvp"; append(node, element("h2", "", content.heading || "Can you join us?"), paragraph(content.deadlineText, "muted"));
      if (token) append(node, paragraph("Your protected link is ready. OmnyID will open only the people named on your invitation."), button("Reply to this invitation", `/workspace/rsvp.html?site=${encodeURIComponent(publicId)}#${token}`));
      else append(node, paragraph("Ask the couple for your protected invitation link. This public website does not reveal guest names or allow a response by itself."), paragraph(content.helpText, "muted"));
    } else if (block.type === "photo") {
      const asset = assetHref(content);
      if (asset) { const image = element("img", "photo"); image.src = asset; image.alt = content.decorative ? "" : String(content.altText || ""); append(node, image, paragraph(content.caption, "muted")); }
    } else if (block.type === "gallery") {
      append(node, content.heading ? element("h2", "", content.heading) : null);
      const gallery = element("div", "gallery");
      (Array.isArray(content.images) ? content.images.slice(0, 8) : []).forEach((item) => { const asset = assetHref(item); if (!asset) return; const figure = element("figure"); const image = element("img", "photo"); image.src = asset; image.alt = item.decorative ? "" : String(item.altText || ""); append(figure, image, paragraph(item.caption, "muted")); gallery.append(figure); });
      node.append(gallery);
    } else if (block.type === "text") {
      append(node, content.heading ? element("h2", "", content.heading) : null);
      (Array.isArray(content.paragraphs) ? content.paragraphs : []).forEach((text) => append(node, paragraph(text)));
      (Array.isArray(content.links) ? content.links : []).forEach((link) => { const href = safeHref(link.url); if (href) append(node, button(link.label || "Open link", href, true)); });
    }
    return node;
  }
  function unavailable(message) {
    root.replaceChildren();
    const card = section("state-card"); append(card, element("p", "eyebrow", "OmnyID Wedding"), element("h1", "", "Invitation unavailable"), paragraph(message), element("button", "button retry", "Try again"));
    card.querySelector("button").addEventListener("click", load); root.append(card);
  }
  async function load() {
    if (!/^[a-z0-9_-]{24,128}$/i.test(publicId)) { unavailable("Check the link or ask the couple for a fresh invitation."); return; }
    try {
      const response = await fetch(`/wedding/rsvp/sites/public/${encodeURIComponent(publicId)}`, { credentials: "omit", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("not available");
      const site = await response.json();
      const theme = site.theme || {};
      [["--bg", theme.background], ["--surface", theme.surface], ["--text", theme.text], ["--muted", theme.mutedText], ["--accent", theme.accent], ["--accentText", theme.accentText], ["--display", theme.displayFont], ["--body", theme.bodyFont]].forEach(([key, value]) => { if (typeof value === "string" && value.length < 120) document.documentElement.style.setProperty(key, value); });
      document.documentElement.dataset.invitationTemplate = ["eucalyptus", "editorial", "intimate"].includes(site.templateId) ? site.templateId : "eucalyptus";
      document.documentElement.dataset.invitationMotion = site.motion === "lively" ? "lively" : "calm";
      root.replaceChildren(...(Array.isArray(site.blocks) ? site.blocks : []).map(renderBlock));
      document.title = `${root.querySelector("h1")?.textContent || "Wedding invitation"} — OmnyID Wedding`;
    } catch { unavailable(navigator.onLine ? "This website may have been unpublished or replaced. Ask the couple for the latest link." : "You appear to be offline. Reconnect and try again."); }
  }
  window.addEventListener("offline", () => unavailable("You appear to be offline. Reconnect and try again."));
  load();
})();
