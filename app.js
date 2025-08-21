/* Shared app JS for voice recognition, navigation, and simple local inbox store */
const VOICE = {
  recognition: null,
  listeningFor: null, // "nav" or "input" or "compose"
  synth: window.speechSynthesis,
  voices: []
};

function speak(text, cb){
  if(!VOICE.synth) return console.warn("No speechSynthesis");
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  u.onend = () => cb && cb();
  u.onerror = () => cb && cb();
  // choose a voice if loaded
  if(VOICE.voices.length) u.voice = VOICE.voices[0];
  VOICE.synth.cancel();
  VOICE.synth.speak(u);
}

function initVoices(){
  VOICE.voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')) || [];
}
window.speechSynthesis.onvoiceschanged = initVoices;
initVoices();

/* Initialize SpeechRecognition with cross-browser fallback */
function createRecognition(){
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SpeechRecognition) return null;
  const r = new SpeechRecognition();
  r.lang = 'en-IN';
  r.interimResults = false;
  r.maxAlternatives = 1;
  return r;
}
VOICE.recognition = createRecognition();

/* Start listening for a purpose. type: "nav" | "input" | "compose" */
function startListening(type = 'nav'){
  if(!VOICE.recognition){
    speak("Speech recognition is not supported in this browser. Please use Chrome on desktop or a supported browser.", null);
    return;
  }
  VOICE.listeningFor = type;
  VOICE.recognition.onresult = (e) => {
    const t = e.results[0][0].transcript.trim();
    handleSpokenText(t, type);
  };
  VOICE.recognition.onend = () => {
    // leave state for clicking again
  };
  VOICE.recognition.onerror = (err) => {
    console.error(err);
    speak("Sorry, I couldn't hear you. Please try again.");
  };
  speak("Listening. Please speak now.", () => {
    try { VOICE.recognition.start(); } catch(e){ console.warn(e); }
  });
}

/* Basic command mapping for navigation and actions */
function handleSpokenText(text, type){
  const lower = text.toLowerCase();
  console.log("Heard:", lower);
  if(type === 'nav'){
    if(/inbox|open inbox|go to inbox/.test(lower)){
      speak("Opening Inbox", ()=> location.href = "inbox.html");
    } else if(/compose|new mail|write mail/.test(lower)){
      speak("Opening Compose", ()=> location.href = "compose.html");
    } else if(/home|dashboard/.test(lower)){
      speak("Opening Home", ()=> location.href = "index.html");
    } else if(/login|sign in/.test(lower)){
      speak("Opening Login", ()=> location.href = "login.html");
    } else if(/sign up|signup|register/.test(lower)){
      speak("Opening Signup", ()=> location.href = "signup.html");
    } else if(/settings|setting/.test(lower)){
      speak("Opening Settings", ()=> location.href = "settings.html");
    } else if(/help|assist|support/.test(lower)){
      speak("Opening Help", ()=> location.href = "help.html");
    } else if(/logout|log out|sign out/.test(lower)){
      speak("Logging out", ()=> location.href = "logout.html");
    } else {
      speak("I did not understand. Try saying Inbox, Compose, Login, Signup, Settings, Help, or Logout.");
    }
  } else if(type === 'compose'){
    // pass to compose page handler if present
    if(window.handleComposeVoice) {
      window.handleComposeVoice(lower);
    } else {
      speak("Compose handler not found.");
    }
  } else if(type === 'input'){
    // generic input - attempt to find focused field
    const active = document.activeElement;
    if(active && active.classList.contains('input-like')){
      active.textContent = text;
      speak("Input recorded.");
    } else {
      speak("No input field selected. You can say Compose to start composing an email.");
    }
  }
}

/* Simple local inbox store (localStorage) */
const INBOX_KEY = "vd_inbox_msgs";
function loadInbox(){
  try {
    return JSON.parse(localStorage.getItem(INBOX_KEY) || "[]");
  } catch(e){ return []; }
}
function saveInbox(arr){
  localStorage.setItem(INBOX_KEY, JSON.stringify(arr));
}
function addToInbox(msg){
  const arr = loadInbox();
  arr.unshift(msg);
  saveInbox(arr);
}

/* Utility: read top N messages out loud */
function readTopInbox(n=3){
  const arr = loadInbox();
  if(!arr.length){ speak("Your inbox is empty."); return; }
  let text = `You have ${arr.length} messages. Reading the latest ${Math.min(n,arr.length)}. `;
  for(let i=0;i<Math.min(n,arr.length);i++){
    const m=arr[i];
    text += `Message ${i+1}, from ${m.to}. Subject ${m.subject}. Body ${m.body}. `;
  }
  speak(text);
}

/* small helpers for pages */
function attachMicButton(buttonId, type){
  const btn = document.getElementById(buttonId);
  if(!btn) return;
  btn.onclick = () => startListening(type);
}

/* on page ready attach common actions */
document.addEventListener('DOMContentLoaded', () => {
  attachMicButton('global-mic','nav');
  const composeMic = document.getElementById('compose-mic');
  if(composeMic) attachMicButton('compose-mic','compose');
  const navMic = document.getElementById('nav-mic');
  if(navMic) attachMicButton('nav-mic','nav');
});
