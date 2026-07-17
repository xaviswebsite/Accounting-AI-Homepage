// ── Intersection Observer: fade-in on scroll ──
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document
  .querySelectorAll(
    "#badge, #heroTitle, #heroSubtitle, #heroActions, #statsRow, .feature-card"
  )
  .forEach((el) => observer.observe(el));

// ── Animated counters ──
function animateCounter(el, target, duration = 1800) {
  const isFloat = !Number.isInteger(target);
  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(eased * target);
    el.textContent = value.toLocaleString();
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// Trigger counters when stats row becomes visible
const statsRow = document.getElementById("statsRow");
const statsObserver = new IntersectionObserver(
  (entries) => {
    if (entries[0].isIntersecting) {
      document.querySelectorAll(".stat-value[data-target]").forEach((el) => {
        const target = parseInt(el.dataset.target, 10);
        animateCounter(el, target);
      });
      statsObserver.disconnect();
    }
  },
  { threshold: 0.3 }
);
if (statsRow) statsObserver.observe(statsRow);

// ── Stagger feature cards ──
document.querySelectorAll(".feature-card").forEach((card, i) => {
  card.style.transitionDelay = `${i * 80}ms`;
});

// ── Smooth active nav highlight on scroll ──
const sections = document.querySelectorAll("section");
const navLinks = document.querySelectorAll(".nav-links a");

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((link) => link.classList.remove("active"));
      }
    });
  },
  { threshold: 0.5 }
);
sections.forEach((s) => navObserver.observe(s));
