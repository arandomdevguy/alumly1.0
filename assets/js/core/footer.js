/* ==========================================================================
   ALUMLY — Shared Footer Reveal Animation (once: true)
   ========================================================================== */

window.initAlumlyFooterAnimation = function initAlumlyFooterAnimation() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    return;
  }
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersReduced) return;

  gsap.registerPlugin(ScrollTrigger);

  const footer = document.querySelector(".site-footer");
  if (!footer) return;

  gsap
    .timeline({
      defaults: { ease: "power2.out" },
      scrollTrigger: {
        trigger: footer,
        start: "top 88%",
        once: true,
        invalidateOnRefresh: true,
      },
    })
    .from(".site-footer__meta", { opacity: 0, y: 22, duration: 0.45 })
    .from(".site-footer__brand", { opacity: 0, y: 34, duration: 0.6 }, 0.08)
    .from(".site-footer__line", { opacity: 0, y: 18, duration: 0.45 }, 0.22)
    .from(
      ".site-footer__nav a",
      { opacity: 0, y: 14, stagger: 0.05, duration: 0.4 },
      0.28
    )
    .from(".site-footer__base", { opacity: 0, y: 14, duration: 0.45 }, 0.4);
};
