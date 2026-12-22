// Hindi and English copy for MAYA's own screens.

export type Language = "hi" | "en";

const hi = {
  nav: { features: "विशेषताएं", apps: "आपकी Apps", signIn: "Sign in करें", theme: "थीम बदलें" },
  hero: {
    label: "आपका काम, आपकी app",
    tagline: "अपना idea बोलिए। MAYA app बना देगी।",
    placeholder: "अपनी app के बारे में बताएं…",
    build: "बनाएं",
    examples: "या यहाँ से शुरू करें",
    ideas: [
      { label: "खर्चे", idea: "मेरे रोज़ के खर्चे लिखने की app, category और महीने के chart के साथ" },
      { label: "दुकान", idea: "मेरी दुकान की app जहाँ ग्राहक सामान देखकर order करें" },
      { label: "Booking", idea: "Appointment booking app जिसमें service, तारीख और समय चुन सकें" },
      { label: "Habits", idea: "मेरी आदतें track करने की app, रोज़ का tick और streak के साथ" },
      { label: "Quiz", idea: "बच्चों के लिए GK quiz game, timer और score के साथ" },
    ],
    voiceSoon: "आवाज़ से बोलना जल्द आ रहा है",
  },
  features: {
    title: "कैसे काम करता है",
    subtitle: "तीन आसान कदम में आपकी app तैयार",
    speak: { title: "बोलो", description: "Hindi में बोलें — खर्चों का हिसाब, दुकान के order, booking या quiz, जो भी चाहिए।" },
    build: { title: "बनाओ", description: "आपकी बात से पूरी app — live URL के साथ। Coding नहीं। English नहीं।" },
    improve: { title: "सुधारो", description: "बातचीत से बदलाव करें। MAYA सिर्फ वही बदलती है जो आपने कहा।" },
  },
  cta: { title: "आज ही शुरू करें", subtitle: "अपनी पहली app बनाएं", button: "Free में app बनाएं" },
  apps: { title: "आपकी Apps", emptyTitle: "अपनी पहली App बनाएं", emptyBody: "बताइए आपको क्या चाहिए — MAYA बना देगी।", newApp: "नई App", open: "खोलें", remove: "हटाएं", confirmRemove: "यह app और उसका data हमेशा के लिए हटेगा:", status: { draft: "Draft", building: "बन रही है", ready: "तैयार", failed: "रुक गई" } },
  footer: { note: "भारत में, हर किसी के लिए बनाया गया।" },
  publish: {"open":"Live app","again":"Update करें","live":"आपकी app live है","copy":"Link copy करें","close":"बंद करें"},
  data: {"title":"Save किया हुआ data","add":"जोड़ें","none":"यह app कोई data save नहीं करती।","empty":"अभी कुछ नहीं आया।","when":"कब","confirm":"यह entry हटाएं?","excel":"Excel में लें","photo":"Photo चुनें"},
  join: { opening: "App खुल रही है", missing: "यह app नहीं मिली", intro: "इस app में अपना खाता खोलने के लिए sign in करें। Password इस app को कभी नहीं मिलता।", consent: "आगे बढ़ने पर इस app के मालिक को आपका नाम और email दिखेगा।", agree: "आगे बढ़ें", waiting: "आपका request भेज दिया है। App के मालिक की मंज़ूरी के बाद यह page फिर खोलें।", removed: "इस app के मालिक ने आपकी पहुँच बंद कर दी है।", back: "App पर वापस जाएं" },
  members: { title: "Members", one: "Member", owner: "आप", askFirst: "जोड़ने से पहले मुझसे पूछें", none: "अभी कोई नहीं जुड़ा। लोग app में Sign in दबाकर जुड़ते हैं।", letIn: "आने दें", refuse: "मना करें", remove: "हटाएं", confirmRemove: "इनकी पहुँच तुरंत बंद हो जाएगी, data बना रहेगा:" },
  live: { manage: "App संभालें", name: "Link का नाम", save: "Save करें", on: "Live है", off: "Live नहीं है", offBody: "अभी यह link किसी के लिए नहीं खुलता। आपका data सुरक्षित है।", start: "Live करें", stop: "बंद करें", confirmStop: "यह app सबके लिए बंद हो जाएगी। Data बना रहेगा। बंद करें?", visitors: "7 दिन में कितनी बार खुली", earlier: "पुराने version", makeLive: "इसे live करें", confirmVersion: "यह version live हो जाएगा और builder में भी यही खुलेगा। आगे बढ़ें?", broken: "आपकी live app में दिक्कत आई", brokenBody: "किसी के लिए app का एक page रुक गया। MAYA इसे ठीक कर सकती है, फिर आप Update करें।", repair: "ठीक करें" },
  alerts: { off: "नई entry पर alert पाएं", on: "Alert चालू हैं", blocked: "Browser settings में notifications की अनुमति दें।", install: "इस browser में alert नहीं आते। iPhone पर पहले MAYA को Home Screen पर जोड़ें।" },
  access: { title: "Private link", body: "यह link जिसके पास है, वह सारा data देख और बदल सकता है। सिर्फ भरोसे के लोगों को दें।", copy: "Private link copy करें", copied: "Copy हो गया", reset: "नया link बनाएं", confirmReset: "पुराना private link सबके लिए बंद हो जाएगा। नया बनाएं?" },
  voice: {"start":"बोलिए","stop":"रोकें","listening":"सुन रही हूँ… बोलिए","nothing":"कुछ सुनाई नहीं दिया।","failed":"समझ नहीं पाई। फिर से बोलें।","blocked":"Microphone की अनुमति दीजिए।"},
  builder: {"you":"आप","maya":"MAYA","compose":"क्या बदलना है, बताइए…","send":"भेजें","stop":"रोकें","planTitle":"आपकी app का plan","appName":"App का नाम","theme":"रंग","approve":"ऐसे बनाएं","building":"बन रही है","planning":"plan बन रहा है","writing":"बना रही है","changing":"बदल रही है","waiting":"अभी कई apps बन रही हैं। आपकी बारी आते ही अपने आप शुरू होगी","backup":"दूसरा तरीका आज़मा रही है","polishing":"जाँच कर रही है","retry":"फिर से कोशिश करें","preview":"Preview","chat":"बातचीत","phone":"Phone","desktop":"Desktop","point":"किसी चीज़ को चुनें","pointing":"app में जिस चीज़ को बदलना है उस पर tap करें","selected":"चुना गया","versions":"पुराने version","restore":"वापस लाएं","fix":"ठीक करें","problem":"इस screen में दिक्कत है।","empty":"आपकी app यहाँ दिखेगी।","missing":"यह app नहीं मिली।","pagesLabel":"Pages","publish":"Publish करें","latest":"नया","back":"पीछे","forward":"आगे","reload":"फिर लोड करें","steps":"कदम पूरे हुए","reviewing":"हर feature जाँच रही है","console":"Console","unavailable":"Preview शुरू नहीं हो पाया। Page reload करें।"},
};

const en: typeof hi = {
  nav: { features: "Features", apps: "Your apps", signIn: "Sign in", theme: "Toggle theme" },
  hero: {
    label: "Your idea. Your app.",
    tagline: "Speak your idea. MAYA builds the app.",
    placeholder: "Describe your app idea…",
    build: "Build",
    examples: "Or start from one of these",
    ideas: [
      { label: "Expenses", idea: "An app to note my daily expenses, with categories and a monthly chart" },
      { label: "Shop", idea: "An app for my shop where customers see products and place orders" },
      { label: "Bookings", idea: "An appointment booking app where people pick a service, date and time" },
      { label: "Habits", idea: "An app to track my habits with a daily tick and streaks" },
      { label: "Quiz", idea: "A general knowledge quiz game for children with a timer and score" },
    ],
    voiceSoon: "Voice input is coming soon",
  },
  features: {
    title: "How it works",
    subtitle: "Your app in three simple steps",
    speak: { title: "Speak", description: "Tell us what you need: expenses, shop orders, bookings or a quiz. In your language." },
    build: { title: "Build", description: "A full app from your words, with a live URL. No coding." },
    improve: { title: "Improve", description: "Ask for changes in conversation. MAYA edits only what you asked." },
  },
  cta: { title: "Start today", subtitle: "Build your first app", button: "Build an app free" },
  apps: { title: "Your apps", emptyTitle: "Create your first app", emptyBody: "Tell us what you need and MAYA builds it.", newApp: "New app", open: "Open", remove: "Delete", confirmRemove: "This permanently deletes the app and its data:", status: { draft: "Draft", building: "Building", ready: "Ready", failed: "Stopped" } },
  footer: { note: "Made in India, for everyone." },
  publish: {"open":"Live app","again":"Update live app","live":"Your app is live","copy":"Copy link","close":"Close"},
  data: {"title":"Saved data","add":"Add","none":"This app does not save any data.","empty":"Nothing yet.","when":"When","confirm":"Delete this entry?","excel":"Download for Excel","photo":"Choose a photo"},
  join: { opening: "Opening the app", missing: "This app was not found", intro: "Sign in to open your account in this app. The app never sees your password.", consent: "If you continue, the owner of this app will see your name and email.", agree: "Continue", waiting: "Your request was sent. Open this page again after the owner lets you in.", removed: "The owner of this app has ended your access.", back: "Back to the app" },
  members: { title: "Members", one: "Member", owner: "You", askFirst: "Ask me before adding someone", none: "Nobody has joined yet. People join by pressing Sign in inside the app.", letIn: "Let in", refuse: "Refuse", remove: "Remove", confirmRemove: "This ends their access at once and keeps their entries:" },
  live: { manage: "Manage", name: "Link name", save: "Save", on: "Live", off: "Not live", offBody: "Nobody can open this link right now. Your data is safe.", start: "Go live", stop: "Take offline", confirmStop: "Nobody will be able to open this app. Its data stays. Take it offline?", visitors: "Times opened in 7 days", earlier: "Earlier versions", makeLive: "Make this live", confirmVersion: "This version goes live and also opens in the builder. Continue?", broken: "Your live app had a problem", brokenBody: "A page stopped working for someone. MAYA can fix it, then you press Update.", repair: "Fix it" },
  alerts: { off: "Get alerts for new entries", on: "Alerts are on", blocked: "Allow notifications in your browser settings.", install: "This browser cannot show alerts. On iPhone, first add MAYA to your Home Screen." },
  access: { title: "Private link", body: "Anyone with this link can see and change all saved data. Share it only with people you trust.", copy: "Copy private link", copied: "Copied", reset: "Make a new link", confirmReset: "The old private link will stop working for everyone. Make a new one?" },
  voice: {"start":"Speak","stop":"Stop recording","listening":"Listening… speak now","nothing":"I did not hear anything.","failed":"I could not hear that. Try again.","blocked":"Allow microphone access to speak."},
  builder: {"you":"You","maya":"MAYA","compose":"Tell MAYA what to change…","send":"Send","stop":"Stop","planTitle":"Plan for your app","appName":"App name","theme":"Colour","approve":"Build this","building":"Building","planning":"Planning","writing":"Building","changing":"Changing","waiting":"Many apps are building right now. Yours will start by itself","backup":"Trying another way","polishing":"Checking and polishing","retry":"Try again","preview":"Preview","chat":"Chat","phone":"Phone","desktop":"Desktop","point":"Point at something","pointing":"Tap the thing in the app you want to change","selected":"Selected","versions":"Earlier versions","restore":"Restore","fix":"Fix it","problem":"This screen has a problem.","empty":"Your app will appear here.","missing":"This app was not found.","pagesLabel":"Pages","publish":"Publish","latest":"Latest","back":"Back","forward":"Forward","reload":"Reload","steps":"steps completed","reviewing":"Checking every feature","console":"Console","unavailable":"The preview could not start. Reload the page."},
};

export const copy: Record<Language, typeof hi> = { hi, en };
