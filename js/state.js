/* Vibeo Live — State, Device Fingerprint Guard, Free 60s Call Cards & Daily Tasks */
(function (global) {
  "use strict";

  const STORAGE_KEY = "vibeo_live_state_v2";
  const DEVICE_REG_KEY = "vibeo_device_registry_v1";
  const DEVICE_COOKIE = "vibeo_dev_bonus_claimed";
  const DAILY_CARD_CAP = 4;

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  /* Deterministic hash (djb2) */
  function hashStr(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    }
    return "DEV-" + h.toString(16).toUpperCase().padStart(8, "0");
  }

  function readCookie(name) {
    const parts = (document.cookie || "").split(";");
    for (const part of parts) {
      const [k, v] = part.trim().split("=");
      if (k === name) return decodeURIComponent(v || "");
    }
    return "";
  }

  function writeCookie(name, value, days = 365) {
    const maxAge = days * 86400;
    document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
  }

  function computeDeviceId() {
    const parts = [
      navigator.userAgent || "",
      navigator.language || "",
      navigator.platform || "",
      navigator.hardwareConcurrency || "",
      screen.width || 0,
      screen.height || 0,
      screen.colorDepth || 0,
      window.devicePixelRatio || 1,
      (Intl.DateTimeFormat().resolvedOptions().timeZone) || ""
    ];
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 180;
      canvas.height = 36;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.font = "14px Arial";
        ctx.fillStyle = "#7b3fe4";
        ctx.fillRect(0, 0, 60, 14);
        ctx.fillStyle = "#161124";
        ctx.fillText("VibeoFP-v1", 4, 4);
        parts.push(canvas.toDataURL().slice(-64));
      }
    } catch (_) {
      /* ignore canvas restrictions */
    }
    return hashStr(parts.join("|"));
  }

  function loadDeviceRegistry() {
    try {
      const raw = global.localStorage.getItem(DEVICE_REG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.claimedDeviceIds)) return parsed;
      }
    } catch (_) {
      /* ignore */
    }
    return {
      claimedDeviceIds: [],
      accountsCreated: []
    };
  }

  function saveDeviceRegistry(reg) {
    try {
      global.localStorage.setItem(DEVICE_REG_KEY, JSON.stringify(reg));
    } catch (_) {
      /* ignore */
    }
  }

  function freshDailyTasks() {
    return {
      date: todayKey(),
      progress: {
        checkin: 1,
        message_host: 0,
        watch_live: 0,
        follow_two: 0
      },
      claimed: {},
      claimedCount: 0
    };
  }

  function buildInitialState(deviceId, gotSignupBonus) {
    const messages = {
      ananya: [
        {
          id: "msg-a1",
          from: "them",
          text: "Hey! Nice to meet you — tell me where you're joining from!",
          native: "नमस्ते! आपसे मिलकर अच्छा लगा — आप कहाँ से जुड़ रहे हैं?",
          time: "10:12 AM"
        },
        {
          id: "msg-a2",
          from: "me",
          text: "Hi Ananya! Just joined Vibeo!",
          time: "10:14 AM"
        }
      ],
      camila: [
        {
          id: "msg-c1",
          from: "them",
          text: "Oi! Welcome in — help me win this PK battle!",
          native: "Oi! Bem-vindo — me ajuda a vencer essa batalha PK!",
          time: "09:40 AM"
        }
      ],
      jiwoo: [
        {
          id: "msg-j1",
          from: "them",
          text: "Annyeong! Pick the next song for me?",
          native: "안녕! 다음 노래 골라볼래요?",
          time: "Yesterday"
        }
      ]
    };

    return {
      signedUp: true,
      deviceId,
      deviceBonusReceived: gotSignupBonus,
      user: {
        name: "Aarav",
        handle: "aarav@demo.app",
        id: "8842109",
        level: 12,
        vip: false,
        vipDays: 0,
        country: "India",
        bio: "Exploring global chats, music rooms, and spontaneous video calls."
      },
      diamonds: 1200,
      beans: 38400,
      callCards: gotSignupBonus ? 3 : 0,
      cardDurationSec: 60,
      dailyTasks: freshDailyTasks(),
      theme: "light",
      autoTranslate: true,
      translateLang: "en",
      beautyFilter: "glow",
      followedHostIds: ["ananya", "camila"],
      blockedHostIds: [],
      likedMomentIds: ["m2"],
      unreadByHost: {
        camila: 1
      },
      messages,
      callLogs: [
        { id: "c1", hostId: "ananya", durationSec: 60, cost: 0, usedCard: true, when: "Today, 9:58 AM" }
      ],
      transactions: [
        ...(gotSignupBonus
          ? [{ id: "t0", type: "card", title: "New User Sign-Up Bonus (3 × 60s)", amount: 3, unit: "Cards", when: "Just now" }]
          : []),
        { id: "t1", type: "topup", title: "Starter Diamonds", amount: 1200, unit: "💎", when: "Today" },
        { id: "t2", type: "earn", title: "Host Call Earnings (Demo)", amount: 38400, unit: "Beans", when: "This week" }
      ],
      hostCenter: {
        acceptingCalls: true,
        ratePerMin: 600,
        todayMinutes: 48,
        todayCalls: 9,
        agency: "StarLight Global Agency",
        walletLinked: true
      },
      customRooms: [],
      giftInventory: {
        rose: 1
      }
    };
  }

  const DEVICE_ID = computeDeviceId();
  const REG = loadDeviceRegistry();

  function hasDeviceClaimedBonus() {
    return REG.claimedDeviceIds.includes(DEVICE_ID) || readCookie(DEVICE_COOKIE) === DEVICE_ID;
  }

  function markDeviceClaimed(accountName, accountHandle) {
    if (!REG.claimedDeviceIds.includes(DEVICE_ID)) {
      REG.claimedDeviceIds.push(DEVICE_ID);
    }
    REG.accountsCreated.unshift({
      name: accountName,
      handle: accountHandle,
      at: new Date().toLocaleString()
    });
    REG.accountsCreated = REG.accountsCreated.slice(0, 10);
    saveDeviceRegistry(REG);
    writeCookie(DEVICE_COOKIE, DEVICE_ID, 365);
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = buildInitialState(DEVICE_ID, Boolean(parsed.deviceBonusReceived));
        const merged = {
          ...base,
          ...parsed,
          deviceId: DEVICE_ID,
          user: { ...base.user, ...(parsed.user || {}) },
          hostCenter: { ...base.hostCenter, ...(parsed.hostCenter || {}) },
          unreadByHost: { ...base.unreadByHost, ...(parsed.unreadByHost || {}) },
          messages: { ...base.messages, ...(parsed.messages || {}) },
          giftInventory: { ...base.giftInventory, ...(parsed.giftInventory || {}) }
        };
        if (!merged.dailyTasks || merged.dailyTasks.date !== todayKey()) {
          merged.dailyTasks = freshDailyTasks();
        }
        return merged;
      }
    } catch (_) {
      /* fallback */
    }
    const eligible = !hasDeviceClaimedBonus();
    if (eligible) {
      markDeviceClaimed("Aarav", "aarav@demo.app");
    }
    return buildInitialState(DEVICE_ID, eligible);
  }

  const State = {
    DEVICE_ID,
    DAILY_CARD_CAP,
    data: loadState(),
    listeners: new Set(),

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (_) {
        /* ignore */
      }
    },

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    },

    emit() {
      this.save();
      this.listeners.forEach((fn) => fn(this.data));
    },

    getRegistry() {
      return REG;
    },

    hasDeviceClaimed() {
      return hasDeviceClaimedBonus();
    },

    /* Create/switch account enforcing same-device Free Call Card limit */
    signUpNewAccount(name, handle) {
      const cleanName = (name || "Guest").trim().slice(0, 28);
      const cleanHandle = (handle || "user@demo.app").trim().slice(0, 48);
      const eligible = !hasDeviceClaimedBonus();

      if (eligible) {
        markDeviceClaimed(cleanName, cleanHandle);
      } else {
        REG.accountsCreated.unshift({
          name: cleanName,
          handle: cleanHandle,
          bonusBlocked: true,
          at: new Date().toLocaleString()
        });
        REG.accountsCreated = REG.accountsCreated.slice(0, 10);
        saveDeviceRegistry(REG);
      }

      const next = buildInitialState(DEVICE_ID, eligible);
      next.user.name = cleanName;
      next.user.handle = cleanHandle;
      next.user.id = String(Math.floor(1000000 + Math.random() * 8999999));
      next.diamonds = 0;
      next.beans = 0;
      next.callCards = eligible ? 3 : 0;
      next.followedHostIds = [];
      next.callLogs = [];
      next.transactions = eligible
        ? [{ id: "tx-su-" + Date.now(), type: "card", title: "Sign-Up Bonus: 3 Free Call Cards (60s)", amount: 3, unit: "Cards", when: "Just now" }]
        : [{ id: "tx-su-" + Date.now(), type: "warn", title: "Sign-Up Bonus Skipped (Same Device)", amount: 0, unit: "Cards", when: "Just now" }];
      this.data = next;
      this.emit();
      return { eligible, cardsGranted: next.callCards };
    },

    reset(clearDevice = false) {
      if (clearDevice) {
        REG.claimedDeviceIds = [];
        REG.accountsCreated = [];
        saveDeviceRegistry(REG);
        writeCookie(DEVICE_COOKIE, "", -1);
      }
      const eligible = !hasDeviceClaimedBonus();
      if (eligible) markDeviceClaimed("Aarav", "aarav@demo.app");
      this.data = buildInitialState(DEVICE_ID, eligible);
      this.emit();
    },

    /* Daily Tasks */
    ensureTodayTasks() {
      if (!this.data.dailyTasks || this.data.dailyTasks.date !== todayKey()) {
        this.data.dailyTasks = freshDailyTasks();
      }
      return this.data.dailyTasks;
    },

    incrementTask(taskId, amount = 1) {
      const dt = this.ensureTodayTasks();
      const def = global.VIBEO_DATA.DAILY_TASKS.find((t) => t.id === taskId);
      if (!def || dt.claimed[taskId]) return false;
      const prev = dt.progress[taskId] || 0;
      const next = Math.min(def.target, prev + amount);
      if (next !== prev) {
        dt.progress[taskId] = next;
        this.emit();
        return next >= def.target;
      }
      return false;
    },

    claimTask(taskId) {
      const dt = this.ensureTodayTasks();
      const def = global.VIBEO_DATA.DAILY_TASKS.find((t) => t.id === taskId);
      if (!def) return { ok: false, reason: "Task not found." };
      if (dt.claimed[taskId]) return { ok: false, reason: "Already claimed today." };
      if (dt.claimedCount >= DAILY_CARD_CAP) return { ok: false, reason: "Daily free card limit reached." };
      if ((dt.progress[taskId] || 0) < def.target) return { ok: false, reason: "Finish the task first." };

      dt.claimed[taskId] = true;
      dt.claimedCount += 1;
      this.data.callCards += def.rewardCards;
      this.addTransaction("card", `Task Reward: ${def.title} (+1 × 60s Card)`, def.rewardCards, "Cards");
      this.emit();
      return { ok: true, reward: def.rewardCards };
    },

    claimableTasksCount() {
      const dt = this.ensureTodayTasks();
      return global.VIBEO_DATA.DAILY_TASKS.filter(
        (t) => !dt.claimed[t.id] && (dt.progress[t.id] || 0) >= t.target
      ).length;
    },

    useCallCard(hostName) {
      if (this.data.callCards <= 0) return false;
      this.data.callCards -= 1;
      this.addTransaction("card", `Used 60s Free Call Card (${hostName})`, -1, "Cards");
      this.emit();
      return true;
    },

    addCallCards(count, title) {
      this.data.callCards += count;
      if (title) this.addTransaction("card", title, count, "Cards");
      this.emit();
    },

    getHost(id) {
      return global.VIBEO_DATA.HOSTS.find((h) => h.id === id);
    },

    getVisibleHosts() {
      return global.VIBEO_DATA.HOSTS.filter((h) => !this.data.blockedHostIds.includes(h.id));
    },

    getAllRooms() {
      return [...this.data.customRooms, ...global.VIBEO_DATA.PARTY_ROOMS];
    },

    isFollowing(hostId) {
      return this.data.followedHostIds.includes(hostId);
    },

    toggleFollow(hostId) {
      const idx = this.data.followedHostIds.indexOf(hostId);
      if (idx >= 0) {
        this.data.followedHostIds.splice(idx, 1);
      } else {
        this.data.followedHostIds.push(hostId);
        this.incrementTask("follow_two", 1);
      }
      this.emit();
      return idx < 0;
    },

    blockHost(hostId) {
      if (!this.data.blockedHostIds.includes(hostId)) this.data.blockedHostIds.push(hostId);
      this.data.followedHostIds = this.data.followedHostIds.filter((id) => id !== hostId);
      this.emit();
    },

    toggleLikeMoment(momentId) {
      const idx = this.data.likedMomentIds.indexOf(momentId);
      if (idx >= 0) this.data.likedMomentIds.splice(idx, 1);
      else this.data.likedMomentIds.push(momentId);
      this.emit();
      return idx < 0;
    },

    addTransaction(type, title, amount, unit) {
      this.data.transactions.unshift({
        id: "tx-" + Date.now() + Math.floor(Math.random() * 1000),
        type,
        title,
        amount,
        unit,
        when: "Just now"
      });
      this.data.transactions = this.data.transactions.slice(0, 30);
    },

    spendDiamonds(amount, title) {
      if (this.data.diamonds < amount) return false;
      this.data.diamonds -= amount;
      if (title) this.addTransaction("spend", title, -amount, "💎");
      this.emit();
      return true;
    },

    addDiamonds(amount, title) {
      this.data.diamonds += amount;
      if (title) this.addTransaction("topup", title, amount, "💎");
      this.emit();
    },

    addBeans(amount, title) {
      this.data.beans += amount;
      if (title) this.addTransaction("earn", title, amount, "Beans");
      this.emit();
    },

    addMessage(hostId, message) {
      if (!this.data.messages[hostId]) this.data.messages[hostId] = [];
      this.data.messages[hostId].push({
        id: "m-" + Date.now() + "-" + Math.floor(Math.random() * 999),
        ...message
      });
      if (message.from === "me") {
        this.incrementTask("message_host", 1);
      }
      this.emit();
    },

    markRead(hostId) {
      if (this.data.unreadByHost[hostId]) {
        delete this.data.unreadByHost[hostId];
        this.emit();
      }
    },

    totalUnread() {
      return Object.values(this.data.unreadByHost).reduce((sum, n) => sum + (n || 0), 0);
    },

    getTotalFollowing() {
      return this.data.followedHostIds.length;
    }
  };

  global.VibeoState = State;
})(window);
