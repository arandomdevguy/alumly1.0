/* ==========================================================================
   ALUMLY — Unified GPU Custom Cursor (translate3d + rAF)
   ========================================================================== */

(function initAlumlyCursor() {
  const touchNoHover = window.matchMedia(
    "(hover: none), (pointer: coarse)"
  ).matches;
  const circle = document.querySelector(".cursor-circle");
  const point = document.querySelector(".cursor-point");

  if (touchNoHover || !circle || !point) {
    document.documentElement.classList.add("native-cursor");
    return;
  }

  const interactiveSelector =
    "a, button, .btn, .more-btn, .getHover, .board-card, .asset-card, input, select, textarea, label, summary, [role='button']";

  let mouseX = -100;
  let mouseY = -100;
  let circleX = -100;
  let circleY = -100;
  let isVisible = false;
  let rafId = null;

  const render = () => {
    circleX += (mouseX - circleX) * 0.22;
    circleY += (mouseY - circleY) * 0.22;

    point.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
    circle.style.transform = `translate3d(${circleX}px, ${circleY}px, 0) translate(-50%, -50%)`;

    if (
      Math.abs(mouseX - circleX) > 0.1 ||
      Math.abs(mouseY - circleY) > 0.1
    ) {
      rafId = requestAnimationFrame(render);
    } else {
      rafId = null;
    }
  };

  window.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        circleX = mouseX;
        circleY = mouseY;
        isVisible = true;
        circle.classList.add("is-visible");
        point.classList.add("is-visible");
      }

      const target =
        e.target instanceof Element ? e.target : e.target?.parentElement;
      circle.classList.toggle(
        "biggerCursor",
        Boolean(target && target.closest(interactiveSelector))
      );

      if (!rafId) rafId = requestAnimationFrame(render);
    },
    { passive: true }
  );

  document.documentElement.addEventListener("mouseleave", () => {
    isVisible = false;
    circle.classList.remove("is-visible", "biggerCursor");
    point.classList.remove("is-visible");
  });
})();
