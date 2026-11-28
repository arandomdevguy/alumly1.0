/* ==========================================================================
   ALUMLY — Landing Page Controller (Menu, GSAP, Swiper, Parallax)
   ========================================================================== */

(function initHomePage() {
  const touchNoHover = window.matchMedia(
    "(hover: none), (pointer: coarse)"
  ).matches;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* 1. Accessible mobile navigation */
  const heroNav = document.querySelector(".showcase-area .site-nav");
  const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");

  if (heroNav && mobileMenuToggle) {
    const closeMenu = (restoreFocus = false) => {
      if (!heroNav.classList.contains("is-open")) return;
      heroNav.classList.remove("is-open");
      mobileMenuToggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) mobileMenuToggle.focus();
    };

    mobileMenuToggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !heroNav.classList.contains("is-open");
      heroNav.classList.toggle("is-open", willOpen);
      mobileMenuToggle.setAttribute("aria-expanded", String(willOpen));
    });

    heroNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu(true);
    });

    document.addEventListener("click", (event) => {
      if (!heroNav.contains(event.target)) closeMenu(false);
    });
  }

  /* 2. Hero mouse parallax (desktop only) */
  const imageWrap = document.querySelector(".image-wrap");
  let parallaxEnabled = false;

  const enableHeroParallax = () => {
    if (!imageWrap || touchNoHover || parallaxEnabled) return;
    parallaxEnabled = true;
    imageWrap.style.pointerEvents = "auto";

    imageWrap.addEventListener("mousemove", (e) => {
      const rect = imageWrap.getBoundingClientRect();
      const xMoving = e.clientX - rect.left - imageWrap.clientWidth / 2;
      const yMoving = e.clientY - rect.top - imageWrap.clientHeight / 2;
      imageWrap.style.backgroundPosition = `calc(50% + ${
        xMoving * 0.008
      }px) calc(58% + ${yMoving * 0.02}px)`;
    });

    imageWrap.addEventListener("mouseenter", () => {
      imageWrap.style.transition = "0.2s background-position";
      window.setTimeout(() => {
        imageWrap.style.transition = "0s background-position";
      }, 200);
    });

    imageWrap.addEventListener("mouseleave", () => {
      imageWrap.style.transition = "0.5s background-position";
      imageWrap.style.backgroundPosition = "50% 58%";
    });
  };

  /* 3. GSAP Animations */
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);

    const getYDistance = (selector) => {
      const node = document.querySelector(selector);
      return node ? window.innerHeight - node.getBoundingClientRect().top : 0;
    };

    const mm = gsap.matchMedia();

    /* Desktop Hero & About scrub */
    mm.add(
      "(min-width: 769px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap
          .timeline({
            defaults: { duration: 1.2, ease: "power3.inOut" },
            onComplete: enableHeroParallax,
          })
          .fromTo(
            ".image-wrap",
            { height: 0, backgroundSize: "150%" },
            {
              height: "440px",
              backgroundSize: "105%",
              duration: 1.4,
              ease: "power4.inOut",
            }
          )
          .to(
            ".image-wrap",
            { height: "200px", backgroundPosition: "50% 58%", y: 0 },
            1.4
          )
          .from(".big-name", { y: getYDistance(".big-name") }, 1.4)
          .from(".hide", { opacity: 0, duration: 1.1 }, 1.4);

        const scrubCfg = {
          trigger: ".about",
          start: "top bottom",
          end: "top 10%",
          scrub: 1,
          invalidateOnRefresh: true,
        };

        gsap.fromTo(".about .title-grid--one", { y: 140 }, { y: 0, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".about2", { y: -120, x: -120 }, { y: 0, x: 0, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".about-text", { y: 90 }, { y: -28, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".about3", { x: 65, y: 90 }, { x: 0, y: 0, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".about4", { x: -65, y: 90 }, { x: 0, y: 0, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".about .title-grid--two", { y: 65 }, { y: 0, scrollTrigger: scrubCfg, ease: "none" });
        gsap.fromTo(".more-btn--desktop", { y: 36 }, { y: 0, scrollTrigger: scrubCfg, ease: "none" });
      }
    );

    /* Mobile Hero & About */
    mm.add(
      "(max-width: 768px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from(".showcase-area .site-nav", { y: -16, opacity: 0, duration: 0.5 })
          .from(".mobile-hero-eyebrow", { y: 12, opacity: 0, duration: 0.4 }, 0.1)
          .from(".big-name", { y: 30, opacity: 0, duration: 0.7 }, 0.15)
          .fromTo(
            ".image-wrap",
            { clipPath: "inset(100% 0 0 0)" },
            { clipPath: "inset(0% 0 0 0)", duration: 0.85 },
            0.3
          )
          .from(".mobile-hero-actions", { y: 14, opacity: 0, duration: 0.45 }, 0.6)
          .from(".bottom-section", { y: 10, opacity: 0, duration: 0.45 }, 0.7);

        [
          [".about .title-grid--two", ".about", "top 88%", "top 58%"],
          [".about .about0", ".about", "top 78%", "top 42%"],
          [".about-text", ".about-text", "top 92%", "top 62%"],
          [".more-btn--mobile", ".more-btn--mobile", "top 96%", "top 76%"],
        ].forEach(([target, trigger, start, end], idx) => {
          gsap.fromTo(
            target,
            { y: idx === 0 ? 36 : 24, opacity: 0.25 },
            {
              y: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger,
                start,
                end,
                scrub: 0.8,
                invalidateOnRefresh: true,
              },
            }
          );
        });
      }
    );

    /* Mission, Contact, Board, CTA (once: true so content never disappears) */
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(".mission-grid .card", {
        y: 34,
        opacity: 0,
        duration: 0.65,
        stagger: 0.12,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".mission",
          start: "top 78%",
          once: true,
        },
      });

      gsap
        .timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: {
            trigger: ".contact",
            start: "top 76%",
            once: true,
          },
        })
        .from(
          ".contact .contact-eyebrow, .contact .section-heading, .contact .section-description, .contact .contact-meta",
          { opacity: 0, y: 28, duration: 0.6, stagger: 0.08 }
        )
        .from(
          ".contact .contact-form",
          { opacity: 0, y: 26, duration: 0.7 },
          0.14
        );

      gsap.from(".board .board-flex", {
        y: 38,
        opacity: 0,
        duration: 0.7,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".board",
          start: "top 80%",
          once: true,
        },
      });

      gsap
        .timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: {
            trigger: ".cta",
            start: "top 74%",
            once: true,
          },
        })
        .from(".cta .cta-eyebrow", { opacity: 0, x: -20, duration: 0.45 })
        .from(".cta .cta-line", { y: 44, opacity: 0, stagger: 0.09, duration: 0.6 }, 0.1)
        .from(".cta .cta-block-dark", { y: 44, opacity: 0, duration: 0.55 }, 0.22)
        .fromTo(
          ".cta .cta-img",
          { clipPath: "inset(0 0 0 100%)", scale: 1.08 },
          { clipPath: "inset(0 0 0 0%)", scale: 1, duration: 0.85 },
          0.18
        )
        .from(".cta .cta-join", { opacity: 0, y: 20, duration: 0.45 }, 0.48);
    });

    mm.add("(prefers-reduced-motion: reduce)", () => {
      enableHeroParallax();
    });
  } else {
    enableHeroParallax();
  }

  /* 4. Board Carousel */
  if (typeof Swiper !== "undefined" && document.querySelector("#boardSwiper")) {
    new Swiper("#boardSwiper", {
      slidesPerView: "auto",
      spaceBetween: 24,
      grabCursor: false,
      resistance: true,
      resistanceRatio: 0.85,
      loop: true,
      speed: 800,
      autoplay: prefersReducedMotion
        ? false
        : {
            delay: 3200,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          },
      breakpoints: {
        769: { spaceBetween: 24 },
        0: { spaceBetween: 16 },
      },
    });
  }

  window.initAlumlyFooterAnimation?.();
  window.addEventListener("load", () => {
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  });
})();
