/* ==========================================================================
   ALUMLY — Bulletproof Footer Reveal (Zero-Risk Visibility)
   ========================================================================== */

window.initAlumlyFooterAnimation = function initAlumlyFooterAnimation() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReduced || typeof IntersectionObserver === "undefined") {
    footer.classList.remove("is-reveal-pending");
    footer.classList.add("is-revealed");
    return;
  }

  const reveal = () => {
    footer.classList.remove("is-reveal-pending");
    footer.classList.add("is-revealed");
  };

  // Only arm the fade-in if the footer is genuinely below the fold right now
  const rect = footer.getBoundingClientRect();
  if (rect.top <= window.innerHeight + 40) {
    reveal();
    return;
  }

  footer.classList.add("is-reveal-pending");

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        reveal();
        observer.disconnect();
      }
    },
    { threshold: 0.01, rootMargin: "0px 0px 80px 0px" }
  );

  observer.observe(footer);

  // Extra failsafe if user hits bottom of page after dynamic content resize
  const onScrollCheck = () => {
    const r = footer.getBoundingClientRect();
    const nearBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 80;
    if (r.top <= window.innerHeight + 60 || nearBottom) {
      reveal();
      observer.disconnect();
      window.removeEventListener("scroll", onScrollCheck);
    }
  };

  window.addEventListener("scroll", onScrollCheck, { passive: true });
};
