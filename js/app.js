/* Vibeo Live — Minimal Chamet-inspired app controller */
(function () {
  "use strict";

  const DATA = window.VIBEO_DATA;
  const Store = window.VibeoState;

  const ui = {
    view: "discover",
    discoverTab: "Popular",
    region: "All",
    search: "",
    partyTag: "All",
    msgTab: "chats",
    activeThreadId: "ananya",
    matchGender: "all",
    matchRegion: "All",
    isMatching: false,
    matchTimer: null,
    activeOverlay: null,
    overlayIntervals: [],
    localStream: null,
    wheelAngle: 0,
    wheelSpinning: false,
    currency: "INR",
    selectedPackId: null,
    selectedPayMethod: "upi"
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function fmtPrice(pack) {
    return ui.currency === "INR" ? `₹${pack.priceInr}` : `$${pack.priceUsd.toFixed(2)}`;
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function nowShort() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function resetCountdownText() {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const diff = Math.max(0, Math.floor((midnight - now) / 1000));
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    return `${h}h ${m}m`;
  }

  function flagBadge(host) {
    return `<span class="flag-pill">${esc(host.flag)}</span>`;
  }

  function toast(msg) {
    const root = $("#toastRoot");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 2700);
  }

  function clearOverlayTimers() {
    ui.overlayIntervals.forEach((id) => {
      clearInterval(id);
      clearTimeout(id);
    });
    ui.overlayIntervals = [];
    if (ui.localStream) {
      ui.localStream.getTracks().forEach((t) => t.stop());
      ui.localStream = null;
    }
  }

  /* ---------- Gift FX ---------- */
  function renderGiftTrayButtons(hostId, ctx) {
    return DATA.GIFTS.map((g) => {
      const freeCount = Store.data.giftInventory[g.id] || 0;
      const costLabel = freeCount > 0 ? `Free ×${freeCount}` : `💎 ${fmtNum(g.cost)}`;
      return `<button class="gift-item" data-send-gift="${g.id}" data-gift-host="${hostId}" data-gift-ctx="${ctx}" type="button">
        <span class="emoji">${g.emoji}</span>
        <span class="gname">${esc(g.name)}</span>
        <span class="gcost" style="${freeCount > 0 ? "color:#7effc6" : ""}">${costLabel}</span>
      </button>`;
    }).join("");
  }

  function triggerGiftFX(gift, senderLabel, targetLabel) {
    const layer = $("#fxLayer");
    if (!layer) return;

    const count = gift.effect === "mega" ? 18 : gift.effect === "banner" ? 12 : 7;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "fx-particle";
      p.textContent = gift.emoji;
      p.style.left = `${10 + Math.random() * 80}%`;
      p.style.animationDelay = `${Math.random() * 0.45}s`;
      p.style.fontSize = `${24 + Math.random() * 20}px`;
      layer.appendChild(p);
      setTimeout(() => p.remove(), 2800);
    }

    if (gift.effect === "banner" || gift.effect === "mega") {
      const b = document.createElement("div");
      b.className = "fx-banner";
      b.innerHTML = `<span>${gift.emoji}</span><span>${esc(senderLabel)} sent ${esc(gift.name)} to ${esc(targetLabel)}</span>`;
      layer.appendChild(b);
      setTimeout(() => b.remove(), 2500);
    }
  }

  function triggerHeartFX() {
    const layer = $("#fxLayer");
    if (!layer) return;
    const hearts = ["❤️", "💖", "💜", "✨"];
    for (let i = 0; i < 4; i++) {
      const p = document.createElement("span");
      p.className = "fx-particle";
      p.textContent = hearts[Math.floor(Math.random() * hearts.length)];
      p.style.left = `${62 + Math.random() * 28}%`;
      p.style.fontSize = `${20 + Math.random() * 14}px`;
      p.style.animationDelay = `${i * 0.08}s`;
      layer.appendChild(p);
      setTimeout(() => p.remove(), 2400);
    }
  }

  function sendGiftToHost(hostId, giftId, context) {
    const host = Store.getHost(hostId);
    const gift = DATA.GIFTS.find((g) => g.id === giftId);
    if (!host || !gift) return false;

    let usedFree = false;
    if (Store.data.giftInventory[gift.id] > 0) {
      usedFree = true;
      Store.data.giftInventory[gift.id] -= 1;
      Store.addTransaction("topup", `Used free ${gift.name} for ${host.name}`, 0, gift.emoji);
      Store.emit();
    } else if (!Store.spendDiamonds(gift.cost, `Sent ${gift.name} to ${host.name}`)) {
      toast(`Need ${fmtNum(gift.cost)} Diamonds — choose a recharge pack.`);
      openRechargeModal();
      return false;
    }

    triggerGiftFX(gift, Store.data.user.name, host.name);
    toast(
      usedFree
        ? `Sent free ${gift.emoji} ${gift.name} to ${host.name}!`
        : `Sent ${gift.emoji} ${gift.name} to ${host.name} (${fmtNum(gift.cost)} 💎)`
    );

    if (context === "call" || context === "live" || context === "pk" || context === "party") {
      $$(".gift-tray").forEach((tray) => {
        tray.innerHTML = renderGiftTrayButtons(hostId, context);
      });
    }

    if (context === "pk" && ui.activeOverlay?.type === "pk") {
      if (hostId === ui.activeOverlay.leftId) ui.activeOverlay.leftScore += gift.cost * 2;
      else ui.activeOverlay.rightScore += gift.cost * 2;
      updatePkBar();
      appendOverlayChat(Store.data.user.name, `sent ${gift.emoji} ${gift.name} for ${host.name}!`);
    } else if (context === "live" && ui.activeOverlay?.type === "live") {
      appendOverlayChat(Store.data.user.name, `sent ${gift.emoji} ${gift.name}!`);
    } else if (context === "party" && ui.activeOverlay?.type === "party") {
      appendOverlayChat(Store.data.user.name, `gifted ${gift.emoji} ${gift.name} to ${host.name}!`);
    } else if (context === "chat") {
      Store.addMessage(host.id, {
        from: "me",
        text: `Sent a gift: ${gift.emoji} ${gift.name}`,
        time: nowShort()
      });
      renderMessages();
      scheduleHostReply(host.id, `Thank you so much for the ${gift.name} ${gift.emoji}!`);
    } else if (context === "call" && ui.activeOverlay?.type === "call") {
      updateCaption(`OMG thank you for the ${gift.name} ${gift.emoji}!`, `Gift reaction (${host.language})`);
    }
    return true;
  }

  /* ---------- Chrome Sync ---------- */
  function syncChrome() {
    document.documentElement.setAttribute("data-theme", Store.data.theme);
    const fmtD = fmtNum(Store.data.diamonds);
    if ($("#railDiamonds")) $("#railDiamonds").textContent = fmtD;
    if ($("#topDiamonds")) $("#topDiamonds").textContent = fmtD;

    const cards = Store.data.callCards;
    if ($("#railCards")) $("#railCards").textContent = String(cards);
    if ($("#railCardsLabel")) $("#railCardsLabel").textContent = cards === 1 ? "Free Card" : "Free Cards";
    if ($("#topCards")) $("#topCards").textContent = String(cards);

    const claimable = Store.claimableTasksCount();
    ["#railTaskDot", "#topTaskDot"].forEach((sel) => {
      const el = $(sel);
      if (el) el.hidden = claimable === 0;
    });

    const unread = Store.totalUnread();
    ["#railUnreadBadge", "#bottomUnreadBadge"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.textContent = unread > 99 ? "99+" : String(unread);
      el.hidden = unread === 0;
    });

    const titles = {
      discover: "Discover",
      party: "Party",
      match: "Match",
      messages: "Messages",
      profile: "Profile"
    };
    if ($("#topbarTitle")) $("#topbarTitle").textContent = titles[ui.view] || "Vibeo";
  }

  function navigate(viewName) {
    if (ui.view === "match" && viewName !== "match") stopMatching();
    ui.view = viewName;
    $$(".app-view").forEach((s) => s.classList.toggle("active", s.id === `view-${viewName}`));
    $$(".nav-btn, .bnav-btn").forEach((b) => b.classList.toggle("active", b.dataset.nav === viewName));
    syncChrome();
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderCurrentView() {
    if (ui.view === "discover") renderDiscover();
    else if (ui.view === "party") renderParty();
    else if (ui.view === "match") renderMatch();
    else if (ui.view === "messages") renderMessages();
    else if (ui.view === "profile") renderProfile();
  }

  /* ---------- Minimal DISCOVER VIEW ---------- */
  function getFilteredHosts() {
    const q = ui.search.trim().toLowerCase();
    return Store.getVisibleHosts().filter((h) => {
      if (ui.discoverTab === "Follow" && !Store.isFollowing(h.id)) return false;
      if (ui.discoverTab === "Nearby" && h.distanceKm > 500) return false;
      if (ui.discoverTab === "New" && !h.category.includes("New")) return false;
      if (ui.region !== "All" && h.country !== ui.region) return false;
      if (q) {
        const hay = `${h.name} ${h.country} ${h.city} ${h.language} ${h.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDiscover() {
    const root = $("#view-discover");
    if (!root) return;
    const claimable = Store.claimableTasksCount();
    const dt = Store.ensureTodayTasks();
    const tabs = ["Popular", "Nearby", "New", "Follow", "Moments"];

    const stripHtml = `
      <div class="minimal-strip">
        <div class="minimal-strip-left">
          <span class="strip-icon">🎫</span>
          <div>
            <div class="minimal-strip-title">
              ${Store.data.callCards} Free Call Card${Store.data.callCards === 1 ? "" : "s"} (60s each)
            </div>
            <div class="minimal-strip-sub">
              Daily tasks: ${dt.claimedCount}/${Store.DAILY_CARD_CAP} claimed · resets in ${resetCountdownText()}${claimable ? ` · ${claimable} ready` : ""}
            </div>
          </div>
        </div>
        <div class="minimal-strip-actions">
          <button class="secondary-btn" data-live-host="camila" type="button">⚔️ PK Live</button>
          <button class="primary-btn" data-action="open-tasks" type="button">${claimable ? `Claim (${claimable})` : "Daily Tasks"}</button>
        </div>
      </div>`;

    const tabsHtml = tabs
      .map((t) => `<button class="tab-pill ${ui.discoverTab === t ? "active" : ""}" data-dtab="${t}" type="button">${t}</button>`)
      .join("");

    const regionsHtml =
      ui.discoverTab === "Moments"
        ? ""
        : `<div class="region-chips" role="tablist" aria-label="Filter by region">
            ${DATA.REGIONS.map(
              (r) => `<button class="chip ${ui.region === r ? "active" : ""}" data-region="${r}" type="button">${r === "All" ? "All Regions" : esc(r)}</button>`
            ).join("")}
          </div>`;

    let bodyHtml = "";
    if (ui.discoverTab === "Moments") {
      bodyHtml = renderMomentsHtml();
    } else {
      const hosts = getFilteredHosts();
      bodyHtml = hosts.length
        ? `<div class="hosts-grid">${hosts.map(hostCardHtml).join("")}</div>`
        : `<div class="empty-state">
            <h3>No hosts match</h3>
            <p>Clear filters to see everyone online.</p>
            <button class="primary-btn" style="margin-top:10px" data-action="reset-discover" type="button">Show All</button>
          </div>`;
    }

    root.innerHTML = `
      ${stripHtml}
      <div class="filter-row">
        <div class="tab-strip">${tabsHtml}</div>
      </div>
      ${regionsHtml}
      ${bodyHtml}
    `;
  }

  function hostCardHtml(h) {
    const statusCls = h.status.toLowerCase();
    const statusText = h.status === "PK" ? "PK" : h.status;
    return `
      <article class="host-card" data-open-host="${h.id}">
        <img src="${esc(h.avatar)}" alt="${esc(h.name)}, live host from ${esc(h.country)}" />
        <div class="host-card-shade"></div>
        <div class="host-card-top">
          <span class="status-badge ${statusCls}"><span class="dot"></span>${esc(statusText)}</span>
          <span class="viewer-pill">${fmtNum(h.viewers)}</span>
        </div>
        <div class="host-card-bottom">
          <div class="host-bottom-row">
            <div style="min-width:0">
              <div class="host-name-row">
                <span class="host-name">${esc(h.name)}, ${h.age}</span>
                ${h.verified ? '<span class="verified-badge" title="Verified">✓</span>' : ""}
              </div>
              <div class="host-meta">${flagBadge(h)} ${esc(h.city)} · 💎 ${h.ratePerMin}/m</div>
            </div>
            <button class="call-fab" data-call-host="${h.id}" title="Call ${esc(h.name)}" aria-label="Video call ${esc(h.name)}" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="3"/></svg>
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderMomentsHtml() {
    const visible = DATA.MOMENTS.filter((m) => !Store.data.blockedHostIds.includes(m.hostId));
    return `<div class="moments-feed">${visible
      .map((m) => {
        const host = Store.getHost(m.hostId);
        if (!host) return "";
        const liked = Store.data.likedMomentIds.includes(m.id);
        const following = Store.isFollowing(host.id);
        return `
        <article class="moment-card">
          <div class="moment-head">
            <div class="moment-author" data-open-host="${host.id}">
              <img class="avatar-sm" src="${esc(host.avatar)}" alt="${esc(host.name)}" />
              <div>
                <div class="moment-author-name">${esc(host.name)} ${host.verified ? '<span class="verified-badge">✓</span>' : ""}</div>
                <div class="moment-author-sub">${flagBadge(host)} ${esc(m.location)} · ${esc(m.time)}</div>
              </div>
            </div>
            <button class="ghost-btn ${following ? "" : "primary"}" data-follow-host="${host.id}" type="button">${following ? "Following" : "Follow"}</button>
          </div>
          <img class="moment-media" src="${esc(m.image)}" alt="Moment by ${esc(host.name)}" loading="lazy" />
          <div class="moment-body">
            <p class="moment-caption">${esc(m.caption)}</p>
            <div class="moment-actions">
              <button class="ghost-btn ${liked ? "liked" : ""}" data-like-moment="${m.id}" type="button">${liked ? "❤️" : "🤍"} ${m.likes + (liked ? 1 : 0)}</button>
              <button class="ghost-btn" data-open-chat="${host.id}" type="button">Chat</button>
              <button class="ghost-btn primary" data-call-host="${host.id}" type="button" style="margin-left:auto">Call</button>
            </div>
            <div class="moment-comments">
              ${m.comments.map((c) => `<div><strong>${esc(c.author)}:</strong> ${esc(c.text)}</div>`).join("")}
            </div>
          </div>
        </article>`;
      })
      .join("")}</div>`;
  }

  /* ---------- PARTY VIEW ---------- */
  function renderParty() {
    const root = $("#view-party");
    if (!root) return;
    const tags = ["All", "Dating", "Chill", "Music", "Games"];
    const rooms = Store.getAllRooms().filter((r) => ui.partyTag === "All" || r.tag === ui.partyTag);

    root.innerHTML = `
      <div class="section-head">
        <div>
          <h2>Party Rooms</h2>
          <p>5-seat video and voice rooms with Lucky Wheel.</p>
        </div>
        <button class="primary-btn" data-action="create-room" type="button">+ New Room</button>
      </div>
      <div class="region-chips" style="margin-bottom:16px">
        ${tags.map((t) => `<button class="chip ${ui.partyTag === t ? "active" : ""}" data-ptag="${t}" type="button">${esc(t)}</button>`).join("")}
      </div>
      <div class="party-grid">
        ${rooms
          .map((room) => {
            const seatsHtml = room.seats
              .map((sid) => {
                if (sid === "me") return `<div class="seat-mini" title="You">😎</div>`;
                const h = sid ? Store.getHost(sid) : null;
                return h
                  ? `<div class="seat-mini"><img src="${esc(h.avatar)}" alt="${esc(h.name)}" /></div>`
                  : `<div class="seat-mini empty">+</div>`;
              })
              .join("");
            const openCount = room.seats.filter((s) => !s).length;
            return `
            <article class="party-card" style="background:${room.bg}" data-join-party="${room.id}">
              <div class="party-card-top">
                <span class="party-tag">${room.mode === "voice" ? "VOICE" : "VIDEO"} · ${esc(room.tag)}</span>
                <span class="viewer-pill">${fmtNum(room.members)}</span>
              </div>
              <div>
                <h3>${esc(room.title)}</h3>
                <p>${esc(room.intro)}</p>
              </div>
              <div class="seat-preview-row">
                ${seatsHtml}
                <span style="margin-left:auto;font-size:12px;font-weight:700">${openCount} open</span>
              </div>
            </article>`;
          })
          .join("")}
      </div>`;
  }

  /* ---------- MATCH RADAR VIEW ---------- */
  function renderMatch() {
    const root = $("#view-match");
    if (!root) return;
    const hosts = Store.getVisibleHosts().slice(0, 6);
    const orbitPositions = [
      "top: 8px; left: 50%; transform: translateX(-50%);",
      "top: 56px; right: 12px;",
      "bottom: 56px; right: 12px;",
      "bottom: 8px; left: 50%; transform: translateX(-50%);",
      "bottom: 56px; left: 12px;",
      "top: 56px; left: 12px;"
    ];

    root.innerHTML = `
      <div class="match-stage">
        <div class="match-top-pills">
          <span class="match-info-pill">Verified Hosts</span>
          <span class="match-info-pill">🎫 ${Store.data.callCards} Free Card${Store.data.callCards === 1 ? "" : "s"} (60s)</span>
          <span class="match-info-pill">Auto-Translate: ${esc(Store.data.translateLang.toUpperCase())}</span>
        </div>

        <div class="radar-wrap ${ui.isMatching ? "scanning" : ""}">
          <div class="radar-ring"></div>
          <div class="radar-ring"></div>
          <div class="radar-ring"></div>
          ${hosts
            .map((h, idx) => `<img class="radar-orbit-avatar" src="${esc(h.avatar)}" alt="${esc(h.name)}" style="${orbitPositions[idx]}" />`)
            .join("")}
          <button class="radar-core" id="matchCoreBtn" type="button">
            <span style="font-size:24px;margin-bottom:2px">${ui.isMatching ? "⏳" : "📹"}</span>
            <span>${ui.isMatching ? "Matching…" : "MATCH"}</span>
          </button>
        </div>

        <div class="match-controls">
          <div class="pref-group">
            ${[
              ["all", "Everyone"],
              ["female", "Women"],
              ["male", "Men"]
            ]
              .map(([val, lbl]) => `<button class="pref-btn ${ui.matchGender === val ? "active" : ""}" data-mgender="${val}" type="button">${lbl}</button>`)
              .join("")}
          </div>
          <div class="pref-group">
            ${["All", "India", "Brazil", "Korea", "Turkey", "Spain"]
              .map((r) => `<button class="pref-btn ${ui.matchRegion === r ? "active" : ""}" data-mregion="${r}" type="button">${r === "All" ? "Global" : r}</button>`)
              .join("")}
          </div>
          <button class="match-start-btn" id="matchStartBtn" type="button">
            ${ui.isMatching ? "Cancel" : "Start Video Match"}
          </button>
          <p style="margin:0;font-size:12px;opacity:.76;text-align:center">
            ${
              Store.data.callCards > 0
                ? "1 Free Call Card (60s) will apply automatically, then host's Diamond rate."
                : "No free cards left — complete Daily Tasks or recharge Diamonds."
            }
          </p>
        </div>
      </div>`;
  }

  function startMatching() {
    if (ui.isMatching) {
      stopMatching();
      renderMatch();
      return;
    }
    ui.isMatching = true;
    renderMatch();
    ui.matchTimer = setTimeout(() => {
      const pool = Store.getVisibleHosts().filter((h) => {
        if (ui.matchGender !== "all" && h.gender !== ui.matchGender) return false;
        if (ui.matchRegion !== "All" && h.country !== ui.matchRegion) return false;
        return true;
      });
      const list = pool.length ? pool : Store.getVisibleHosts();
      const picked = list[Math.floor(Math.random() * list.length)];
      ui.isMatching = false;
      renderMatch();
      if (picked) {
        toast(`Matched with ${picked.name} (${picked.flag} · ${picked.city})`);
        openVideoCall(picked.id, { fromMatch: true });
      }
    }, 1500);
  }

  function stopMatching() {
    if (ui.matchTimer) {
      clearTimeout(ui.matchTimer);
      ui.matchTimer = null;
    }
    ui.isMatching = false;
  }

  /* ---------- MESSAGES VIEW ---------- */
  function renderMessages() {
    const root = $("#view-messages");
    if (!root) return;
    const hosts = Store.getVisibleHosts();
    const activeHost = Store.getHost(ui.activeThreadId) || hosts[0];
    if (activeHost) ui.activeThreadId = activeHost.id;

    let leftBody = "";
    if (ui.msgTab === "calls") {
      leftBody = Store.data.callLogs.length
        ? Store.data.callLogs
            .map((c) => {
              const h = Store.getHost(c.hostId);
              if (!h) return "";
              return `<button class="thread-item" data-call-host="${h.id}" type="button">
                <img class="avatar-sm" src="${esc(h.avatar)}" alt="${esc(h.name)}" />
                <div class="thread-info">
                  <div class="thread-name-row">
                    <span class="thread-name">${esc(h.name)}</span>
                    <span class="thread-time">${esc(c.when)}</span>
                  </div>
                  <div class="thread-preview">${fmtTime(c.durationSec)} · ${c.usedCard ? "🎫 Free Card" : c.cost ? `-${fmtNum(c.cost)} 💎` : "Free"}</div>
                </div>
              </button>`;
            })
            .join("")
        : `<div style="padding:28px;text-align:center;color:var(--text-muted)">No call logs yet.</div>`;
    } else {
      leftBody = hosts
        .map((h) => {
          const list = Store.data.messages[h.id] || [];
          const last = list[list.length - 1];
          const unread = Store.data.unreadByHost[h.id] || 0;
          return `
          <button class="thread-item ${h.id === activeHost?.id ? "active" : ""}" data-select-thread="${h.id}" type="button">
            <div class="avatar-wrap">
              <img class="avatar-sm" src="${esc(h.avatar)}" alt="${esc(h.name)}" />
              <span class="online-dot"></span>
            </div>
            <div class="thread-info">
              <div class="thread-name-row">
                <span class="thread-name">${esc(h.name)} ${flagBadge(h)}</span>
                <span class="thread-time">${esc(last?.time || "Online")}</span>
              </div>
              <div class="thread-preview">${esc(last?.text || h.greeting)}</div>
            </div>
            ${unread ? `<span class="unread-badge">${unread}</span>` : ""}
          </button>`;
        })
        .join("");
    }

    const threadMsgs = activeHost ? Store.data.messages[activeHost.id] || [] : [];
    const icebreakers = ["Hey! How are you?", "Free for a quick call?", "Love your vibe!"];

    root.innerHTML = `
      <div class="messages-layout">
        <div class="panel thread-list-panel">
          <div class="panel-header">
            <div class="tab-strip" style="padding:3px">
              <button class="tab-pill ${ui.msgTab === "chats" ? "active" : ""}" data-msgtab="chats" type="button">Chats</button>
              <button class="tab-pill ${ui.msgTab === "calls" ? "active" : ""}" data-msgtab="calls" type="button">Calls</button>
            </div>
          </div>
          <div class="thread-list">${leftBody}</div>
        </div>

        <div class="panel chat-panel">
          ${
            activeHost
              ? `
          <div class="panel-header">
            <div class="moment-author" data-open-host="${activeHost.id}">
              <img class="avatar-sm" src="${esc(activeHost.avatar)}" alt="${esc(activeHost.name)}" />
              <div>
                <div class="moment-author-name">${esc(activeHost.name)} ${flagBadge(activeHost)} <span class="verified-badge">✓</span></div>
                <div class="moment-author-sub">${esc(activeHost.language)}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="ghost-btn ${Store.data.autoTranslate ? "primary" : ""}" data-action="toggle-translate" type="button">
                ${Store.data.autoTranslate ? "Translate ON" : "Translate OFF"}
              </button>
              <button class="call-fab" data-call-host="${activeHost.id}" title="Video Call" type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="3"/></svg>
              </button>
            </div>
          </div>
          <div class="chat-messages" id="chatScrollBox">
            ${
              threadMsgs.length
                ? threadMsgs
                    .map(
                      (m) => `
                  <div class="msg-bubble ${m.from}">
                    <div>${esc(m.text)}</div>
                    ${m.from === "them" && Store.data.autoTranslate && m.native ? `<div class="msg-translation">Original: ${esc(m.native)}</div>` : ""}
                    <div class="msg-meta">${esc(m.time || "")}</div>
                  </div>`
                    )
                    .join("")
                : `<div class="empty-state" style="margin:auto">Say hi to ${esc(activeHost.name)}.</div>`
            }
          </div>
          <div class="chat-icebreakers">
            ${icebreakers.map((txt) => `<button class="chip" data-ice="${esc(txt)}" type="button">${esc(txt)}</button>`).join("")}
            <button class="chip" data-chat-gift="${activeHost.id}" type="button">🌹 Rose (1 💎)</button>
          </div>
          <form class="chat-composer" id="chatForm">
            <input type="text" id="chatInput" placeholder="Message ${esc(activeHost.name)}…" autocomplete="off" />
            <button class="primary-btn" type="submit">Send</button>
          </form>`
              : `<div class="empty-state" style="margin:auto">Select a chat</div>`
          }
        </div>
      </div>`;

    const sc = $("#chatScrollBox");
    if (sc) sc.scrollTop = sc.scrollHeight;
  }

  function scheduleHostReply(hostId, customText) {
    const host = Store.getHost(hostId);
    if (!host) return;
    setTimeout(() => {
      const sample = host.sampleReplies[Math.floor(Math.random() * host.sampleReplies.length)];
      Store.addMessage(hostId, {
        from: "them",
        text: customText || sample.text,
        native: customText ? host.greetingNative : sample.native,
        time: nowShort()
      });
      if (ui.view === "messages" && ui.activeThreadId === hostId) {
        renderMessages();
      } else {
        Store.data.unreadByHost[hostId] = (Store.data.unreadByHost[hostId] || 0) + 1;
        Store.emit();
        toast(`Message from ${host.name}`);
      }
    }, 850);
  }

  /* ---------- DAILY TASKS HTML BUILDER ---------- */
  function buildTasksListHtml() {
    const dt = Store.ensureTodayTasks();
    return `<div class="tasks-list">${DATA.DAILY_TASKS.map((t) => {
      const prog = Math.min(t.target, dt.progress[t.id] || 0);
      const pct = Math.round((prog / t.target) * 100);
      const isClaimed = Boolean(dt.claimed[t.id]);
      const isReady = !isClaimed && prog >= t.target;
      return `
        <div class="task-row">
          <span class="task-icon">${t.icon}</span>
          <div class="task-info">
            <div class="task-title">${esc(t.title)} <span class="task-limit">${esc(t.limitLabel)}</span></div>
            <div class="task-desc">${esc(t.desc)} · Reward: <strong>+1 Card (60s)</strong></div>
            <div class="task-progress-bar"><div class="task-progress-fill" style="width:${pct}%"></div></div>
          </div>
          ${
            isClaimed
              ? `<button class="task-btn done" disabled type="button">Claimed</button>`
              : isReady
                ? `<button class="task-btn claim" data-claim-task="${t.id}" type="button">Claim</button>`
                : `<button class="task-btn todo" data-go-task="${t.id}" type="button">${prog}/${t.target}</button>`
          }
        </div>`;
    }).join("")}</div>`;
  }

  /* ---------- PROFILE VIEW ---------- */
  function renderProfile() {
    const root = $("#view-profile");
    if (!root) return;
    const d = Store.data;
    const dt = Store.ensureTodayTasks();
    const usdValue = (d.beans / 10000).toFixed(2);

    root.innerHTML = `
      <div class="profile-grid">
        <div>
          <div class="profile-hero">
            <div class="profile-hero-top">
              <div class="profile-avatar">${esc((d.user.name || "A")[0].toUpperCase())}</div>
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <h2 style="margin:0;font-size:22px">${esc(d.user.name)}</h2>
                  <span class="level-pill">Lv.${d.user.level}</span>
                  ${d.user.vip ? `<span class="level-pill vip-pill">VIP</span>` : ""}
                </div>
                <div style="font-size:12px;opacity:.9;margin-top:3px">ID ${esc(d.user.id)} · ${esc(d.user.handle || d.user.country)}</div>
                <div style="font-size:11.5px;opacity:.85;margin-top:4px">Device: ${esc(Store.DEVICE_ID)} ${d.deviceBonusReceived ? "· Sign-up bonus claimed" : "· No repeat bonus"}</div>
              </div>
              <button class="pill-btn" style="background:rgba(255,255,255,0.22)" data-action="open-signup" type="button">Sign Up</button>
            </div>
            <div class="profile-stats">
              <div class="stat-box"><strong>${Store.getTotalFollowing()}</strong><span>Following</span></div>
              <div class="stat-box"><strong>${d.callCards}</strong><span>Free Cards</span></div>
              <div class="stat-box"><strong>${d.callLogs.length}</strong><span>Calls</span></div>
            </div>
          </div>

          <div class="currency-grid-3">
            <div class="currency-card">
              <div style="font-size:11.5px;font-weight:700;color:var(--text-muted)">FREE CALL CARDS</div>
              <div class="currency-val">🎫 ${d.callCards}</div>
              <div class="currency-sub">60s free per card</div>
              <button class="secondary-btn" style="width:100%" data-action="open-tasks" type="button">Earn More</button>
            </div>
            <div class="currency-card">
              <div style="font-size:11.5px;font-weight:700;color:var(--text-muted)">DIAMONDS</div>
              <div class="currency-val">💎 ${fmtNum(d.diamonds)}</div>
              <div class="currency-sub">Calls & gifts</div>
              <button class="primary-btn" style="width:100%" data-action="open-recharge" type="button">Recharge</button>
            </div>
            <div class="currency-card">
              <div style="font-size:11.5px;font-weight:700;color:var(--text-muted)">HOST BEANS</div>
              <div class="currency-val"><span class="bean-icon">B</span>${fmtNum(d.beans)}</div>
              <div class="currency-sub">≈ $${usdValue} USD</div>
              <button class="secondary-btn" style="width:100%" data-action="open-withdraw" type="button">Withdraw</button>
            </div>
          </div>

          <div class="panel host-center-card" style="margin-top:16px">
            <div class="modal-head" style="margin-bottom:10px">
              <h3>Daily Tasks (${dt.claimedCount}/${Store.DAILY_CARD_CAP})</h3>
              <span style="font-size:12px;color:var(--text-muted)">Resets in ${resetCountdownText()}</span>
            </div>
            ${buildTasksListHtml()}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="panel host-center-card">
            <div class="modal-head" style="margin-bottom:8px">
              <h3>Recent Activity</h3>
              <span style="font-size:12px;color:var(--text-muted)">${d.transactions.length} entries</span>
            </div>
            <div class="tx-list">
              ${d.transactions
                .slice(0, 8)
                .map(
                  (tx) => `
                <div class="tx-item">
                  <div>
                    <div style="font-weight:700">${esc(tx.title)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted)">${esc(tx.when)}</div>
                  </div>
                  <span class="${tx.amount >= 0 ? "tx-pos" : "tx-neg"}">${tx.amount > 0 ? "+" : ""}${fmtNum(tx.amount)} ${tx.unit === "Beans" ? '<span class="bean-icon sm">B</span>' : esc(tx.unit)}</span>
                </div>`
                )
                .join("")}
            </div>
          </div>

          <div class="panel host-center-card">
            <h3 style="margin:0 0 6px;font-size:16px">Host Center</h3>
            <div class="setting-row">
              <div>
                <div style="font-weight:700">Accepting Calls</div>
                <div style="font-size:12px;color:var(--text-muted)">${esc(d.hostCenter.agency)}</div>
              </div>
              <button class="toggle ${d.hostCenter.acceptingCalls ? "on" : ""}" data-action="toggle-accept-calls" type="button"></button>
            </div>
            <div class="setting-row" style="flex-direction:column;align-items:stretch">
              <div style="display:flex;justify-content:space-between">
                <span style="font-weight:700">Rate / Minute</span>
                <strong style="color:var(--brand-1)">💎 ${d.hostCenter.ratePerMin}</strong>
              </div>
              <input type="range" min="300" max="1500" step="50" value="${d.hostCenter.ratePerMin}" id="hostRateSlider" style="accent-color:var(--brand-1)" />
            </div>
            <div class="setting-row">
              <div>
                <div style="font-weight:700">Dark Mode</div>
                <div style="font-size:12px;color:var(--text-muted)">Light / Dark theme</div>
              </div>
              <button class="toggle ${d.theme === "dark" ? "on" : ""}" data-action="toggle-theme" type="button"></button>
            </div>
            <div class="setting-row">
              <div>
                <div style="font-weight:700">Auto-Translate</div>
                <div style="font-size:12px;color:var(--text-muted)">Live captions & chats</div>
              </div>
              <button class="toggle ${d.autoTranslate ? "on" : ""}" data-action="toggle-translate" type="button"></button>
            </div>
            <div class="setting-row">
              <label for="langSelect" style="font-weight:700">Language</label>
              <select id="langSelect" style="padding:6px 10px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border-strong)">
                ${DATA.LANGUAGES.map((l) => `<option value="${l.code}" ${d.translateLang === l.code ? "selected" : ""}>${esc(l.label)}</option>`).join("")}
              </select>
            </div>
            <div class="setting-row">
              <div>
                <div style="font-weight:700">Demo Controls</div>
                <div style="font-size:12px;color:var(--text-muted)">Test same-device sign-up or reset</div>
              </div>
              <div style="display:flex;gap:6px">
                <button class="secondary-btn" data-action="open-signup" type="button">New Sign-Up</button>
                <button class="secondary-btn" data-action="reset-demo" type="button">Reset</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ---------- 1-ON-1 VIDEO CALL OVERLAY (60s Free Call Cards) ---------- */
  function openVideoCall(hostId, opts = {}) {
    const host = Store.getHost(hostId);
    if (!host) return;
    closeOverlay();

    let cardSecLeft = 0;
    let usedCard = false;
    if (Store.data.callCards > 0) {
      usedCard = Store.useCallCard(host.name);
      cardSecLeft = usedCard ? 60 : 0;
      toast(`Applied 1 Free Call Card (60s) · ${Store.data.callCards} left`);
    }

    ui.activeOverlay = {
      type: "call",
      hostId,
      seconds: 0,
      cardSecLeft,
      usedAnyCard: usedCard,
      billedDiamonds: 0,
      paidSeconds: 0,
      micOn: true,
      camOn: true,
      filter: Store.data.beautyFilter,
      fromMatch: Boolean(opts.fromMatch),
      caption: host.greeting,
      captionNative: host.greetingNative
    };

    document.body.classList.add("overlay-open");
    renderVideoCallOverlay();
    tryStartWebcam();

    const timerId = setInterval(() => {
      const ov = ui.activeOverlay;
      if (!ov || ov.type !== "call") return;
      ov.seconds += 1;

      if (ov.cardSecLeft > 0) {
        ov.cardSecLeft -= 1;
        if (ov.cardSecLeft === 0) {
          showCardEndedPrompt();
        }
      } else {
        ov.paidSeconds += 1;
        if (ov.paidSeconds % 60 === 1) {
          if (Store.spendDiamonds(host.ratePerMin, `Video call with ${host.name} (1 min)`)) {
            ov.billedDiamonds += host.ratePerMin;
            toast(`-${host.ratePerMin} 💎 call minute`);
          } else {
            toast("Call ended — recharge Diamonds or claim a Free Call Card.");
            endVideoCall();
            openRechargeModal();
            return;
          }
        }
      }

      updateCallTimerPill();

      if (ov.seconds === 6 || ov.seconds === 18 || ov.seconds === 32) {
        const reply = host.sampleReplies[Math.floor(Math.random() * host.sampleReplies.length)];
        updateCaption(reply.text, reply.native);
      }
    }, 1000);

    ui.overlayIntervals.push(timerId);
  }

  function updateCallTimerPill() {
    const ov = ui.activeOverlay;
    const host = ov ? Store.getHost(ov.hostId) : null;
    const el = $("#callTimerPill");
    if (!ov || !host || !el) return;
    if (ov.cardSecLeft > 0) {
      el.className = "timer-pill free";
      el.textContent = `🎫 Card · ${ov.cardSecLeft}s free`;
    } else {
      el.className = "timer-pill";
      el.textContent = `● ${fmtTime(ov.seconds)} · 💎 ${host.ratePerMin}/min`;
    }
  }

  function showCardEndedPrompt() {
    const slot = $("#cardPromptSlot");
    if (!slot || !ui.activeOverlay) return;
    if (Store.data.callCards > 0) {
      slot.innerHTML = `
        <div class="next-card-prompt">
          <span>60s card finished · ${Store.data.callCards} left</span>
          <button class="pill-btn" data-action="apply-next-card" type="button">Use Next Card (60s)</button>
        </div>`;
    } else {
      toast("Free 60s card ended — switched to Diamond rate.");
    }
  }

  function renderVideoCallOverlay() {
    const ov = ui.activeOverlay;
    const host = ov ? Store.getHost(ov.hostId) : null;
    if (!ov || !host) return;
    const following = Store.isFollowing(host.id);
    const activeFilter = DATA.BEAUTY_FILTERS.find((f) => f.id === ov.filter) || DATA.BEAUTY_FILTERS[0];

    $("#overlayRoot").innerHTML = `
      <div class="overlay-screen">
        <img class="stage-bg" src="${esc(host.avatar)}" alt="${esc(host.name)}" />
        <div class="stage-scrim"></div>

        <div class="overlay-top">
          <div class="host-pill-bar">
            <img class="avatar-sm" src="${esc(host.avatar)}" alt="${esc(host.name)}" style="border-width:1.5px" />
            <div>
              <div style="font-weight:800;font-size:14px">${esc(host.name)} ${flagBadge(host)}</div>
              <div style="font-size:11px;opacity:.85">${esc(host.city)} · ${esc(host.language)}</div>
            </div>
            <button class="pill-btn ${following ? "following" : ""}" data-follow-host="${host.id}" type="button">${following ? "Following" : "Follow"}</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="timer-pill ${ov.cardSecLeft > 0 ? "free" : ""}" id="callTimerPill">
              ${ov.cardSecLeft > 0 ? `🎫 Card · ${ov.cardSecLeft}s free` : `● 00:00 · 💎 ${host.ratePerMin}/min`}
            </span>
            <button class="close-circle" data-action="end-call" aria-label="End call" type="button">✕</button>
          </div>
        </div>

        <div class="local-pip" id="localPipBox">
          <video id="localVideoEl" autoplay muted playsinline style="filter:${activeFilter.css};display:none"></video>
          <div class="pip-fallback" id="pipFallback">
            <div style="font-size:26px;margin-bottom:4px">😎</div>
            <div>${esc(Store.data.user.name)}</div>
            <div style="opacity:.7;font-size:10px;margin-top:2px">Preview</div>
          </div>
        </div>

        <div id="cardPromptSlot" style="margin-top:auto;display:flex;justify-content:center"></div>

        <div class="live-caption-bar" id="liveCaptionBox" style="margin-top:8px;${Store.data.autoTranslate ? "" : "display:none"}">
          <div id="captionMain"><strong>${esc(host.name)}:</strong> ${esc(ov.caption)}</div>
          <div class="live-caption-sub" id="captionNative">Translated · ${esc(ov.captionNative)}</div>
        </div>

        <div class="overlay-bottom">
          <div class="filter-strip">
            ${DATA.BEAUTY_FILTERS.map(
              (f) => `<button class="filter-pill ${ov.filter === f.id ? "active" : ""}" data-set-filter="${f.id}" type="button">${esc(f.label)}</button>`
            ).join("")}
            <button class="filter-pill ${Store.data.autoTranslate ? "active" : ""}" data-action="toggle-call-translate" type="button" style="margin-left:auto">Captions</button>
          </div>
          <div class="gift-tray">
            ${renderGiftTrayButtons(host.id, "call")}
          </div>
          <div class="call-action-bar">
            <button class="ctrl-btn ${ov.micOn ? "" : "off"}" data-action="toggle-mic" title="Mic" type="button">${ov.micOn ? "🎤" : "🔇"}</button>
            <button class="ctrl-btn ${ov.camOn ? "" : "off"}" data-action="toggle-cam" title="Camera" type="button">${ov.camOn ? "📷" : "🚫"}</button>
            <button class="ctrl-btn end" data-action="end-call" title="End Call" type="button">📵</button>
            <button class="ctrl-btn" data-action="open-recharge" title="Recharge" type="button">💎</button>
            <button class="ctrl-btn" data-action="next-match-host" title="Next" type="button">⏭️</button>
          </div>
        </div>
      </div>`;
  }

  function updateCaption(text, nativeText) {
    const main = $("#captionMain");
    const nat = $("#captionNative");
    const host = ui.activeOverlay ? Store.getHost(ui.activeOverlay.hostId) : null;
    if (main && host) main.innerHTML = `<strong>${esc(host.name)}:</strong> ${esc(text)}`;
    if (nat) nat.textContent = nativeText || "";
  }

  async function tryStartWebcam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (!ui.activeOverlay || ui.activeOverlay.type !== "call") {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      ui.localStream = stream;
      const vid = $("#localVideoEl");
      const fb = $("#pipFallback");
      if (vid) {
        vid.srcObject = stream;
        vid.style.display = "block";
      }
      if (fb) fb.style.display = "none";
    } catch (_) {
      /* fallback preview */
    }
  }

  function endVideoCall() {
    const ov = ui.activeOverlay;
    if (ov && ov.type === "call") {
      Store.data.callLogs.unshift({
        id: "call-" + Date.now(),
        hostId: ov.hostId,
        durationSec: ov.seconds,
        cost: ov.billedDiamonds,
        usedCard: ov.usedAnyCard && ov.billedDiamonds === 0,
        when: "Just now"
      });
      Store.data.callLogs = Store.data.callLogs.slice(0, 20);
      Store.emit();
      toast(`Call ended · ${fmtTime(ov.seconds)}`);
    }
    closeOverlay();
  }

  /* ---------- LIVE / PK OVERLAY ---------- */
  function openLiveOrPk(hostId, forcePk = false) {
    const host = Store.getHost(hostId);
    if (!host) return;
    closeOverlay();

    const isPk = forcePk || host.status === "PK";
    const opp = Store.getHost(host.pkOpponentId) || Store.getVisibleHosts().find((h) => h.id !== host.id);

    ui.activeOverlay = {
      type: isPk ? "pk" : "live",
      leftId: host.id,
      rightId: opp?.id,
      leftScore: 4800,
      rightScore: 4200,
      pkSec: 180,
      watchSec: 0,
      comments: [
        { author: "Rohan", text: `Hi ${host.name}!` },
        { author: "Sofia", text: isPk ? "Go team!" : "Great stream!" }
      ]
    };

    document.body.classList.add("overlay-open");
    renderLiveOverlay();

    const id = setInterval(() => {
      const ov = ui.activeOverlay;
      if (!ov || (ov.type !== "live" && ov.type !== "pk")) return;
      ov.watchSec += 1;
      if (ov.watchSec === 10) {
        if (Store.incrementTask("watch_live", 1)) {
          toast("Task complete: Watch Live / PK — claim your 60s Free Card!");
        }
      }
      if (ov.watchSec % 4 === 0) {
        const names = ["Vikram", "Elena", "Kenji", "Lucas", "Priya"];
        appendOverlayChat(names[Math.floor(Math.random() * names.length)], DATA.LIVE_COMMENTS[Math.floor(Math.random() * DATA.LIVE_COMMENTS.length)]);
        if (ov.type === "pk") {
          ov.pkSec = Math.max(0, ov.pkSec - 4);
          if (Math.random() > 0.5) ov.leftScore += Math.floor(Math.random() * 250);
          else ov.rightScore += Math.floor(Math.random() * 250);
          updatePkBar();
        }
      }
    }, 1000);
    ui.overlayIntervals.push(id);
  }

  function renderLiveOverlay() {
    const ov = ui.activeOverlay;
    if (!ov) return;
    const left = Store.getHost(ov.leftId);
    const right = ov.rightId ? Store.getHost(ov.rightId) : null;
    if (!left) return;
    const leftPct = Math.round((ov.leftScore / (ov.leftScore + ov.rightScore || 1)) * 100);

    $("#overlayRoot").innerHTML = `
      <div class="overlay-screen">
        ${
          ov.type === "pk" && right
            ? `<div class="pk-split">
                <div class="pk-side">
                  <img src="${esc(left.avatar)}" alt="${esc(left.name)}" />
                  <div class="pk-side-label"><span>${esc(left.name)} ${flagBadge(left)}</span><button class="pill-btn" data-send-gift="heart" data-gift-host="${left.id}" data-gift-ctx="pk" type="button">Boost</button></div>
                </div>
                <div class="pk-side">
                  <img src="${esc(right.avatar)}" alt="${esc(right.name)}" />
                  <div class="pk-side-label"><span>${esc(right.name)} ${flagBadge(right)}</span><button class="pill-btn" data-send-gift="heart" data-gift-host="${right.id}" data-gift-ctx="pk" type="button">Boost</button></div>
                </div>
              </div>`
            : `<img class="stage-bg" src="${esc(left.avatar)}" alt="${esc(left.name)}" /><div class="stage-scrim"></div>`
        }

        <div class="overlay-top" style="position:absolute;top:0;left:0;right:0">
          <div class="host-pill-bar">
            <img class="avatar-sm" src="${esc(left.avatar)}" alt="${esc(left.name)}" />
            <div>
              <div style="font-weight:800;font-size:14px">${esc(left.roomTitle)}</div>
              <div style="font-size:11px;opacity:.85">${fmtNum(left.viewers)} watching</div>
            </div>
            <button class="pill-btn" data-call-host="${left.id}" type="button">Call</button>
          </div>
          <button class="close-circle" data-action="close-overlay" type="button">✕</button>
        </div>

        <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px;position:relative;z-index:4">
          ${
            ov.type === "pk" && right
              ? `<div class="pk-meter-wrap">
                  <div class="pk-scores">
                    <span>${esc(left.name)}: ${fmtNum(ov.leftScore)}</span>
                    <span id="pkTimerLabel">PK ${fmtTime(ov.pkSec)}</span>
                    <span>${fmtNum(ov.rightScore)} :${esc(right.name)}</span>
                  </div>
                  <div class="pk-bar"><div class="pk-bar-left" id="pkBarLeft" style="width:${leftPct}%"></div></div>
                </div>`
              : ""
          }
          <div class="live-chat-overlay" id="overlayChatList">
            ${ov.comments.map((c) => `<div class="live-comment"><strong>${esc(c.author)}</strong>${esc(c.text)}</div>`).join("")}
          </div>
          <div class="overlay-bottom" style="padding-top:4px">
            <form style="display:flex;gap:8px" id="overlayChatForm">
              <input type="text" id="overlayChatInput" placeholder="Say hi…" style="flex:1;padding:10px 14px;border-radius:999px;background:rgba(12,6,24,0.65);border:1px solid rgba(255,255,255,0.2);color:#fff;outline:none" />
              <button class="ctrl-btn" style="width:42px;height:42px" data-action="send-heart" type="button">💖</button>
              <button class="primary-btn" type="submit">Send</button>
            </form>
            <div class="gift-tray">${renderGiftTrayButtons(left.id, ov.type)}</div>
          </div>
        </div>
      </div>`;
  }

  function updatePkBar() {
    const ov = ui.activeOverlay;
    if (!ov || ov.type !== "pk") return;
    const pct = Math.round((ov.leftScore / (ov.leftScore + ov.rightScore || 1)) * 100);
    if ($("#pkBarLeft")) $("#pkBarLeft").style.width = `${pct}%`;
    const left = Store.getHost(ov.leftId);
    const right = Store.getHost(ov.rightId);
    const scores = $(".pk-scores");
    if (scores && left && right) {
      scores.innerHTML = `<span>${esc(left.name)}: ${fmtNum(ov.leftScore)}</span><span id="pkTimerLabel">PK ${fmtTime(ov.pkSec)}</span><span>${fmtNum(ov.rightScore)} :${esc(right.name)}</span>`;
    }
  }

  function appendOverlayChat(author, text) {
    const list = $("#overlayChatList");
    if (!list) return;
    const el = document.createElement("div");
    el.className = "live-comment";
    el.innerHTML = `<strong>${esc(author)}</strong>${esc(text)}`;
    list.appendChild(el);
    list.scrollTop = list.scrollHeight;
  }

  /* ---------- PARTY ROOM OVERLAY ---------- */
  function openPartyRoom(roomId) {
    const room = Store.getAllRooms().find((r) => r.id === roomId);
    if (!room) return;
    closeOverlay();
    ui.activeOverlay = {
      type: "party",
      roomId,
      mySeatIdx: -1,
      micOn: true,
      comments: [{ author: "System", text: `Tap an open seat to join the mic.` }]
    };
    document.body.classList.add("overlay-open");
    renderPartyOverlay();
  }

  function renderPartyOverlay() {
    const ov = ui.activeOverlay;
    const room = ov ? Store.getAllRooms().find((r) => r.id === ov.roomId) : null;
    if (!ov || !room) return;
    const host = Store.getHost(room.hostId);

    const seatsHtml = room.seats
      .map((sid, idx) => {
        if (sid === "me") {
          return `<div class="seat-card ${ov.micOn ? "speaking" : ""}" data-seat-idx="${idx}">
            <div class="seat-empty-circle" style="border-style:solid;background:var(--brand-grad);font-size:28px">😎</div>
            <div style="font-weight:800;font-size:13px">${esc(Store.data.user.name)}</div>
            <div style="font-size:11px;opacity:.8">${ov.micOn ? "Speaking" : "Muted"}</div>
          </div>`;
        }
        const h = sid ? Store.getHost(sid) : null;
        if (h) {
          const isSpeaking = room.speakingIds.includes(h.id);
          return `<div class="seat-card ${isSpeaking ? "speaking" : ""}" data-open-host="${h.id}">
            <img class="seat-avatar" src="${esc(h.avatar)}" alt="${esc(h.name)}" />
            <div style="font-weight:800;font-size:13px">${esc(h.name)} ${flagBadge(h)}</div>
            <div style="font-size:11px;opacity:.8">${idx === 0 ? "Host" : isSpeaking ? "Speaking" : "Listening"}</div>
          </div>`;
        }
        return `<div class="seat-card" data-seat-idx="${idx}">
          <div class="seat-empty-circle">+</div>
          <div style="font-weight:700;font-size:13px">Seat #${idx + 1}</div>
          <div style="font-size:11px;opacity:.8">Join</div>
        </div>`;
      })
      .join("");

    $("#overlayRoot").innerHTML = `
      <div class="overlay-screen" style="background:${room.bg}">
        <div class="overlay-top">
          <div class="host-pill-bar">
            <div style="padding:0 8px">
              <div style="font-weight:800;font-size:15px">${esc(room.title)}</div>
              <div style="font-size:11px;opacity:.88">${esc(room.tag)} · ${fmtNum(room.members)} in room</div>
            </div>
          </div>
          <button class="close-circle" data-action="close-overlay" type="button">✕</button>
        </div>

        <div class="party-stage">
          <div class="party-seats">${seatsHtml}</div>
          <div class="party-game-banner">
            <div>
              <div style="font-weight:800;font-size:14px">🎡 Lucky Wheel</div>
              <div style="font-size:12px;opacity:.85">Win Diamonds, Free Call Cards & VIP</div>
            </div>
            <button class="primary-btn" data-action="open-wheel" type="button">Spin</button>
          </div>
        </div>

        <div class="live-chat-overlay" id="overlayChatList" style="max-height:130px">
          ${ov.comments.map((c) => `<div class="live-comment"><strong>${esc(c.author)}</strong>${esc(c.text)}</div>`).join("")}
        </div>

        <div class="overlay-bottom">
          <form style="display:flex;gap:8px;align-items:center" id="overlayChatForm">
            <input type="text" id="overlayChatInput" placeholder="Chat in room…" style="flex:1;padding:10px 14px;border-radius:999px;background:rgba(12,6,24,0.58);border:1px solid rgba(255,255,255,0.2);color:#fff;outline:none" />
            <button class="ctrl-btn ${ov.micOn ? "" : "off"}" style="width:42px;height:42px" data-action="toggle-party-mic" type="button">${ov.micOn ? "🎤" : "🔇"}</button>
            <button class="primary-btn" type="submit">Send</button>
          </form>
          <div class="gift-tray">${renderGiftTrayButtons(host ? host.id : "maya", "party")}</div>
        </div>
      </div>`;
  }

  function closeOverlay(skipRender = false) {
    clearOverlayTimers();
    ui.activeOverlay = null;
    document.body.classList.remove("overlay-open");
    $("#overlayRoot").innerHTML = "";
    if (!skipRender) renderCurrentView();
  }

  /* ---------- MODALS ---------- */
  function closeModal() {
    $("#modalRoot").innerHTML = "";
  }

  /* Daily Tasks Modal */
  function openTasksModal() {
    const dt = Store.ensureTodayTasks();
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <h3>🎫 Daily Tasks & Free Cards</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <div class="device-notice eligible">
            <span style="font-size:18px">🎁</span>
            <div>
              <strong>You have ${Store.data.callCards} Free Call Card${Store.data.callCards === 1 ? "" : "s"} (60s each)</strong><br/>
              Daily limit: ${dt.claimedCount}/${Store.DAILY_CARD_CAP} claimed · resets in ${resetCountdownText()}.
            </div>
          </div>
          ${buildTasksListHtml()}
        </div>
      </div>`;
  }

  /* Sign-Up / Switch Account Modal with Same-Device Guard */
  function openSignUpModal() {
    const alreadyClaimed = Store.hasDeviceClaimed();
    const reg = Store.getRegistry();
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <h3>Create Account / Sign Up</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <div class="device-notice ${alreadyClaimed ? "blocked" : "eligible"}">
            <span style="font-size:18px">${alreadyClaimed ? "🛡️" : "🎁"}</span>
            <div>
              ${
                alreadyClaimed
                  ? `<strong>Same device detected</strong><br/>This device already claimed its 3 Free Call Cards (60s each). New sign-ups here start with <strong>0 free cards</strong>.`
                  : `<strong>New device eligible!</strong><br/>Sign up now to receive <strong>3 Free Call Cards (60s each)</strong>.`
              }
              <div style="margin-top:6px">Device ID: <span class="device-id-code">${esc(Store.DEVICE_ID)}</span></div>
            </div>
          </div>
          <form id="signUpForm">
            <div class="form-field">
              <label for="suName">Display Name</label>
              <input id="suName" required maxlength="28" placeholder="e.g., Rohan" />
            </div>
            <div class="form-field">
              <label for="suEmail">Email or Phone</label>
              <input id="suEmail" required maxlength="48" placeholder="e.g., rohan@example.com" />
            </div>
            <button class="primary-btn" style="width:100%" type="submit">
              ${alreadyClaimed ? "Create Account (0 Free Cards)" : "Sign Up & Claim 3 Free Cards"}
            </button>
          </form>
          ${
            reg.accountsCreated?.length
              ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);font-size:12px;color:var(--text-muted)">
                  <div style="font-weight:700;margin-bottom:4px">Accounts seen on this device (${reg.accountsCreated.length})</div>
                  ${reg.accountsCreated
                    .slice(0, 4)
                    .map((a) => `<div>• ${esc(a.name)} (${esc(a.handle)}) ${a.bonusBlocked ? "— bonus skipped" : "— claimed 3 cards"}</div>`)
                    .join("")}
                </div>`
              : ""
          }
          <p style="margin:12px 0 0;font-size:11px;color:var(--text-muted)">
            Note: In production, enforce device uniqueness server-side with OTP + Play Integrity / DeviceCheck alongside client fingerprinting.
          </p>
        </div>
      </div>`;
  }

  /* 2-Step Diamond Recharge Modal with Payment Methods */
  function openRechargeModal(packId = null) {
    ui.selectedPackId = packId;
    if (!packId) {
      $("#modalRoot").innerHTML = `
        <div class="modal-backdrop" data-close-modal="1">
          <div class="modal-card">
            <div class="modal-head">
              <h3>Recharge Diamonds</h3>
              <button class="icon-chip" data-close-modal="1" type="button">✕</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px;flex-wrap:wrap">
              <span style="font-size:13px;color:var(--text-muted)">Balance: <strong>💎 ${fmtNum(Store.data.diamonds)}</strong></span>
              <div class="tab-strip" style="padding:3px">
                <button class="tab-pill ${ui.currency === "INR" ? "active" : ""}" data-currency="INR" type="button">INR ₹</button>
                <button class="tab-pill ${ui.currency === "USD" ? "active" : ""}" data-currency="USD" type="button">USD $</button>
              </div>
            </div>
            <div class="pack-grid">
              ${DATA.RECHARGE_PACKS.map(
                (p) => `
                <button class="pack-card ${p.featured ? "featured" : ""}" data-select-pack="${p.id}" type="button">
                  <span class="pack-badge">${esc(p.tag)}</span>
                  <div class="pack-amount">💎 ${fmtNum(p.diamonds)}</div>
                  <div class="pack-bonus">+${fmtNum(p.bonus)} bonus</div>
                  <span class="pack-price">${fmtPrice(p)}</span>
                </button>`
              ).join("")}
            </div>
          </div>
        </div>`;
      return;
    }

    const pack = DATA.RECHARGE_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const total = pack.diamonds + pack.bonus;
    const pm = ui.selectedPayMethod;

    let payInputs = "";
    if (pm === "upi") {
      payInputs = `<div class="form-field" style="margin:0"><label for="upiInput">UPI ID (GPay / PhonePe / Paytm)</label><input id="upiInput" value="name@upi" placeholder="yourname@okaxis" /></div>`;
    } else if (pm === "card") {
      payInputs = `
        <div class="form-field" style="margin-bottom:8px"><label for="cardNum">Card Number (demo)</label><input id="cardNum" maxlength="19" placeholder="4242 4242 4242 4242" value="4242 4242 4242 4242" /></div>
        <div class="pay-row-2">
          <div class="form-field" style="margin:0"><label for="cardExp">Expiry</label><input id="cardExp" maxlength="5" placeholder="MM/YY" value="08/29" /></div>
          <div class="form-field" style="margin:0"><label for="cardCvv">CVV</label><input id="cardCvv" maxlength="4" placeholder="123" value="123" /></div>
        </div>`;
    } else if (pm === "netbank") {
      payInputs = `<div class="form-field" style="margin:0"><label for="bankSel">Select Bank</label>
        <select id="bankSel"><option>HDFC Bank</option><option>ICICI Bank</option><option>State Bank of India (SBI)</option><option>Axis Bank</option><option>Kotak Mahindra</option></select>
      </div>`;
    } else if (pm === "paypal") {
      payInputs = `<div class="form-field" style="margin:0"><label for="ppEmail">PayPal Email</label><input id="ppEmail" type="email" value="demo@example.com" /></div>`;
    } else {
      payInputs = `<div style="font-size:12.5px;color:var(--text-muted)">Express simulated Google Play billing confirmation.</div>`;
    }

    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <button class="ghost-btn" data-action="back-to-packs" type="button">← Back</button>
            <h3>Payment Method</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <span class="demo-pill">Demo checkout — no real money charged</span>
          <div class="checkout-summary">
            <div>
              <div style="font-weight:800">💎 ${fmtNum(total)} Diamonds</div>
              <div style="font-size:12px;color:var(--text-muted)">${fmtNum(pack.diamonds)} + ${fmtNum(pack.bonus)} bonus</div>
            </div>
            <strong style="font-size:18px">${fmtPrice(pack)}</strong>
          </div>
          <div class="pay-method-list">
            ${DATA.PAYMENT_METHODS.map(
              (m) => `
              <button class="pay-method-row ${pm === m.id ? "selected" : ""}" data-pay-method="${m.id}" type="button">
                <span class="pay-method-icon">${m.icon}</span>
                <div>
                  <div style="font-weight:700;font-size:13.5px">${esc(m.name)}</div>
                  <div style="font-size:11.5px;color:var(--text-muted)">${esc(m.sub)}</div>
                </div>
                <span class="pay-radio"></span>
              </button>`
            ).join("")}
          </div>
          <div class="pay-form-box">${payInputs}</div>
          <button class="primary-btn" id="confirmPayBtn" style="width:100%" type="button">Pay ${fmtPrice(pack)} (Simulated)</button>
        </div>
      </div>`;
  }

  function completeSimulatedPayment() {
    const pack = DATA.RECHARGE_PACKS.find((p) => p.id === ui.selectedPackId);
    const method = DATA.PAYMENT_METHODS.find((m) => m.id === ui.selectedPayMethod);
    if (!pack || !method) return;

    if (method.id === "upi") {
      const upi = ($("#upiInput")?.value || "").trim();
      if (!upi.includes("@")) {
        toast("Enter a valid UPI ID (e.g., name@upi).");
        return;
      }
    } else if (method.id === "card") {
      const num = ($("#cardNum")?.value || "").replace(/\s+/g, "");
      if (num.length < 12) {
        toast("Enter a valid demo card number.");
        return;
      }
    }

    const btn = $("#confirmPayBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Processing payment…";
    }

    setTimeout(() => {
      const total = pack.diamonds + pack.bonus;
      const orderId = "VB-" + Math.floor(100000 + Math.random() * 899999);
      Store.addDiamonds(total, `Recharge ${fmtPrice(pack)} via ${method.name} (${orderId})`);
      if (ui.view === "profile") renderProfile();

      $("#modalRoot").innerHTML = `
        <div class="modal-backdrop" data-close-modal="1">
          <div class="modal-card" style="text-align:center">
            <div style="font-size:46px;margin-bottom:8px">✅</div>
            <h3 style="margin:0 0 6px">Payment Successful (Demo)</h3>
            <p style="margin:0 0 14px;font-size:13.5px;color:var(--text-muted)">
              Added <strong>💎 ${fmtNum(total)} Diamonds</strong> via <strong>${esc(method.name)}</strong><br/>
              Order ID: <span class="device-id-code">${esc(orderId)}</span>
            </p>
            <button class="primary-btn" style="width:100%" data-close-modal="1" type="button">Done</button>
          </div>
        </div>`;
      toast(`+${fmtNum(total)} Diamonds added via ${method.name}`);
    }, 900);
  }

  function openHostProfileModal(hostId) {
    const h = Store.getHost(hostId);
    if (!h) return;
    const following = Store.isFollowing(h.id);
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card" style="padding:0;overflow:hidden">
          <div style="position:relative;aspect-ratio:16/10;background:#1a112a">
            <img src="${esc(h.avatar)}" alt="${esc(h.name)}" style="width:100%;height:100%;object-fit:cover;object-position:center 22%" />
            <div class="host-card-shade"></div>
            <button class="close-circle" data-close-modal="1" style="position:absolute;top:12px;right:12px" type="button">✕</button>
            <div style="position:absolute;left:18px;bottom:14px;color:#fff">
              <div style="display:flex;align-items:center;gap:6px">
                <h3 style="margin:0;font-size:21px">${esc(h.name)}, ${h.age}</h3>
                ${h.verified ? '<span class="verified-badge">✓</span>' : ""}
              </div>
              <div style="font-size:12.5px;opacity:.9">${flagBadge(h)} ${esc(h.city)}, ${esc(h.country)} · Lv.${h.level}</div>
            </div>
          </div>
          <div style="padding:18px">
            <p style="margin:0 0 12px;font-size:14px;line-height:1.45">${esc(h.bio)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px">
              ${h.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}
              <span class="chip">💎 ${h.ratePerMin}/min</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
              <button class="primary-btn" data-call-host="${h.id}" data-close-modal="1" type="button">Video Call</button>
              <button class="secondary-btn" data-live-host="${h.id}" data-close-modal="1" type="button">${h.status === "PK" ? "Watch PK" : "Join Live"}</button>
            </div>
            <div style="display:flex;gap:8px;justify-content:space-between;align-items:center">
              <div style="display:flex;gap:8px">
                <button class="ghost-btn" data-open-chat="${h.id}" data-close-modal="1" type="button">Message</button>
                <button class="ghost-btn ${following ? "" : "primary"}" data-follow-host="${h.id}" type="button">${following ? "Following" : "Follow"}</button>
              </div>
              <button class="ghost-btn" data-block-host="${h.id}" style="color:var(--danger)" type="button">Block</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function openLuckyWheelModal() {
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <h3>🎡 Lucky Wheel</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <div class="wheel-wrap">
            <div class="wheel-pointer">🔻</div>
            <div class="wheel-disc" id="wheelDisc" style="transform:rotate(${ui.wheelAngle}deg)">
              <div class="wheel-center">SPIN</div>
            </div>
            <div class="wheel-legend">
              ${DATA.WHEEL_PRIZES.map((p) => `<div class="legend-chip" style="border-left:4px solid ${p.color}">${esc(p.label)}</div>`).join("")}
            </div>
            <button class="primary-btn" id="spinWheelBtn" style="width:100%" type="button">Spin for 💎 30</button>
          </div>
        </div>
      </div>`;
  }

  function spinWheel() {
    if (ui.wheelSpinning) return;
    if (!Store.spendDiamonds(30, "Lucky Wheel spin")) {
      toast("Need 30 Diamonds to spin!");
      openRechargeModal();
      return;
    }
    ui.wheelSpinning = true;
    const idx = Math.floor(Math.random() * DATA.WHEEL_PRIZES.length);
    const prize = DATA.WHEEL_PRIZES[idx];
    const targetSliceDeg = 360 - (idx * 60 + 30);
    ui.wheelAngle += 360 * 5 + targetSliceDeg - (ui.wheelAngle % 360);
    if ($("#wheelDisc")) $("#wheelDisc").style.transform = `rotate(${ui.wheelAngle}deg)`;

    setTimeout(() => {
      ui.wheelSpinning = false;
      if (prize.type === "diamonds") Store.addDiamonds(prize.value, `Lucky Wheel (+${prize.value})`);
      else if (prize.type === "beans") Store.addBeans(prize.value, `Lucky Wheel (+${prize.value} Beans)`);
      else if (prize.type === "card") Store.addCallCards(prize.value, "Lucky Wheel (+1 Free 60s Card)");
      else if (prize.type === "vip") {
        Store.data.user.vip = true;
        Store.data.user.vipDays += prize.value;
        Store.emit();
      } else if (prize.type === "gift") {
        Store.data.giftInventory[prize.value] = (Store.data.giftInventory[prize.value] || 0) + 1;
        Store.emit();
      }
      toast(`Won ${prize.label}!`);
      syncChrome();
    }, 3300);
  }

  function openCreateRoomModal() {
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <h3>Create Party Room</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <form id="createRoomForm">
            <div class="form-field"><label for="roomTitleInput">Room Title</label><input id="roomTitleInput" required maxlength="42" placeholder="e.g., Acoustic Hangout" /></div>
            <div class="form-field"><label for="roomTagSelect">Category</label>
              <select id="roomTagSelect"><option>Dating</option><option>Music</option><option>Chill</option><option>Games</option></select>
            </div>
            <div class="form-field"><label for="roomModeSelect">Type</label>
              <select id="roomModeSelect"><option value="video">Group Video (5 seats)</option><option value="voice">Voice Only</option></select>
            </div>
            <button class="primary-btn" style="width:100%" type="submit">Go Live</button>
          </form>
        </div>
      </div>`;
  }

  function openWithdrawModal() {
    const usd = (Store.data.beans / 10000).toFixed(2);
    $("#modalRoot").innerHTML = `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card">
          <div class="modal-head">
            <h3>Withdraw Beans (Demo)</h3>
            <button class="icon-chip" data-close-modal="1" type="button">✕</button>
          </div>
          <p style="margin:0 0 12px;font-size:13.5px;color:var(--text-muted)">
            Available: <strong><span class="bean-icon sm">B</span>${fmtNum(Store.data.beans)}</strong> (≈ $${usd} USD · 10,000 Beans = $1)
          </p>
          <div class="form-field"><label for="withdrawAmt">Beans to withdraw</label><input type="number" id="withdrawAmt" value="10000" min="10000" step="10000" max="${Store.data.beans}" /></div>
          <button class="primary-btn" id="confirmWithdrawBtn" style="width:100%" type="button">Request Payout</button>
        </div>
      </div>`;
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const target = e.target;

    const closeM = target.closest("[data-close-modal]");
    if (closeM && (target === closeM || closeM.tagName === "BUTTON")) {
      closeModal();
      if (!target.closest("[data-call-host],[data-live-host],[data-open-chat]")) return;
    }

    const navBtn = target.closest("[data-nav]");
    if (navBtn) {
      closeOverlay(true);
      navigate(navBtn.dataset.nav);
      return;
    }

    const callBtn = target.closest("[data-call-host]");
    if (callBtn) {
      e.stopPropagation();
      openVideoCall(callBtn.dataset.callHost);
      return;
    }

    const liveBtn = target.closest("[data-live-host]");
    if (liveBtn) {
      openLiveOrPk(liveBtn.dataset.liveHost);
      return;
    }

    const chatBtn = target.closest("[data-open-chat]");
    if (chatBtn) {
      ui.activeThreadId = chatBtn.dataset.openChat;
      Store.markRead(ui.activeThreadId);
      navigate("messages");
      return;
    }

    const folBtn = target.closest("[data-follow-host]");
    if (folBtn) {
      e.stopPropagation();
      const nowFol = Store.toggleFollow(folBtn.dataset.followHost);
      const h = Store.getHost(folBtn.dataset.followHost);
      toast(nowFol ? `Following ${h?.name || "host"}` : `Unfollowed ${h?.name || "host"}`);
      if (ui.activeOverlay?.type === "call") renderVideoCallOverlay();
      else if ($("#modalRoot .modal-card")) openHostProfileModal(folBtn.dataset.followHost);
      else renderCurrentView();
      return;
    }

    const blkBtn = target.closest("[data-block-host]");
    if (blkBtn) {
      Store.blockHost(blkBtn.dataset.blockHost);
      closeModal();
      renderCurrentView();
      return;
    }

    const hostCard = target.closest("[data-open-host]");
    if (hostCard) {
      openHostProfileModal(hostCard.dataset.openHost);
      return;
    }

    const dtab = target.closest("[data-dtab]");
    if (dtab) {
      ui.discoverTab = dtab.dataset.dtab;
      renderDiscover();
      return;
    }
    const rchip = target.closest("[data-region]");
    if (rchip) {
      ui.region = rchip.dataset.region;
      renderDiscover();
      return;
    }

    const likeBtn = target.closest("[data-like-moment]");
    if (likeBtn) {
      Store.toggleLikeMoment(likeBtn.dataset.likeMoment);
      renderDiscover();
      return;
    }

    const ptag = target.closest("[data-ptag]");
    if (ptag) {
      ui.partyTag = ptag.dataset.ptag;
      renderParty();
      return;
    }
    const joinP = target.closest("[data-join-party]");
    if (joinP) {
      openPartyRoom(joinP.dataset.joinParty);
      return;
    }

    const seatEl = target.closest("[data-seat-idx]");
    if (seatEl && ui.activeOverlay?.type === "party") {
      const idx = Number(seatEl.dataset.seatIdx);
      const room = Store.getAllRooms().find((r) => r.id === ui.activeOverlay.roomId);
      if (room) {
        if (room.seats[idx] === "me") {
          room.seats[idx] = null;
          ui.activeOverlay.mySeatIdx = -1;
        } else if (!room.seats[idx]) {
          if (ui.activeOverlay.mySeatIdx >= 0) room.seats[ui.activeOverlay.mySeatIdx] = null;
          room.seats[idx] = "me";
          ui.activeOverlay.mySeatIdx = idx;
          toast(`Joined Seat #${idx + 1}`);
        }
        renderPartyOverlay();
      }
      return;
    }

    const mg = target.closest("[data-mgender]");
    if (mg) {
      ui.matchGender = mg.dataset.mgender;
      renderMatch();
      return;
    }
    const mr = target.closest("[data-mregion]");
    if (mr) {
      ui.matchRegion = mr.dataset.mregion;
      renderMatch();
      return;
    }
    if (target.closest("#matchStartBtn") || target.closest("#matchCoreBtn")) {
      startMatching();
      return;
    }

    const mt = target.closest("[data-msgtab]");
    if (mt) {
      ui.msgTab = mt.dataset.msgtab;
      renderMessages();
      return;
    }
    const th = target.closest("[data-select-thread]");
    if (th) {
      ui.activeThreadId = th.dataset.selectThread;
      Store.markRead(ui.activeThreadId);
      renderMessages();
      return;
    }
    const ice = target.closest("[data-ice]");
    if (ice && ui.activeThreadId) {
      Store.addMessage(ui.activeThreadId, { from: "me", text: ice.dataset.ice, time: nowShort() });
      renderMessages();
      scheduleHostReply(ui.activeThreadId);
      return;
    }
    const chatGift = target.closest("[data-chat-gift]");
    if (chatGift) {
      sendGiftToHost(chatGift.dataset.chatGift, "rose", "chat");
      return;
    }

    const giftBtn = target.closest("[data-send-gift]");
    if (giftBtn) {
      sendGiftToHost(giftBtn.dataset.giftHost, giftBtn.dataset.sendGift, giftBtn.dataset.giftCtx);
      return;
    }

    const fBtn = target.closest("[data-set-filter]");
    if (fBtn && ui.activeOverlay?.type === "call") {
      ui.activeOverlay.filter = fBtn.dataset.setFilter;
      const vid = $("#localVideoEl");
      const flt = DATA.BEAUTY_FILTERS.find((f) => f.id === fBtn.dataset.setFilter);
      if (vid && flt) vid.style.filter = flt.css;
      $$(".filter-pill[data-set-filter]").forEach((el) => el.classList.toggle("active", el.dataset.setFilter === fBtn.dataset.setFilter));
      return;
    }

    /* Tasks */
    const claimBtn = target.closest("[data-claim-task]");
    if (claimBtn) {
      const res = Store.claimTask(claimBtn.dataset.claimTask);
      if (res.ok) toast(`+1 Free Call Card (60s) claimed!`);
      else toast(res.reason);
      if ($("#modalRoot .modal-card")) openTasksModal();
      renderCurrentView();
      return;
    }
    const goTask = target.closest("[data-go-task]");
    if (goTask) {
      const tid = goTask.dataset.goTask;
      closeModal();
      if (tid === "message_host") navigate("messages");
      else if (tid === "watch_live") openLiveOrPk("camila", true);
      else if (tid === "follow_two") navigate("discover");
      return;
    }

    /* Payment & currency */
    const curBtn = target.closest("[data-currency]");
    if (curBtn) {
      ui.currency = curBtn.dataset.currency;
      openRechargeModal(ui.selectedPackId);
      return;
    }
    const selPack = target.closest("[data-select-pack]");
    if (selPack) {
      openRechargeModal(selPack.dataset.selectPack);
      return;
    }
    const payRow = target.closest("[data-pay-method]");
    if (payRow) {
      ui.selectedPayMethod = payRow.dataset.payMethod;
      openRechargeModal(ui.selectedPackId);
      return;
    }
    if (target.closest("#confirmPayBtn")) {
      completeSimulatedPayment();
      return;
    }

    if (target.closest("#spinWheelBtn")) {
      spinWheel();
      return;
    }
    if (target.closest("#confirmWithdrawBtn")) {
      const amt = Number($("#withdrawAmt")?.value || 0);
      if (amt < 10000 || amt > Store.data.beans) {
        toast("Enter at least 10,000 Beans (up to balance).");
        return;
      }
      Store.data.beans -= amt;
      Store.addTransaction("spend", `MetWallet Payout ($${(amt / 10000).toFixed(2)})`, -amt, "Beans");
      Store.emit();
      toast(`Withdrawal requested: $${(amt / 10000).toFixed(2)}`);
      closeModal();
      renderProfile();
      return;
    }

    if (target.closest("#toggleThemeTop")) {
      Store.data.theme = Store.data.theme === "dark" ? "light" : "dark";
      Store.emit();
      return;
    }

    const actBtn = target.closest("[data-action]");
    if (actBtn) {
      const act = actBtn.dataset.action;
      if (act === "open-recharge") openRechargeModal();
      else if (act === "back-to-packs") openRechargeModal(null);
      else if (act === "open-tasks") openTasksModal();
      else if (act === "open-signup") openSignUpModal();
      else if (act === "open-withdraw") openWithdrawModal();
      else if (act === "open-wheel") openLuckyWheelModal();
      else if (act === "create-room") openCreateRoomModal();
      else if (act === "close-overlay") closeOverlay();
      else if (act === "end-call") endVideoCall();
      else if (act === "send-heart") triggerHeartFX();
      else if (act === "apply-next-card" && ui.activeOverlay?.type === "call") {
        const h = Store.getHost(ui.activeOverlay.hostId);
        if (Store.useCallCard(h?.name || "host")) {
          ui.activeOverlay.cardSecLeft = 60;
          ui.activeOverlay.usedAnyCard = true;
          if ($("#cardPromptSlot")) $("#cardPromptSlot").innerHTML = "";
          updateCallTimerPill();
          toast(`Applied next 60s Free Card (${Store.data.callCards} left)`);
        }
      } else if (act === "reset-discover") {
        ui.discoverTab = "Popular";
        ui.region = "All";
        ui.search = "";
        if ($("#globalSearch")) $("#globalSearch").value = "";
        renderDiscover();
      } else if (act === "toggle-theme") {
        Store.data.theme = Store.data.theme === "dark" ? "light" : "dark";
        Store.emit();
        if (ui.view === "profile") renderProfile();
      } else if (act === "toggle-translate") {
        Store.data.autoTranslate = !Store.data.autoTranslate;
        Store.emit();
        renderCurrentView();
      } else if (act === "toggle-call-translate") {
        Store.data.autoTranslate = !Store.data.autoTranslate;
        Store.emit();
        if ($("#liveCaptionBox")) $("#liveCaptionBox").style.display = Store.data.autoTranslate ? "" : "none";
        actBtn.classList.toggle("active", Store.data.autoTranslate);
      } else if (act === "toggle-accept-calls") {
        Store.data.hostCenter.acceptingCalls = !Store.data.hostCenter.acceptingCalls;
        Store.emit();
        renderProfile();
      } else if (act === "toggle-mic" && ui.activeOverlay?.type === "call") {
        ui.activeOverlay.micOn = !ui.activeOverlay.micOn;
        actBtn.classList.toggle("off", !ui.activeOverlay.micOn);
        actBtn.textContent = ui.activeOverlay.micOn ? "🎤" : "🔇";
      } else if (act === "toggle-cam" && ui.activeOverlay?.type === "call") {
        ui.activeOverlay.camOn = !ui.activeOverlay.camOn;
        actBtn.classList.toggle("off", !ui.activeOverlay.camOn);
        actBtn.textContent = ui.activeOverlay.camOn ? "📷" : "🚫";
        if ($("#localPipBox")) $("#localPipBox").style.opacity = ui.activeOverlay.camOn ? "1" : "0.28";
      } else if (act === "toggle-party-mic" && ui.activeOverlay?.type === "party") {
        ui.activeOverlay.micOn = !ui.activeOverlay.micOn;
        renderPartyOverlay();
      } else if (act === "next-match-host" && ui.activeOverlay?.type === "call") {
        const others = Store.getVisibleHosts().filter((h) => h.id !== ui.activeOverlay.hostId);
        const pick = others[Math.floor(Math.random() * others.length)];
        if (pick) openVideoCall(pick.id, { fromMatch: true });
      } else if (act === "reset-demo") {
        Store.reset(false);
        toast("Demo state reset (device guard preserved).");
        renderCurrentView();
      }
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "chatForm") {
      e.preventDefault();
      const input = $("#chatInput");
      const val = input?.value.trim();
      if (!val || !ui.activeThreadId) return;
      Store.addMessage(ui.activeThreadId, { from: "me", text: val, time: nowShort() });
      input.value = "";
      renderMessages();
      scheduleHostReply(ui.activeThreadId);
    } else if (e.target.id === "overlayChatForm") {
      e.preventDefault();
      const input = $("#overlayChatInput");
      const val = input?.value.trim();
      if (!val) return;
      appendOverlayChat(Store.data.user.name, val);
      input.value = "";
    } else if (e.target.id === "signUpForm") {
      e.preventDefault();
      const name = $("#suName")?.value.trim();
      const email = $("#suEmail")?.value.trim();
      if (!name || !email) return;
      const result = Store.signUpNewAccount(name, email);
      closeModal();
      renderCurrentView();
      if (result.eligible) {
        toast(`Welcome ${name}! +3 Free Call Cards (60s each) granted.`);
      } else {
        toast(`Account created! Same device detected — 0 Free Call Cards granted.`);
      }
    } else if (e.target.id === "createRoomForm") {
      e.preventDefault();
      const title = $("#roomTitleInput")?.value.trim();
      const tag = $("#roomTagSelect")?.value || "Dating";
      const mode = $("#roomModeSelect")?.value || "video";
      if (!title) return;
      const newRoom = {
        id: "party-custom-" + Date.now(),
        title,
        tag,
        hostId: "ananya",
        members: 1,
        seats: ["me", null, null, null, null],
        speakingIds: [],
        mode,
        bg: "linear-gradient(135deg, #5e2ced 0%, #e03e9b 58%, #ff6b6b 100%)",
        intro: `Hosted by ${Store.data.user.name}`
      };
      Store.data.customRooms.unshift(newRoom);
      Store.emit();
      closeModal();
      openPartyRoom(newRoom.id);
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "globalSearch") {
      ui.search = e.target.value;
      if (ui.view !== "discover") navigate("discover");
      else renderDiscover();
    } else if (e.target.id === "hostRateSlider") {
      Store.data.hostCenter.ratePerMin = Number(e.target.value);
      Store.save();
      const strong = e.target.previousElementSibling?.querySelector("strong");
      if (strong) strong.textContent = `💎 ${e.target.value}`;
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "langSelect") {
      Store.data.translateLang = e.target.value;
      Store.emit();
      toast(`Language: ${e.target.value.toUpperCase()}`);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("#modalRoot").innerHTML) closeModal();
      else if (ui.activeOverlay) closeOverlay();
    }
  });

  Store.subscribe(syncChrome);
  syncChrome();
  renderDiscover();
})();
