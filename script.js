const pages = {
  guide: {
    title: "Guide",
    content: `
      <p class="section-label">Getting started</p>
      <p class="intro">A few quick things to know before your first run with Agent.</p>
      <ol class="guide-list">
        <li><strong>Set up your team</strong><span>Choose your team and run settings before starting.</span></li>
        <li><strong>Keep the game visible</strong><span>Leave the game window open and unobstructed while Agent is running.</span></li>
        <li><strong>Need help?</strong><span>Check the FAQ or join the Agent community on Discord.</span></li>
      </ol>
    `
  },
  faq: {
    title: "FAQ",
    content: `
      <p class="section-label">Frequently asked questions</p>
      <p class="intro">Quick answers about getting started with Agent.</p>
      <section class="faq-item">
        <button class="faq-question" type="button" aria-expanded="false">What is Agent?<span class="faq-icon" aria-hidden="true">+</span></button>
        <div class="faq-answer" hidden><div class="faq-answer-inner"><p>Agent is a desktop helper for setting up and running your game sessions.</p></div></div>
      </section>
      <section class="faq-item">
        <button class="faq-question" type="button" aria-expanded="false">Where can I download it?<span class="faq-icon" aria-hidden="true">+</span></button>
        <div class="faq-answer" hidden><div class="faq-answer-inner"><p>Get the latest release from the Download button on the home page.</p></div></div>
      </section>
      <section class="faq-item">
        <button class="faq-question" type="button" aria-expanded="false">Where can I get help?<span class="faq-icon" aria-hidden="true">+</span></button>
        <div class="faq-answer" hidden><div class="faq-answer-inner"><p>Read the Guide or join the Agent Discord community from the home page.</p></div></div>
      </section>
    `
  }
};

const destinations = {
  download: {
    title: "Are you sure you would like to download?",
    description: "This opens the official Agent releases page in a new tab.",
    label: "View releases",
    href: "https://github.com/7kcy/agent/releases/"
  },
  discord: {
    title: "Would you like to join the Discord?",
    description: "This opens the Agent Discord invite in a new tab.",
    label: "Open Discord",
    href: "https://discord.gg/fDwPXudgpq"
  }
};

const homeScreen = document.querySelector(".home-screen");
const detailScreen = document.querySelector(".detail-screen");
const detailTitle = document.querySelector("#detail-title");
const detailContent = document.querySelector(".detail-content");
const confirmationDialog = document.querySelector(".confirm-dialog");
const confirmationTitle = document.querySelector("#confirm-title");
const confirmationDescription = document.querySelector("#confirm-description");
const confirmationLink = document.querySelector(".confirm-continue");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const faqAnimations = new WeakMap();

function showPage(name, animate) {
  const page = pages[name];
  if (!page) return showHome(animate);

  detailTitle.textContent = page.title;
  detailContent.innerHTML = page.content;
  if (name === "faq") attachFaqAnimations();
  detailScreen.hidden = false;
  detailScreen.setAttribute("aria-hidden", "false");
  homeScreen.setAttribute("aria-hidden", "true");
  homeScreen.classList.add("is-leaving");

  if (!animate || motionPreference.matches) {
    detailScreen.classList.add("is-visible");
    homeScreen.hidden = true;
    return;
  }

  detailScreen.classList.remove("is-visible");
  requestAnimationFrame(() => detailScreen.classList.add("is-visible"));
  window.setTimeout(() => {
    homeScreen.hidden = true;
  }, 340);
}

function showHome(animate) {
  homeScreen.hidden = false;
  homeScreen.setAttribute("aria-hidden", "false");
  detailScreen.setAttribute("aria-hidden", "true");
  homeScreen.classList.remove("is-leaving");

  if (!animate || motionPreference.matches) {
    detailScreen.classList.remove("is-visible");
    detailScreen.hidden = true;
    return;
  }

  detailScreen.classList.remove("is-visible");
  window.setTimeout(() => {
    detailScreen.hidden = true;
  }, 340);
}

function openConfirmation(name) {
  const destination = destinations[name];
  confirmationTitle.textContent = destination.title;
  confirmationDescription.textContent = destination.description;
  confirmationLink.textContent = destination.label;
  confirmationLink.href = destination.href;
  confirmationDialog.showModal();
}

function attachFaqAnimations() {
  detailContent.querySelectorAll(".faq-question").forEach((button) => {
    button.addEventListener("click", () => {
      const panel = button.nextElementSibling;
      const item = button.closest(".faq-item");
      const opening = button.getAttribute("aria-expanded") !== "true";
      const currentAnimation = faqAnimations.get(panel);
      let startHeight = panel.hidden ? 0 : panel.getBoundingClientRect().height;
      let startOpacity = panel.hidden ? 0 : Number.parseFloat(window.getComputedStyle(panel).opacity);

      if (currentAnimation) {
        currentAnimation.cancel();
        panel.style.height = `${startHeight}px`;
      }

      button.setAttribute("aria-expanded", String(opening));
      item.classList.toggle("is-open", opening);

      if (motionPreference.matches) {
        panel.hidden = !opening;
        panel.style.height = "";
        return;
      }

      panel.hidden = false;
      const endHeight = opening ? panel.scrollHeight : 0;
      const animation = panel.animate(
        [
          { height: `${startHeight}px`, opacity: startOpacity },
          { height: `${endHeight}px`, opacity: opening ? 1 : 0 }
        ],
        { duration: 260, easing: "cubic-bezier(0.2, 0.75, 0.25, 1)" }
      );
      faqAnimations.set(panel, animation);

      animation.onfinish = () => {
        if (faqAnimations.get(panel) !== animation) return;
        faqAnimations.delete(panel);
        panel.style.height = "";
        panel.hidden = !opening;
      };
    });
  });
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.dataset.page;
    if (destinations[name]) {
      openConfirmation(name);
      return;
    }

    if (!pages[name]) return;
    window.history.pushState({ agentPage: name }, "", `#${name}`);
    showPage(name, true);
  });
});

document.querySelector("[data-back]").addEventListener("click", () => {
  if (window.history.state && window.history.state.agentPage) {
    window.history.back();
    return;
  }

  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  showHome(true);
});

document.querySelector(".confirm-cancel").addEventListener("click", () => {
  confirmationDialog.close();
});

confirmationLink.addEventListener("click", () => {
  confirmationDialog.close();
});

confirmationDialog.addEventListener("click", (event) => {
  if (event.target === confirmationDialog) confirmationDialog.close();
});

confirmationDialog.addEventListener("cancel", () => {
  confirmationDialog.close();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && confirmationDialog.open) confirmationDialog.close();
});

window.addEventListener("popstate", () => {
  const name = window.location.hash.slice(1);
  if (pages[name]) showPage(name, true);
  else showHome(true);
});

const initialPage = window.location.hash.slice(1);
if (pages[initialPage]) showPage(initialPage, false);

const canvas = document.querySelector(".topography");
const context = canvas.getContext("2d", { alpha: true });
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const dots = [];
const ripples = [];
const pointer = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0,
  power: 0,
  targetPower: 0,
  hasPosition: false
};
let canvasWidth = 0;
let canvasHeight = 0;
let pixelRatio = 1;
let previousFrame = 0;

function smoothstep(start, end, value) {
  const amount = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return amount * amount * (3 - 2 * amount);
}

function resizeCanvas() {
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(canvasWidth * pixelRatio);
  canvas.height = Math.round(canvasHeight * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  dots.length = 0;
  const spacing = canvasWidth < 560 ? 15 : 17;
  for (let y = spacing / 2; y < canvasHeight; y += spacing) {
    for (let x = spacing / 2; x < canvasWidth; x += spacing) {
      dots.push({ x, y });
    }
  }

  if (reduceMotion) drawBackground(0);
}

function drawBackground(time) {
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;
  const elapsed = reduceMotion ? 0 : time / 1000;
  const pointerRadius = canvasWidth < 600 ? 175 : 235;

  pointer.x += (pointer.targetX - pointer.x) * 0.22;
  pointer.y += (pointer.targetY - pointer.y) * 0.22;
  pointer.power += (pointer.targetPower - pointer.power) * 0.14;

  while (ripples.length && elapsed - ripples[0].time > 1.4) ripples.shift();

  for (const dot of dots) {
    const nx = (dot.x - centerX) / canvasWidth;
    const ny = (dot.y - centerY) / canvasHeight;
    const radius = Math.hypot(nx * 1.65, ny * 1.65);
    const openCenter = 0.16 + 0.84 * smoothstep(0.12, 0.48, radius);
    const contour = Math.sin(
      nx * 22 + Math.sin(ny * 15 - elapsed * 0.12) * 1.7 + ny * 8 + elapsed * 0.1
    );
    const secondary = Math.sin(nx * 9 - ny * 19 + elapsed * 0.07);
    const terrain = 0.5 + contour * 0.28 + secondary * 0.18;
    const visibleBand = smoothstep(-0.67, -0.39, ny) * (1 - smoothstep(0.36, 0.67, ny));
    let alpha = (0.012 + smoothstep(0.18, 0.84, terrain) * 0.13) * openCenter * visibleBand;
    let glow = 0;
    let drawX = dot.x;
    let drawY = dot.y;

    if (pointer.power > 0.01) {
      const offsetX = dot.x - pointer.x;
      const offsetY = dot.y - pointer.y;
      const pointerDistance = Math.hypot(offsetX, offsetY);

      if (pointerDistance < pointerRadius) {
        const influence = (1 - pointerDistance / pointerRadius) ** 2 * pointer.power;
        glow += influence * 0.28;
        const displacement = influence * 7;
        const direction = pointerDistance || 1;
        drawX += offsetX / direction * displacement;
        drawY += offsetY / direction * displacement;
      }
    }

    for (const ripple of ripples) {
      const age = elapsed - ripple.time;
      const distance = Math.hypot(dot.x - ripple.x, dot.y - ripple.y);
      const front = age * 270;
      const ring = Math.exp(-(((distance - front) / 25) ** 2)) * Math.max(0, 1 - age / 1.4);
      glow += ring * 0.13;
    }

    alpha = Math.min(0.34, alpha + glow);
    if (alpha < 0.008) continue;

    const radiusSize = 0.55 + smoothstep(0.38, 0.86, terrain) * 0.42 + glow * 2.3;
    context.beginPath();
    context.arc(drawX, drawY, radiusSize, 0, Math.PI * 2);
    context.fillStyle = `rgba(235, 235, 235, ${alpha})`;
    context.fill();
  }
}

function animateBackground(time) {
  if (time - previousFrame >= 1000 / 30) {
    drawBackground(time);
    previousFrame = time;
  }
  requestAnimationFrame(animateBackground);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", (event) => {
  if (!pointer.hasPosition) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.hasPosition = true;
  }
  pointer.targetX = event.clientX;
  pointer.targetY = event.clientY;
  pointer.targetPower = 1;
}, { passive: true });
window.addEventListener("pointerleave", () => {
  pointer.targetPower = 0;
});
window.addEventListener("pointerdown", (event) => {
  if (ripples.length >= 5) ripples.shift();
  ripples.push({ x: event.clientX, y: event.clientY, time: performance.now() / 1000 });
});

resizeCanvas();
if (!reduceMotion) requestAnimationFrame(animateBackground);
