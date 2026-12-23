/* Vibeo Live — Minimal Chamet-inspired data catalog */
(function (global) {
  "use strict";

  const HOSTS = [
    {
      id: "ananya",
      name: "Ananya",
      age: 24,
      gender: "female",
      country: "India",
      city: "Mumbai",
      flag: "IN",
      language: "Hindi / English",
      nativeLang: "hi",
      avatar: "assets/host-ananya.jpg",
      status: "LIVE",
      viewers: 1248,
      ratePerMin: 600,
      verified: true,
      level: 28,
      followers: 48200,
      rating: 4.9,
      distanceKm: 4,
      category: ["Popular", "Nearby"],
      tags: ["Music", "Chill", "Dating"],
      bio: "Midnight coffee chats, acoustic Bollywood songs, and real conversations.",
      greeting: "Hey! Nice to meet you — tell me where you're joining from!",
      greetingNative: "नमस्ते! आपसे मिलकर अच्छा लगा — आप कहाँ से जुड़ रहे हैं?",
      roomTitle: "Chai & Acoustic Vibes",
      pkOpponentId: "camila",
      sampleReplies: [
        { text: "That sounds awesome! What kind of music do you love?", native: "यह सुनने में अच्छा लगा! आपको कौन सा संगीत पसंद है?" },
        { text: "Haha totally agree! Have you ever visited Mumbai?", native: "हाहा बिल्कुल सही! क्या आप कभी मुंबई गए हैं?" },
        { text: "Thanks for chatting — you made my evening!", native: "बात करने के लिए शुक्रिया — आपने मेरी शाम बना दी!" },
        { text: "Tap the video icon whenever you're ready to talk!", native: "जब बात करने का मन हो तो वीडियो आइकन दबा देना!" }
      ]
    },
    {
      id: "camila",
      name: "Camila",
      age: 25,
      gender: "female",
      country: "Brazil",
      city: "Rio",
      flag: "BR",
      language: "Portuguese / English",
      nativeLang: "pt",
      avatar: "assets/host-camila.jpg",
      status: "PK",
      viewers: 2390,
      ratePerMin: 800,
      verified: true,
      level: 34,
      followers: 91400,
      rating: 4.9,
      distanceKm: 14200,
      category: ["Popular"],
      tags: ["PK Battle", "Dance", "Travel"],
      bio: "Sunny cafe mornings, samba playlists, and friendly PK battles.",
      greeting: "Oi! Welcome in — help me win this PK battle!",
      greetingNative: "Oi! Bem-vindo — me ajuda a vencer essa batalha PK!",
      roomTitle: "PK: Rio vs Mumbai",
      pkOpponentId: "ananya",
      sampleReplies: [
        { text: "Rio is super sunny today! Sending warm vibes!", native: "O Rio está super ensolarado hoje! Boas energias!" },
        { text: "OMG thank you so much! You're the sweetest!", native: "Nossa, muito obrigada! Você é um doce!" },
        { text: "Want to learn a fun Portuguese phrase?", native: "Quer aprender uma frase divertida em português?" },
        { text: "Hop on a quick call — let's laugh together!", native: "Entra numa chamada rápida, vamos dar risada!" }
      ]
    },
    {
      id: "jiwoo",
      name: "Jiwoo",
      age: 23,
      gender: "female",
      country: "Korea",
      city: "Seoul",
      flag: "KR",
      language: "Korean / English",
      nativeLang: "ko",
      avatar: "assets/host-jiwoo.jpg",
      status: "LIVE",
      viewers: 1860,
      ratePerMin: 900,
      verified: true,
      level: 31,
      followers: 67800,
      rating: 5.0,
      distanceKm: 5040,
      category: ["Popular", "New"],
      tags: ["Singing", "K-Pop", "ASMR"],
      bio: "Vocal covers from Seoul. Drop a song request or say hi!",
      greeting: "Annyeong! Happy you're here — pick the next song?",
      greetingNative: "안녕! 와줘서 기뻐요 — 다음 노래 골라볼래요?",
      roomTitle: "Seoul Song Requests",
      pkOpponentId: "maya",
      sampleReplies: [
        { text: "I love that song! Let me hum the chorus.", native: "그 노래 좋아해요! 후렴구 들려드릴게요." },
        { text: "Have you tried Korean street food?", native: "한국 길거리 음식 먹어봤어요?" },
        { text: "Such a nice vibe — let's keep chatting!", native: "분위기 정말 좋아요 — 계속 얘기해요!" },
        { text: "Call anytime I'm online!", native: "온라인일 때 언제든 전화해요!" }
      ]
    },
    {
      id: "maya",
      name: "Maya",
      age: 24,
      gender: "female",
      country: "Philippines",
      city: "Manila",
      flag: "PH",
      language: "English / Tagalog",
      nativeLang: "tl",
      avatar: "assets/host-maya.jpg",
      status: "PARTY",
      viewers: 942,
      ratePerMin: 500,
      verified: true,
      level: 22,
      followers: 31500,
      rating: 4.8,
      distanceKm: 4290,
      category: ["Popular", "New"],
      tags: ["Party", "Games", "Karaoke"],
      bio: "Night-owl gamer & karaoke host. Running open mic party rooms.",
      greeting: "Hiii! Hop into an open seat and say hello!",
      greetingNative: "Kumusta! Umupo ka sa seat at bumati!",
      roomTitle: "Midnight Karaoke",
      pkOpponentId: "jiwoo",
      sampleReplies: [
        { text: "Should we spin the Lucky Wheel?", native: "Paikutin ba natin yung Lucky Wheel?" },
        { text: "Manila nights are better with good company!", native: "Mas masaya ang gabi kapag may kasama!" },
        { text: "Thanks for the follow! Grab a mic seat anytime.", native: "Salamat sa follow! Kunin mo yung mic seat!" },
        { text: "What's your top travel bucket-list spot?", native: "Ano ang top travel destination mo?" }
      ]
    },
    {
      id: "mateo",
      name: "Mateo",
      age: 27,
      gender: "male",
      country: "Spain",
      city: "Barcelona",
      flag: "ES",
      language: "Spanish / English",
      nativeLang: "es",
      avatar: "assets/host-mateo.jpg",
      status: "ONLINE",
      viewers: 615,
      ratePerMin: 500,
      verified: true,
      level: 19,
      followers: 24600,
      rating: 4.9,
      distanceKm: 7260,
      category: ["New", "Popular"],
      tags: ["Guitar", "Travel", "Dating"],
      bio: "Acoustic guitarist from Barcelona. Travel talks & music.",
      greeting: "Hola! Ready for a chill guitar chat?",
      greetingNative: "¡Hola! ¿Listo para charlar con guitarra?",
      roomTitle: "Sunset Guitar",
      pkOpponentId: "kabir",
      sampleReplies: [
        { text: "Practicing a new melody — want to hear?", native: "Practicando una melodía — ¿quieres escuchar?" },
        { text: "Barcelona beach evenings are unforgettable.", native: "Las tardes en la playa son inolvidables." },
        { text: "Great energy! Where to next?", native: "¡Buena vibra! ¿A dónde viajas pronto?" },
        { text: "Hit video call whenever you're free!", native: "¡Llama cuando te apetezca!" }
      ]
    },
    {
      id: "elif",
      name: "Elif",
      age: 26,
      gender: "female",
      country: "Turkey",
      city: "Istanbul",
      flag: "TR",
      language: "Turkish / English",
      nativeLang: "tr",
      avatar: "assets/host-elif.jpg",
      status: "LIVE",
      viewers: 1510,
      ratePerMin: 700,
      verified: true,
      level: 27,
      followers: 52300,
      rating: 4.9,
      distanceKm: 4180,
      category: ["Popular"],
      tags: ["Rooftop", "Travel", "Culture"],
      bio: "Golden-hour rooftop streams over the Bosphorus.",
      greeting: "Merhaba! The Istanbul sunset is glowing — say hi!",
      greetingNative: "Merhaba! İstanbul gün batımı parlıyor — merhaba de!",
      roomTitle: "Istanbul Golden Hour",
      pkOpponentId: "chloe",
      sampleReplies: [
        { text: "Ever tried Turkish tea with baklava?", native: "Baklavayla Türk çayı denedin mi?" },
        { text: "Favorite rainy-evening movie?", native: "Yağmurlu akşamların favori filmi ne?" },
        { text: "So easy talking with you across miles!", native: "Seninle konuşmak çok kolay!" },
        { text: "Call me to see the skyline live!", native: "Manzarayı canlı görmek için ara!" }
      ]
    },
    {
      id: "kabir",
      name: "Kabir",
      age: 26,
      gender: "male",
      country: "India",
      city: "Bengaluru",
      flag: "IN",
      language: "English / Hindi",
      nativeLang: "hi",
      avatar: "assets/host-kabir.jpg",
      status: "ONLINE",
      viewers: 488,
      ratePerMin: 400,
      verified: true,
      level: 17,
      followers: 19400,
      rating: 4.8,
      distanceKm: 11,
      category: ["Nearby", "New"],
      tags: ["Coffee", "Tech", "Dating"],
      bio: "Coffee nerd & weekend hiker up for fun chats.",
      greeting: "Hey! Grabbing a cold brew — how's your day?",
      greetingNative: "अरे नमस्ते! कोल्ड ब्रू पी रहा हूँ — दिन कैसा है?",
      roomTitle: "Coffee & Candid Chat",
      pkOpponentId: "mateo",
      sampleReplies: [
        { text: "Beach, mountains, or movies this weekend?", native: "इस वीकेंड बीच, पहाड़ या मूवी?" },
        { text: "Bengaluru weather is perfect today!", native: "आज बेंगलुरु का मौसम बढ़िया है!" },
        { text: "Always down for a quick video chat!", native: "हमेशा वीडियो चैट के लिए तैयार!" },
        { text: "Podcasts or playlists?", native: "पॉडकास्ट या प्लेलिस्ट?" }
      ]
    },
    {
      id: "chloe",
      name: "Chloe",
      age: 24,
      gender: "female",
      country: "France",
      city: "Paris",
      flag: "FR",
      language: "French / English",
      nativeLang: "fr",
      avatar: "assets/host-chloe.jpg",
      status: "LIVE",
      viewers: 1125,
      ratePerMin: 750,
      verified: true,
      level: 25,
      followers: 44900,
      rating: 4.9,
      distanceKm: 6580,
      category: ["Popular", "New"],
      tags: ["Fashion", "Chill", "Dating"],
      bio: "Balcony plants, indie playlists, and Paris evening chats.",
      greeting: "Coucou! How is your day going?",
      greetingNative: "Coucou ! Comment se passe ta journée ?",
      roomTitle: "Paris Balcony Chill",
      pkOpponentId: "elif",
      sampleReplies: [
        { text: "Merci! This chat feels super cozy.", native: "Merci ! C'est super agréable." },
        { text: "Share a favorite indie track with me!", native: "Partage-moi un morceau indie !" },
        { text: "Paris is breezy tonight.", native: "Il fait doux à Paris ce soir." },
        { text: "Want to jump into a quick call?", native: "Un petit appel vidéo ensemble ?" }
      ]
    }
  ];

  const PARTY_ROOMS = [
    {
      id: "party-1",
      title: "Late Night Music & Sparks",
      tag: "Dating",
      hostId: "maya",
      members: 184,
      seats: ["maya", "ananya", "mateo", null, "kabir"],
      speakingIds: ["maya", "mateo"],
      mode: "video",
      bg: "linear-gradient(135deg, #2d1254 0%, #6d28d9 60%, #be185d 100%)",
      intro: "Open mic seats, live chat, and Lucky Wheel spins."
    },
    {
      id: "party-2",
      title: "Global Language Cafe",
      tag: "Chill",
      hostId: "chloe",
      members: 129,
      seats: ["chloe", "jiwoo", "elif", null, null],
      speakingIds: ["chloe"],
      mode: "voice",
      bg: "linear-gradient(135deg, #1b2845 0%, #4338ca 60%, #7c3aed 100%)",
      intro: "Voice-only hangout with live translation captions."
    },
    {
      id: "party-3",
      title: "Mumbai & Rio Fiesta",
      tag: "Music",
      hostId: "camila",
      members: 247,
      seats: ["camila", "ananya", null, "kabir", null],
      speakingIds: ["camila", "ananya"],
      mode: "video",
      bg: "linear-gradient(135deg, #3b0764 0%, #9d174d 58%, #e11d48 100%)",
      intro: "Samba meets Bollywood — grab seat #3 or #5."
    },
    {
      id: "party-4",
      title: "Lucky Wheel Hangout",
      tag: "Games",
      hostId: "jiwoo",
      members: 312,
      seats: ["jiwoo", "maya", "mateo", "elif", null],
      speakingIds: ["jiwoo", "maya"],
      mode: "video",
      bg: "linear-gradient(135deg, #1e1b4b 0%, #6d28d9 58%, #d97706 100%)",
      intro: "Icebreakers and bonus spins with the room."
    }
  ];

  const MOMENTS = [
    {
      id: "m1",
      hostId: "ananya",
      image: "assets/host-ananya.jpg",
      caption: "Fairy lights on, playlist queued — who's joining tonight?",
      time: "14m ago",
      likes: 418,
      comments: [
        { author: "Kabir", text: "Save a seat for me!" },
        { author: "Mateo", text: "Love the lighting." }
      ],
      location: "Mumbai"
    },
    {
      id: "m2",
      hostId: "camila",
      image: "assets/host-camila.jpg",
      caption: "Iced latte before going live for the Rio vs Mumbai PK Battle!",
      time: "42m ago",
      likes: 892,
      comments: [
        { author: "Maya", text: "Team Camila ready!" }
      ],
      location: "Rio de Janeiro"
    },
    {
      id: "m3",
      hostId: "elif",
      image: "assets/host-elif.jpg",
      caption: "Softest golden hour over the Bosphorus. Going live in 10 mins.",
      time: "1h ago",
      likes: 635,
      comments: [
        { author: "Ananya", text: "Magical view!" }
      ],
      location: "Istanbul"
    },
    {
      id: "m4",
      hostId: "jiwoo",
      image: "assets/host-jiwoo.jpg",
      caption: "New pastel studio ready. Drop your favorite comfort song!",
      time: "3h ago",
      likes: 1204,
      comments: [
        { author: "Mateo", text: "Acoustic covers please!" }
      ],
      location: "Seoul"
    }
  ];

  /* Authentic Chamet-style gift catalog (tiered names, icons & Diamond pricing) */
  const GIFTS = [
    { id: "rose", name: "Rose", emoji: "🌹", cost: 1, beans: 6, tier: "basic", effect: "float" },
    { id: "lollipop", name: "Lollipop", emoji: "🍭", cost: 5, beans: 30, tier: "basic", effect: "float" },
    { id: "kiss", name: "Kiss", emoji: "💋", cost: 10, beans: 60, tier: "basic", effect: "burst" },
    { id: "heart", name: "Love Heart", emoji: "💖", cost: 19, beans: 114, tier: "basic", effect: "burst" },
    { id: "teddy", name: "Teddy Bear", emoji: "🧸", cost: 50, beans: 300, tier: "mid", effect: "burst" },
    { id: "fireworks", name: "Fireworks", emoji: "🎆", cost: 99, beans: 594, tier: "mid", effect: "banner" },
    { id: "perfume", name: "Perfume", emoji: "💐", cost: 129, beans: 774, tier: "mid", effect: "banner" },
    { id: "ring", name: "Diamond Ring", emoji: "💍", cost: 199, beans: 1194, tier: "mid", effect: "banner" },
    { id: "crown", name: "Royal Crown", emoji: "👑", cost: 499, beans: 2994, tier: "lux", effect: "banner" },
    { id: "rocket", name: "Rocket", emoji: "🚀", cost: 999, beans: 599, tier: "lux", effect: "mega" },
    { id: "car", name: "Sports Car", emoji: "🏎️", cost: 2999, beans: 18000, tier: "lux", effect: "mega" },
    { id: "yacht", name: "Luxury Yacht", emoji: "🛥️", cost: 6999, beans: 42000, tier: "lux", effect: "mega" },
    { id: "castle", name: "Dream Castle", emoji: "🏰", cost: 15000, beans: 90000, tier: "lux", effect: "mega" }
  ];

  /* Limited daily tasks that reward 1 Free Call Card (60s) each */
  const DAILY_TASKS = [
    {
      id: "checkin",
      title: "Daily Check-In",
      desc: "Open Vibeo today and claim your card",
      target: 1,
      rewardCards: 1,
      icon: "📅",
      limitLabel: "1/day"
    },
    {
      id: "message_host",
      title: "Send 1 Message",
      desc: "Start a chat with any verified host",
      target: 1,
      rewardCards: 1,
      icon: "💬",
      limitLabel: "1/day"
    },
    {
      id: "watch_live",
      title: "Watch Live / PK",
      desc: "Stay in a live or PK room for 10s",
      target: 1,
      rewardCards: 1,
      icon: "📺",
      limitLabel: "1/day"
    },
    {
      id: "follow_two",
      title: "Follow 2 Hosts",
      desc: "Follow 2 new hosts today",
      target: 2,
      rewardCards: 1,
      icon: "⭐",
      limitLabel: "1/day"
    }
  ];

  const RECHARGE_PACKS = [
    { id: "p1", diamonds: 500, bonus: 50, priceUsd: 0.99, priceInr: 85, tag: "Starter" },
    { id: "p2", diamonds: 1800, bonus: 250, priceUsd: 2.99, priceInr: 249, tag: "Popular" },
    { id: "p3", diamonds: 4200, bonus: 800, priceUsd: 6.99, priceInr: 579, tag: "Best Value", featured: true },
    { id: "p4", diamonds: 9800, bonus: 2200, priceUsd: 14.99, priceInr: 1249, tag: "Hot" },
    { id: "p5", diamonds: 24000, bonus: 6500, priceUsd: 34.99, priceInr: 2899, tag: "VIP" },
    { id: "p6", diamonds: 60000, bonus: 20000, priceUsd: 79.99, priceInr: 6599, tag: "Mega" }
  ];

  const PAYMENT_METHODS = [
    { id: "upi", name: "UPI", sub: "GPay, PhonePe, Paytm", icon: "⚡" },
    { id: "card", name: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay", icon: "💳" },
    { id: "play", name: "Google Play", sub: "One-tap app billing", icon: "▶️" },
    { id: "netbank", name: "Net Banking", sub: "HDFC, ICICI, SBI, Axis", icon: "🏦" },
    { id: "paypal", name: "PayPal / Wallet", sub: "Express international", icon: "🌐" }
  ];

  const WHEEL_PRIZES = [
    { label: "+50 💎", type: "diamonds", value: 50, color: "#7b3fe4" },
    { label: "+1 Card", type: "card", value: 1, color: "#16c97f" },
    { label: "+150 💎", type: "diamonds", value: 150, color: "#e03e9b" },
    { label: "+500 Beans", type: "beans", value: 500, color: "#f59e0b" },
    { label: "+1 Rose", type: "gift", value: "rose", color: "#5e2ced" },
    { label: "VIP 1d", type: "vip", value: 1, color: "#ff6b6b" }
  ];

  const REGIONS = ["All", "India", "Brazil", "Korea", "Philippines", "Turkey", "Spain", "France"];

  const LIVE_COMMENTS = [
    "Hi from Delhi! Nice vibe!",
    "Great lighting tonight",
    "Song request please!",
    "Just followed!",
    "Anyone from Random Match?",
    "Auto-translate is super handy"
  ];

  const BEAUTY_FILTERS = [
    { id: "natural", label: "Natural", css: "none" },
    { id: "glow", label: "Glow", css: "brightness(1.08) contrast(1.04) saturate(1.12)" },
    { id: "soft", label: "Soft", css: "brightness(1.1) contrast(0.95) saturate(1.05)" },
    { id: "warm", label: "Warm", css: "sepia(0.18) brightness(1.06) saturate(1.18)" },
    { id: "noir", label: "B&W", css: "grayscale(1) contrast(1.12)" }
  ];

  const LANGUAGES = [
    { code: "en", label: "English" },
    { code: "hi", label: "Hindi" },
    { code: "es", label: "Spanish" },
    { code: "pt", label: "Portuguese" },
    { code: "fr", label: "French" },
    { code: "tr", label: "Turkish" },
    { code: "ko", label: "Korean" }
  ];

  global.VIBEO_DATA = {
    HOSTS,
    PARTY_ROOMS,
    MOMENTS,
    GIFTS,
    DAILY_TASKS,
    RECHARGE_PACKS,
    PAYMENT_METHODS,
    WHEEL_PRIZES,
    REGIONS,
    LIVE_COMMENTS,
    BEAUTY_FILTERS,
    LANGUAGES
  };
})(window);
