let context;
let oscillator;
let gain;
export async function startRoomTone() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass || oscillator) return;
  context = new AudioContextClass();
  oscillator = context.createOscillator();
  gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = 48;
  gain.gain.value = 0.008;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  if (context.state === 'suspended') await context.resume();
}
export async function stopRoomTone() {
  if (!context) return;
  const oldContext = context;
  try { oscillator?.stop(); } catch {}
  oscillator = undefined;
  gain = undefined;
  context = undefined;
  await oldContext.close();
}
