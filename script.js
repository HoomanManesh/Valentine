/* =========================================================
   Grab elements we need from the DOM (by their IDs)
   ========================================================= */
const body = document.body;

const intro = document.getElementById("intro");       // fullscreen overlay container
const introImg = document.getElementById("introImg"); // image inside overlay
const finalImg = document.getElementById("finalImg"); // centered image on the page

const qa = document.getElementById("qa");             // question + buttons container
const noBtn = document.getElementById("noBtn");       // No button (dodges)
const yesBtn = document.getElementById("yesBtn");     // Yes button
const result = document.getElementById("result");     // result text line

const popup = document.getElementById("popup");       // popup overlay
const okBtn = document.getElementById("okBtn");       // popup dismiss button

// Lock page scroll while intro overlay is visible
body.classList.add("intro-lock");

/* =========================================================
   Hearts/confetti background (canvas)
   - Creates a full-screen <canvas id="fx">
   - Animates particles (hearts + dots)
   ========================================================= */
let fxCanvas, fxCtx;              // canvas + 2D context
let fxRunning = false;            // whether animation is active
let fxParticles = [];             // particle list
let fxRAF = null;                 // requestAnimationFrame id

// Create the canvas and size it to the screen
function setupFX() {
  if (fxCanvas) return; // only build once

  fxCanvas = document.createElement("canvas");
  fxCanvas.id = "fx";               // matches CSS #fx
  document.body.appendChild(fxCanvas);

  fxCtx = fxCanvas.getContext("2d");

  // Resize handler to keep canvas crisp on high-DPI screens
  const resize = () => {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    fxCanvas.width = Math.floor(window.innerWidth * dpr);
    fxCanvas.height = Math.floor(window.innerHeight * dpr);
    fxCanvas.style.width = "100%";
    fxCanvas.style.height = "100%";
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  window.addEventListener("resize", resize);
  resize();
}

// Random number helper
function rand(min, max) {
  return Math.random() * (max - min) + min;
}

// Spawn a burst of particles at (x, y)
function spawnBurst(x, y, count = 40) {
  for (let i = 0; i < count; i++) {
    const isHeart = Math.random() < 0.55; // mix hearts and dots

    fxParticles.push({
      x,
      y,
      vx: rand(-2.2, 2.2),          // horizontal speed
      vy: rand(-5.5, -2.0),         // upward start speed
      g: rand(0.06, 0.12),          // gravity
      rot: rand(0, Math.PI * 2),    // rotation
      vr: rand(-0.08, 0.08),        // rotation speed
      size: isHeart ? rand(10, 18) : rand(3, 6),
      life: rand(70, 120),          // frames to live
      type: isHeart ? "heart" : "dot",
      hue: rand(330, 10),           // pink/red range (wrap handled later)
      alpha: 1
    });
  }
}

// Draw a simple heart shape
function drawHeart(ctx, x, y, size, rot, alpha, hue) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;

  // Hue wrap: allow values near 0 to still be red/pink
  const h = hue < 50 ? hue + 360 : hue;
  ctx.fillStyle = `hsl(${h}, 85%, 60%)`;

  const s = size;

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.2);
  ctx.bezierCurveTo(s * 0.5, -s * 0.9, s * 1.2, -s * 0.05, 0, s);
  ctx.bezierCurveTo(-s * 1.2, -s * 0.05, -s * 0.5, -s * 0.9, 0, -s * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// Per-frame animation for the effects background
function tickFX() {
  if (!fxRunning) return;

  // Clear frame
  fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  // Remove dead particles
  fxParticles = fxParticles.filter(p => p.life > 0);

  // Update & draw each particle
  for (const p of fxParticles) {
    p.vy += p.g;        // gravity
    p.x += p.vx;        // move
    p.y += p.vy;
    p.rot += p.vr;      // rotate
    p.life -= 1;        // countdown

    // Fade out near the end
    p.alpha = Math.max(0, Math.min(1, p.life / 40));

    if (p.type === "heart") {
      drawHeart(fxCtx, p.x, p.y, p.size, p.rot, p.alpha, p.hue);
    } else {
      fxCtx.save();
      fxCtx.globalAlpha = p.alpha;
      const h = p.hue < 50 ? p.hue + 360 : p.hue;
      fxCtx.fillStyle = `hsl(${h}, 80%, 55%)`;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }
  }

  // Loop
  fxRAF = requestAnimationFrame(tickFX);
}

// Start continuous background sprinkles + animation loop
function startFX() {
  setupFX();
  fxRunning = true;

  // Gentle sprinkles from the top every ~180ms
  const sprinkle = () => {
    if (!fxRunning) return;
    const x = rand(40, window.innerWidth - 40);
    spawnBurst(x, -10, 6);
    setTimeout(sprinkle, 180);
  };
  sprinkle();

  if (!fxRAF) tickFX();
}

/* =========================================================
   Intro animation (fullscreen image shrinks into center)
   ========================================================= */
function animateToFinal() {
  // Where the intro image currently is (fullscreen)
  const from = introImg.getBoundingClientRect();

  // Where the final centered image is on the page
  const to = finalImg.getBoundingClientRect();

  // Scale needed to match final image size
  const scaleX = to.width / from.width;
  const scaleY = to.height / from.height;

  // Move intro center to final center
  const translateX =
    (to.left + to.width / 2) - (from.left + from.width / 2);
  const translateY =
    (to.top + to.height / 2) - (from.top + from.height / 2);

  // Animate intro image shrinking into the final spot
  introImg.animate(
    [
      { transform: "translate(0px, 0px) scale(1, 1)" },
      { transform: `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY})` }
    ],
    {
      duration: 900,
      easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
      fill: "forwards"
    }
  );

  // Fade the “Tap to open” hint away
  const hint = intro.querySelector(".intro-hint");
  if (hint) {
    hint.animate([{ opacity: 0.85 }, { opacity: 0 }], {
      duration: 350,
      easing: "ease",
      fill: "forwards"
    });
  }

  // Reveal the question while the image is shrinking
  setTimeout(() => {
    qa.classList.remove("hidden");
    qa.classList.add("show");

    // Start floating hearts/confetti background
    startFX();
  }, 350);

  // Remove overlay after animation finishes
  setTimeout(() => {
    intro.remove();
    body.classList.remove("intro-lock");
  }, 950);
}

// Trigger intro animation on click or tap
intro.addEventListener("click", animateToFinal, { once: true });
intro.addEventListener("touchstart", animateToFinal, { once: true, passive: true });

/* =========================================================
   "No" button dodge logic (desktop + mobile)
   ========================================================= */

// Clamp helper so the No button stays inside a reasonable area
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

// Read current translate(x, y) from CSS transform
function getCurrentTranslate(el) {
  const style = getComputedStyle(el);
  const t = style.transform;
  if (!t || t === "none") return { x: 70, y: 0 }; // default starting offset
  const m = new DOMMatrixReadOnly(t);
  return { x: m.m41, y: m.m42 };
}

// Returns true when overlay is gone and QA is visible
function qaReady() {
  return !document.getElementById("intro") && qa.classList.contains("show");
}

// Push the No button away from the pointer position
function dodge(clientX, clientY) {
  const card = document.getElementById("card");
  if (!card) return;

  const cardRect = card.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();

  // Pointer distance to the center of the No button
  const cx = btnRect.left + btnRect.width / 2;
  const cy = btnRect.top + btnRect.height / 2;

  const dx = cx - clientX;
  const dy = cy - clientY;
  const dist = Math.hypot(dx, dy);

  // Trigger radius (bigger helps on mobile)
  const trigger = 140;

  if (dist < trigger) {
    // Push strength increases as the pointer gets closer
    const push = (trigger - dist) + 55;

    // Unit direction away from pointer
    const len = dist || 1;
    const ux = dx / len;
    const uy = dy / len;

    // Current translation
    const cur = getCurrentTranslate(noBtn);

    // Proposed next translation
    let nextX = cur.x + ux * push;
    let nextY = cur.y + uy * push;

    // Keep movement inside the card-ish area
    const pad = 12;
    const maxX = (cardRect.width / 2) - btnRect.width - pad;
    const minX = -(cardRect.width / 2) + pad;
    const maxY = 140;
    const minY = -30;

    nextX = clamp(nextX, minX, maxX);
    nextY = clamp(nextY, minY, maxY);

    // Apply movement
    noBtn.style.transform = `translate(${nextX}px, ${nextY}px)`;
  }
}

// Desktop: move away as mouse approaches
document.addEventListener("mousemove", (e) => {
  if (!qaReady()) return;
  dodge(e.clientX, e.clientY);
});

// Desktop: extra dodge on hover attempt
noBtn.addEventListener("mouseenter", (e) => {
  if (!qaReady()) return;
  dodge(e.clientX, e.clientY);
});

// Mobile: dodge when finger moves near
document.addEventListener("touchmove", (e) => {
  if (!qaReady()) return;
  const t = e.touches && e.touches[0];
  if (!t) return;
  dodge(t.clientX, t.clientY);
}, { passive: true });

// Mobile: dodge on tap attempt (and stop the click from firing)
noBtn.addEventListener("touchstart", (e) => {
  if (!qaReady()) return;
  const t = e.touches && e.touches[0];
  if (!t) return;

  dodge(t.clientX, t.clientY);
  e.preventDefault(); // prevents accidental click
}, { passive: false });

/* =========================================================
   Popup logic (shows after Yes)
   ========================================================= */
function showPopup() {
  popup.classList.remove("hidden");
}

function hidePopup() {
  popup.classList.add("hidden");
}

// When she clicks YES:
yesBtn.addEventListener("click", () => {
  result.textContent = "YAAAY 💘 See you on Valentine’s 😌";

  // Reset No button to its “starting” place (optional)
  noBtn.style.transform = "translate(70px, 0px)";

  // Big celebration burst at the center of the screen
  spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 120);

  // Show popup message
  showPopup();
});

// Dismiss popup with the button
okBtn.addEventListener("click", hidePopup);

// Optional: clicking the dark overlay (outside the card) dismisses too
popup.addEventListener("click", (e) => {
  if (e.target === popup) hidePopup();
});
