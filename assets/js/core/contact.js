/* ==========================================================================
   ALUMLY — Static-Safe Contact Form Handler
   ========================================================================== */

(function initContactForm() {
  const form = document.querySelector(".contact-form");
  if (!form) return;

  const feedback =
    form.querySelector(".contact-feedback") ||
    (() => {
      const el = document.createElement("p");
      el.className = "contact-feedback";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      form.appendChild(el);
      return el;
    })();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const firstName = String(data.get("firstName") || "").trim();
    const lastName = String(data.get("lastName") || "").trim();
    const email = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (!firstName || !lastName || !email) {
      feedback.textContent = "Please fill in all required fields.";
      feedback.dataset.state = "error";
      return;
    }

    const to = window.ALUMLY_CONFIG?.contactEmail || "contact@alumly.ma";
    const subject = encodeURIComponent(
      `[Alumly] Message from ${firstName} ${lastName}`
    );
    const body = encodeURIComponent(
      `Name: ${firstName} ${lastName}
Email: ${email}

${message}`
    );

    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
    feedback.textContent =
      "Your mail client is opening to send your message. Thank you!";
    feedback.dataset.state = "success";
    form.reset();
  });
})();
