const welcomeScreen = document.getElementById("welcomeScreen");
const invitationScreen = document.getElementById("invitationScreen");
const openButton = document.getElementById("openInvitation");
const dustCanvas = document.getElementById("fairyDust");
const ctx = dustCanvas.getContext("2d");
const soundToggle = document.getElementById("soundToggle");

let particles = [];
let audioContext = null;
let musicTimer = null;
let musicOn = false;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  dustCanvas.width = Math.floor(window.innerWidth * ratio);
  dustCanvas.height = Math.floor(window.innerHeight * ratio);
  dustCanvas.style.width = `${window.innerWidth}px`;
  dustCanvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function makeParticle(x = Math.random() * window.innerWidth, y = Math.random() * window.innerHeight) {
  return {
    x, y,
    r: Math.random() * 2.1 + .5,
    vx: (Math.random() - .5) * .28,
    vy: -Math.random() * .42 - .08,
    life: Math.random() * 130 + 70,
    maxLife: 200,
    phase: Math.random() * Math.PI * 2
  };
}
for (let i = 0; i < 75; i++) particles.push(makeParticle());

function animateDust() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles.forEach((p, index) => {
    p.x += p.vx + Math.sin(p.phase) * .12;
    p.y += p.vy;
    p.phase += .018;
    p.life--;
    const alpha = Math.min(1, p.life / 35) * .72;
    ctx.beginPath();
    ctx.fillStyle = `rgba(245, 255, 181, ${alpha})`;
    ctx.shadowBlur = 12;
    ctx.shadowColor = "rgba(245,255,181,.9)";
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    if (p.life <= 0 || p.y < -10) particles[index] = makeParticle();
  });
  requestAnimationFrame(animateDust);
}
animateDust();

function burst(x, y, amount = 28) {
  for (let i = 0; i < amount; i++) {
    const p = makeParticle(x, y);
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 2.1 + .4;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.life = 45 + Math.random() * 35;
    particles.push(p);
  }
  if (particles.length > 240) particles.splice(0, particles.length - 240);
}

openButton.addEventListener("click", () => {
  const rect = openButton.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 55);
  welcomeScreen.classList.add("leaving");
  window.setTimeout(() => {
    welcomeScreen.hidden = true;
    invitationScreen.hidden = false;
    burst(window.innerWidth / 2, window.innerHeight / 2, 85);
  }, 420);
  startMusic();
});

window.addEventListener("pointermove", (event) => {
  if (Math.random() > .72) burst(event.clientX, event.clientY, 2);
}, { passive: true });

/* Música ambiental original y ligera: pequeñas notas sintetizadas.
   Los navegadores permiten iniciarla después de tocar el botón. */
function playNote(frequency, startTime, duration, volume = 0.035) {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  osc.type = "sine";
  osc.frequency.setValueAtTime(frequency, startTime);
  filter.type = "lowpass";
  filter.frequency.value = 1800;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + .12);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + .05);
}

const melody = [659.25, 783.99, 987.77, 783.99, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 659.25];
function scheduleMusic() {
  if (!musicOn || !audioContext) return;
  const now = audioContext.currentTime + .05;
  melody.forEach((note, i) => {
    playNote(note, now + i * .58, 1.15, .022);
    if (i % 3 === 0) playNote(note / 2, now + i * .58, 1.45, .012);
  });
  musicTimer = window.setTimeout(scheduleMusic, melody.length * 580);
}
async function startMusic() {
  if (musicOn) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    musicOn = true;
    soundToggle.setAttribute("aria-pressed", "true");
    soundToggle.querySelector(".sound-label").textContent = "Pausar música";
    scheduleMusic();
  } catch (error) {
    soundToggle.querySelector(".sound-label").textContent = "Audio no disponible";
  }
}
function stopMusic() {
  musicOn = false;
  window.clearTimeout(musicTimer);
  if (audioContext) audioContext.suspend();
  soundToggle.setAttribute("aria-pressed", "false");
  soundToggle.querySelector(".sound-label").textContent = "Activar música";
}
soundToggle.addEventListener("click", () => musicOn ? stopMusic() : startMusic());
