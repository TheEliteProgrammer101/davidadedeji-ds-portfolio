// GPU-accelerated cursor glow (desktop pointers only)
const cursorGlow = document.querySelector(".cursor-glow");
if (cursorGlow && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  let glowX = -999, glowY = -999, glowRaf = false;
  window.addEventListener("pointermove", (e) => {
    glowX = e.clientX - 140;
    glowY = e.clientY - 140;
    if (!glowRaf) {
      glowRaf = true;
      requestAnimationFrame(() => {
        cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
        glowRaf = false;
      });
    }
  }, { passive: true });
}

// Brand link scrolls cleanly to top of hero with zero offset error
document.querySelector(".brand")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
  history.replaceState(null, "", "#top");
});

// ================= NAV SCROLL-SPY & SLIDING UNDERLINE =================
const nav = document.getElementById("primaryNav");
const navLinks = Array.from(document.querySelectorAll("#primaryNav a[href^='#']"));
const navIndicator = document.querySelector(".nav-indicator");

function getSectionsForNav() {
  return navLinks
    .map((link) => {
      const id = link.getAttribute("href").slice(1);
      const section = document.getElementById(id);
      return section ? { link, section } : null;
    })
    .filter(Boolean);
}

function moveIndicator(activeLink) {
  if (!navIndicator || !nav) return;
  if (!activeLink || window.innerWidth <= 820) {
    navIndicator.style.opacity = "0";
    return;
  }
  const navRect = nav.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  const x = linkRect.left - navRect.left;

  navIndicator.style.width = `${linkRect.width}px`;
  navIndicator.style.transform = `translate3d(${x}px, 0, 0)`;
  navIndicator.style.opacity = "1";
}

let currentActiveLink = null;
function updateActiveNav() {
  const pairs = getSectionsForNav();
  if (!pairs.length) return;

  const headerOffset = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue("--header-h"),
    10
  ) || 64;
  const triggerY = headerOffset + window.innerHeight * 0.28;
  const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;

  let activePair = null;

  if (nearBottom) {
    activePair = pairs[pairs.length - 1];
  } else {
    for (const pair of pairs) {
      const rect = pair.section.getBoundingClientRect();
      if (rect.top <= triggerY) {
        activePair = pair;
      }
    }
  }

  const nextLink = activePair ? activePair.link : null;
  if (nextLink !== currentActiveLink) {
    navLinks.forEach((l) => l.classList.toggle("active", l === nextLink));
    currentActiveLink = nextLink;
  }
  moveIndicator(currentActiveLink);
}

let scrollRaf = false;
window.addEventListener("scroll", () => {
  if (!scrollRaf) {
    scrollRaf = true;
    requestAnimationFrame(() => {
      updateActiveNav();
      scrollRaf = false;
    });
  }
}, { passive: true });

window.addEventListener("resize", () => {
  updateActiveNav();
  if (window.innerWidth > 820) closeMobileMenu();
}, { passive: true });

window.addEventListener("load", updateActiveNav);
updateActiveNav();

// ================= MOBILE MENU (<= 820px) =================
const menuToggle = document.getElementById("menuToggle");

function openMobileMenu() {
  nav?.classList.add("is-open");
  menuToggle?.setAttribute("aria-expanded", "true");
  menuToggle?.setAttribute("aria-label", "Close menu");
}

function closeMobileMenu() {
  nav?.classList.remove("is-open");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Open menu");
}

menuToggle?.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = nav?.classList.contains("is-open");
  isOpen ? closeMobileMenu() : openMobileMenu();
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    if (window.innerWidth <= 820) closeMobileMenu();
  });
});

document.addEventListener("click", (e) => {
  if (
    window.innerWidth <= 820 &&
    nav?.classList.contains("is-open") &&
    !nav.contains(e.target) &&
    !menuToggle?.contains(e.target)
  ) {
    closeMobileMenu();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav?.classList.contains("is-open")) {
    closeMobileMenu();
    menuToggle?.focus();
  }
});

// ================= THEME TOGGLE WITH FULL-PAGE EXPANDING WIPE =================
const themeToggle = document.getElementById("themeToggle");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function syncThemeButtonState(theme) {
  if (!themeToggle) return;
  const isLight = theme === "light";
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.setAttribute(
    "aria-label",
    isLight ? "Switch to dark mode" : "Switch to light mode"
  );
}

syncThemeButtonState(document.documentElement.getAttribute("data-theme") || "dark");

function fallbackWipe(x, y, maxRadius, nextTheme, applyTheme) {
  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position:fixed;inset:0;z-index:9998;pointer-events:none;
    background:${nextTheme === "light" ? "#ffffff" : "#050709"};
    clip-path:circle(0px at ${x}px ${y}px);
  `;
  document.body.appendChild(overlay);

  const expand = overlay.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${maxRadius}px at ${x}px ${y}px)` }
    ],
    { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
  );

  expand.onfinish = () => {
    applyTheme();
    const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 160,
      easing: "ease-out",
      fill: "forwards"
    });
    fade.onfinish = () => overlay.remove();
  };
}

themeToggle?.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  const nextTheme = current === "light" ? "dark" : "light";

  const applyTheme = () => {
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("theme", nextTheme);
    syncThemeButtonState(nextTheme);
  };

  const rect = themeToggle.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  if (prefersReducedMotion.matches) {
    applyTheme();
    return;
  }

  if (!document.startViewTransition) {
    fallbackWipe(x, y, maxRadius, nextTheme, applyTheme);
    return;
  }

  const transition = document.startViewTransition(applyTheme);
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${maxRadius}px at ${x}px ${y}px)`
        ]
      },
      {
        duration: 540,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)"
      }
    );
  });
});

// ================= REVEAL ANIMATIONS =================
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ================= WORK CATEGORY FILTERS & SEE MORE =================
const filterPills = document.querySelectorAll(".filter-pill");
const projectCards = Array.from(document.querySelectorAll("#projectsGrid .project-card"));
const workMoreWrap = document.getElementById("workMoreWrap");
const workMoreBtn = document.getElementById("workMoreBtn");
const workMoreText = document.getElementById("workMoreText");

let activeFilter = "all";
let isExpanded = false;
const INITIAL_VISIBLE = 4;

function renderProjects() {
  if (activeFilter === "all") {
    projectCards.forEach((card, idx) => {
      const show = isExpanded || idx < INITIAL_VISIBLE;
      card.classList.toggle("is-hidden", !show);
      if (show) card.classList.add("visible");
    });
    if (workMoreWrap) {
      workMoreWrap.classList.toggle("is-hidden", projectCards.length <= INITIAL_VISIBLE);
    }
    if (workMoreBtn && workMoreText) {
      workMoreBtn.setAttribute("aria-expanded", String(isExpanded));
      workMoreText.textContent = isExpanded ? "Show fewer projects" : "See more projects";
    }
  } else {
    projectCards.forEach((card) => {
      const cats = (card.dataset.categories || "").split(/\s+/);
      const show = cats.includes(activeFilter);
      card.classList.toggle("is-hidden", !show);
      if (show) card.classList.add("visible");
    });
    workMoreWrap?.classList.add("is-hidden");
  }
}

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    activeFilter = pill.dataset.filter || "all";
    filterPills.forEach((p) => p.classList.toggle("active", p === pill));
    renderProjects();
  });
});

workMoreBtn?.addEventListener("click", () => {
  isExpanded = !isExpanded;
  renderProjects();
});

renderProjects();

// ================= DATA LAB =================
const data = {
  west:    { customers: "10,000", orders: "20,000", sales: "$500,000", aov: "$25.00", insight: "West leads in sales and order volume, making it a useful benchmark for comparing the other regions." },
  east:    { customers: "8,600", orders: "15,200", sales: "$430,000", aov: "$28.29", insight: "East converts a smaller customer base into strong order volume, suggesting healthy purchasing activity." },
  south:   { customers: "8,000", orders: "9,000", sales: "$250,000", aov: "$27.78", insight: "South has a relatively large customer base but fewer orders, a signal worth investigating for repeat-purchase opportunities." },
  central: { customers: "7,300", orders: "12,400", sales: "$380,000", aov: "$30.65", insight: "Central produces the highest average order value in this example, despite lower total customer volume." }
};

const tabs = document.querySelectorAll(".region-tab");
const customers = document.getElementById("labCustomers");
const orders = document.getElementById("labOrders");
const sales = document.getElementById("labSales");
const aov = document.getElementById("labAov");
const insight = document.getElementById("labInsight");

function selectRegion(key) {
  const d = data[key];
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.region === key));
  customers.textContent = d.customers;
  orders.textContent = d.orders;
  sales.textContent = d.sales;
  aov.textContent = d.aov;
  insight.textContent = d.insight;
}
tabs.forEach((tab) => tab.addEventListener("click", () => selectRegion(tab.dataset.region)));

const barHeights = { west: 92, east: 79, central: 69, south: 48 };
document.querySelectorAll(".lab-bar").forEach((bar) => {
  const key = bar.dataset.key;
  bar.style.setProperty("--h", barHeights[key] + "%");
});