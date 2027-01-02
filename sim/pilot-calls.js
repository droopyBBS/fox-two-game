// Radio calls the pilot makes without being asked ("Magnum" as a HARM leaves): whoever makes it happen
// adds the call's name (config/radio.js) and audio/radio-session.js takes it and says it. No graphics code.
let waiting = [];

export const pilotCalls = {
  add(id) { waiting.push(id); },
  // The calls added since last asked, and forgets them.
  take() { const out = waiting; waiting = []; return out; },
};
