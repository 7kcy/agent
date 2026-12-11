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

/* ============ Background: dot topography (topography.js) ============ */
const canvas = document.querySelector(".topography");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;
Topography.mount(canvas, { variant: "home" });

window.addEventListener("pointermove", (e) => parallax(e.clientX, e.clientY), { passive: true });

/* ============ Parallax, magnetic button, spotlight cards ============ */
const homeContent = document.querySelector(".home-content");
const logoHero = document.querySelector(".hero-logo");
function parallax(x, y) {
  if (reduceMotion || coarse) return;
  const px = (x / window.innerWidth - 0.5) * 2;
  const py = (y / window.innerHeight - 0.5) * 2;
  homeContent.style.setProperty("--px", px.toFixed(3));
  homeContent.style.setProperty("--py", py.toFixed(3));
}

if (!reduceMotion && !coarse) {
  document.querySelectorAll(".download-button").forEach((magnet) => {
  magnet.addEventListener("pointermove", (e) => {
    const r = magnet.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    magnet.style.setProperty("--tx", `${dx * 0.18}px`);
    magnet.style.setProperty("--ty", `${dy * 0.28}px`);
  });
  magnet.addEventListener("pointerleave", () => {
    magnet.style.setProperty("--tx", "0px");
    magnet.style.setProperty("--ty", "0px");
  });
  });
}

// cursor-following spotlight on buttons and cards
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest(".download-button, .quick-links, .info-card, .guide-list li, .faq-item");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--sx", `${e.clientX - r.left}px`);
  el.style.setProperty("--sy", `${e.clientY - r.top}px`);
}, { passive: true });

