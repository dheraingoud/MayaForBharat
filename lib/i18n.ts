// Hindi and English copy for MAYA's own screens.

export type Language = "hi" | "en";

const hi = {
  nav: { features: "विशेषताएं", apps: "आपकी Apps", signIn: "Sign in करें", theme: "थीम बदलें" },
  hero: {
    label: "आपकी दुकान, आपकी app",
    tagline: "अपना idea बोलिए। MAYA app बना देगी।",
    placeholder: "अपनी app के बारे में बताएं…",
    build: "बनाएं",
    voiceSoon: "आवाज़ से बोलना जल्द आ रहा है",
  },
  features: {
    title: "कैसे काम करता है",
    subtitle: "तीन आसान कदम में आपकी app तैयार",
    speak: { title: "बोलो", description: "Hindi में बोलें — stock tracker चाहिए, order form चाहिए, WhatsApp alert चाहिए।" },
    build: { title: "बनाओ", description: "आपकी बात से पूरी app — live URL के साथ। Coding नहीं। English नहीं।" },
    improve: { title: "सुधारो", description: "बातचीत से बदलाव करें। MAYA सिर्फ वही बदलती है जो आपने कहा।" },
  },
  cta: { title: "आज ही शुरू करें", subtitle: "अपनी पहली app बनाएं", button: "Free में app बनाएं" },
  apps: { title: "आपकी Apps", emptyTitle: "अपनी पहली App बनाएं", emptyBody: "बताइए आपको क्या चाहिए — MAYA बना देगी।", newApp: "नई App", open: "खोलें", remove: "हटाएं", confirmRemove: "यह app और उसका data हमेशा के लिए हटेगा:", status: { draft: "Draft", building: "बन रही है", ready: "तैयार", failed: "रुक गई" } },
  footer: { note: "भारत की दुकानों के लिए बनाया गया।" },
  publish: {"open":"Live app","again":"Update करें","live":"आपकी app live है","copy":"Link copy करें","close":"बंद करें"},
  data: {"title":"Orders और data","add":"जोड़ें","none":"यह app कोई data save नहीं करती।","empty":"अभी कुछ नहीं आया।","when":"कब","confirm":"यह entry हटाएं?"},
  voice: {"start":"बोलिए","stop":"रोकें","listening":"सुन रही हूँ… बोलिए","nothing":"कुछ सुनाई नहीं दिया।","failed":"समझ नहीं पाई। फिर से बोलें।","blocked":"Microphone की अनुमति दीजिए।"},
  builder: {"you":"आप","maya":"MAYA","compose":"क्या बदलना है, बताइए…","send":"भेजें","stop":"रोकें","planTitle":"आपकी app का plan","appName":"App का नाम","theme":"रंग","approve":"ऐसे बनाएं","building":"बन रही है","planning":"plan बन रहा है","writing":"बना रही है","changing":"बदल रही है","backup":"दूसरा तरीका आज़मा रही है","polishing":"जाँच कर रही है","retry":"फिर से कोशिश करें","preview":"Preview","chat":"बातचीत","phone":"Phone","desktop":"Desktop","point":"किसी चीज़ को चुनें","pointing":"app में जिस चीज़ को बदलना है उस पर tap करें","selected":"चुना गया","versions":"पुराने version","restore":"वापस लाएं","fix":"ठीक करें","problem":"इस screen में दिक्कत है।","empty":"आपकी app यहाँ दिखेगी।","missing":"यह app नहीं मिली।","pagesLabel":"Pages","publish":"Publish करें","latest":"नया","back":"पीछे","forward":"आगे","reload":"फिर लोड करें","steps":"कदम पूरे हुए","reviewing":"हर feature जाँच रही है","console":"Console","unavailable":"Preview शुरू नहीं हो पाया। Page reload करें।"},
};

const en: typeof hi = {
  nav: { features: "Features", apps: "Your apps", signIn: "Sign in", theme: "Toggle theme" },
  hero: {
    label: "Your store. Your app.",
    tagline: "Speak your idea. MAYA builds the app.",
    placeholder: "Describe your app idea…",
    build: "Build",
    voiceSoon: "Voice input is coming soon",
  },
  features: {
    title: "How it works",
    subtitle: "Your app in three simple steps",
    speak: { title: "Speak", description: "Tell us what you need: inventory tracker, order form, alerts. In your language." },
    build: { title: "Build", description: "A full app from your words, with a live URL. No coding." },
    improve: { title: "Improve", description: "Ask for changes in conversation. MAYA edits only what you asked." },
  },
  cta: { title: "Start today", subtitle: "Build your first app", button: "Build an app free" },
  apps: { title: "Your apps", emptyTitle: "Create your first app", emptyBody: "Tell us what you need and MAYA builds it.", newApp: "New app", open: "Open", remove: "Delete", confirmRemove: "This permanently deletes the app and its data:", status: { draft: "Draft", building: "Building", ready: "Ready", failed: "Stopped" } },
  footer: { note: "Built for the shops of India." },
  publish: {"open":"Live app","again":"Update live app","live":"Your app is live","copy":"Copy link","close":"Close"},
  data: {"title":"Orders and data","add":"Add","none":"This app does not save any data.","empty":"Nothing yet.","when":"When","confirm":"Delete this entry?"},
  voice: {"start":"Speak","stop":"Stop recording","listening":"Listening… speak now","nothing":"I did not hear anything.","failed":"I could not hear that. Try again.","blocked":"Allow microphone access to speak."},
  builder: {"you":"You","maya":"MAYA","compose":"Tell MAYA what to change…","send":"Send","stop":"Stop","planTitle":"Plan for your app","appName":"App name","theme":"Colour","approve":"Build this","building":"Building","planning":"Planning","writing":"Building","changing":"Changing","backup":"Trying another way","polishing":"Checking and polishing","retry":"Try again","preview":"Preview","chat":"Chat","phone":"Phone","desktop":"Desktop","point":"Point at something","pointing":"Tap the thing in the app you want to change","selected":"Selected","versions":"Earlier versions","restore":"Restore","fix":"Fix it","problem":"This screen has a problem.","empty":"Your app will appear here.","missing":"This app was not found.","pagesLabel":"Pages","publish":"Publish","latest":"Latest","back":"Back","forward":"Forward","reload":"Reload","steps":"steps completed","reviewing":"Checking every feature","console":"Console","unavailable":"The preview could not start. Reload the page."},
};

export const copy: Record<Language, typeof hi> = { hi, en };
