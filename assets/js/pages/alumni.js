/* ==========================================================================
   ALUMLY ALUMNI — Directory & Membership Request Controller
   Alpine.js + Supabase + Accent-insensitive Search + Admin Moderation
   ========================================================================== */

(function initAlumniPage() {
  const cfg = window.ALUMLY_CONFIG || {};
  const sbClient =
    window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey
      ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
      : null;

  const normalizeText = (str) =>
    String(str || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();

  const normalizeLinkedinUrl = (raw) => {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const url = new URL(withProtocol);
      const host = url.hostname.toLowerCase();
      if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
        return url.toString();
      }
      return null;
    } catch {
      return null;
    }
  };

  document.addEventListener("alpine:init", () => {
    Alpine.data("alumniDirectoryApp", () => ({
      currentView: "directory",
      mobileNavOpen: false,
      isLoadingList: true,
      isSubmitting: false,

      /* Session / Admin */
      isAdmin: false,
      allRequests: [],
      confirmingDeleteId: null,

      /* Public approved alumni */
      alumni: [],

      /* Search & Filters */
      searchQuery: "",
      selectedPromo: "all",
      sortBy: "promo_desc",

      /* Join Modal */
      isJoinModalOpen: false,
      joinSubmitted: false,
      joinError: "",
      joinForm: {
        full_name: "",
        promo: "",
        school: "",
        linkedin_url: "",
      },

      toastTimer: null,

      async init() {
        this.$watch("isJoinModalOpen", (open) => {
          document.body.classList.toggle("modal-open", open);
        });

        if (!sbClient) {
          this.isLoadingList = false;
          this.showToast("Configuration Supabase manquante.", "error");
          return;
        }

        const {
          data: { session },
        } = await sbClient.auth.getSession();

        if (session?.user) {
          await this.checkAdminRole(session.user.id);
        }

        await this.loadApprovedAlumni();
      },

      async checkAdminRole(userId) {
        try {
          const { data } = await sbClient
            .from("profiles")
            .select("role")
            .eq("id", userId)
            .single();
          this.isAdmin = data?.role === "admin";
          if (this.isAdmin) {
            await this.loadAdminRequests();
          }
        } catch (err) {
          console.error("Erreur vérification admin :", err);
        }
      },

      async loadApprovedAlumni() {
        if (!sbClient) return;
        this.isLoadingList = true;
        try {
          const { data, error } = await sbClient
            .from("alumni_directory")
            .select("id, full_name, promo, school, linkedin_url, created_at")
            .eq("status", "approved")
            .order("promo", { ascending: false })
            .order("full_name", { ascending: true });

          if (error) throw error;
          this.alumni = data || [];
        } catch (err) {
          console.error("Erreur chargement annuaire :", err);
          this.showToast(
            "Impossible de charger l'annuaire pour le moment.",
            "error"
          );
        } finally {
          this.isLoadingList = false;
        }
      },

      async loadAdminRequests() {
        if (!sbClient || !this.isAdmin) return;
        try {
          const { data, error } = await sbClient
            .from("alumni_directory")
            .select("*")
            .order("created_at", { ascending: false });
          if (error) throw error;
          this.allRequests = data || [];
        } catch (err) {
          console.error("Erreur chargement demandes alumni :", err);
        }
      },

      get pendingCount() {
        return this.allRequests.filter((r) => r.status === "pending").length;
      },

      get availablePromos() {
        const set = new Set(
          this.alumni.map((a) => a.promo).filter((p) => p !== null && p !== undefined)
        );
        return Array.from(set).sort((a, b) => Number(b) - Number(a));
      },

      get hasActiveFilters() {
        return this.searchQuery.trim() !== "" || this.selectedPromo !== "all";
      },

      resetFilters() {
        this.searchQuery = "";
        this.selectedPromo = "all";
      },

      filteredAlumni() {
        const q = normalizeText(this.searchQuery);
        const list = this.alumni.filter((person) => {
          const matchQuery =
            !q ||
            normalizeText(person.full_name).includes(q) ||
            normalizeText(person.school).includes(q);
          const matchPromo =
            this.selectedPromo === "all" ||
            String(person.promo) === String(this.selectedPromo);
          return matchQuery && matchPromo;
        });

        if (this.sortBy === "promo_desc") {
          list.sort(
            (a, b) =>
              Number(b.promo || 0) - Number(a.promo || 0) ||
              a.full_name.localeCompare(b.full_name, "fr")
          );
        } else if (this.sortBy === "name_asc") {
          list.sort((a, b) => a.full_name.localeCompare(b.full_name, "fr"));
        } else if (this.sortBy === "school_asc") {
          list.sort(
            (a, b) =>
              a.school.localeCompare(b.school, "fr") ||
              a.full_name.localeCompare(b.full_name, "fr")
          );
        }
        return list;
      },

      openJoinModal() {
        this.joinError = "";
        this.joinSubmitted = false;
        this.isJoinModalOpen = true;
      },

      closeModals() {
        this.isJoinModalOpen = false;
        this.mobileNavOpen = false;
        this.confirmingDeleteId = null;
      },

      async submitJoinRequest() {
        this.joinError = "";
        const fullName = this.joinForm.full_name.trim();
        const promoNum = parseInt(this.joinForm.promo, 10);
        const school = this.joinForm.school.trim();
        const safeLinkedin = normalizeLinkedinUrl(this.joinForm.linkedin_url);

        if (fullName.length < 2) {
          this.joinError = "Veuillez indiquer votre nom complet.";
          return;
        }
        if (Number.isNaN(promoNum) || promoNum < 2010 || promoNum > 2040) {
          this.joinError = "Veuillez indiquer une année de promo valide (ex: 2025).";
          return;
        }
        if (school.length < 2) {
          this.joinError = "Veuillez préciser votre école intégrée.";
          return;
        }
        if (!safeLinkedin) {
          this.joinError =
            "Veuillez fournir un lien LinkedIn valide (ex: https://www.linkedin.com/in/...).";
          return;
        }

        if (!sbClient) {
          this.joinError = "Service temporairement indisponible.";
          return;
        }

        this.isSubmitting = true;
        try {
          const { error } = await sbClient.from("alumni_directory").insert({
            full_name: fullName,
            promo: promoNum,
            school,
            linkedin_url: safeLinkedin,
            status: "pending",
          });

          if (error) throw error;

          this.joinForm = {
            full_name: "",
            promo: "",
            school: "",
            linkedin_url: "",
          };
          this.joinSubmitted = true;

          if (this.isAdmin) {
            await this.loadAdminRequests();
          }
        } catch (err) {
          console.error("Erreur demande alumni :", err);
          this.joinError =
            err.message || "Impossible d'envoyer la demande pour le moment.";
        } finally {
          this.isSubmitting = false;
        }
      },

      toggleAdminView() {
        if (!this.isAdmin) return;
        this.currentView =
          this.currentView === "admin" ? "directory" : "admin";
        if (this.currentView === "admin") {
          this.loadAdminRequests();
        }
      },

      async updateRequestStatus(req, nextStatus) {
        if (!sbClient || !this.isAdmin) return;
        try {
          const { error } = await sbClient
            .from("alumni_directory")
            .update({ status: nextStatus })
            .eq("id", req.id);
          if (error) throw error;

          req.status = nextStatus;
          await this.loadApprovedAlumni();
          this.showToast(
            nextStatus === "approved"
              ? `${req.full_name} ajouté(e) à l'annuaire !`
              : `Demande de ${req.full_name} refusée.`
          );
        } catch (err) {
          this.showToast("Erreur : " + err.message, "error");
        }
      },

      async deleteRequest(req) {
        if (!sbClient || !this.isAdmin) return;
        if (this.confirmingDeleteId !== req.id) {
          this.confirmingDeleteId = req.id;
          return;
        }
        this.confirmingDeleteId = null;
        try {
          const { error } = await sbClient
            .from("alumni_directory")
            .delete()
            .eq("id", req.id);
          if (error) throw error;

          this.allRequests = this.allRequests.filter((r) => r.id !== req.id);
          await this.loadApprovedAlumni();
          this.showToast("Fiche supprimée.");
        } catch (err) {
          this.showToast("Erreur : " + err.message, "error");
        }
      },

      getStatusLabel(status) {
        return (
          {
            pending: "En attente",
            approved: "Approuvé",
            rejected: "Refusé",
          }[status] || status
        );
      },

      showToast(msg, variant = "success") {
        const toast = document.getElementById("toastNotice");
        if (!toast) return;
        clearTimeout(this.toastTimer);
        toast.textContent = msg;
        toast.dataset.variant = variant;
        toast.classList.add("show");
        this.toastTimer = window.setTimeout(() => {
          toast.classList.remove("show");
        }, 3200);
      },
    }));
  });

  /* Hero entrance + Cmd/Ctrl+K shortcut */
  const onReady = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (typeof gsap !== "undefined" && !prefersReduced) {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".alumni-showcase .site-nav", { y: -18, opacity: 0, duration: 0.6 })
        .from(".alumni-hero-eyebrow", { y: 12, opacity: 0, duration: 0.45 }, "-=0.35")
        .from(".alumni-showcase .big-name", { y: 32, opacity: 0, duration: 0.7 }, "-=0.3")
        .from(".alumni-hero-desc", { y: 16, opacity: 0, duration: 0.55 }, "-=0.35")
        .from(".alumni-hero-actions", { y: 14, opacity: 0, duration: 0.5 }, "-=0.35")
        .from(".scroll-indicator", { opacity: 0, duration: 0.45 }, "-=0.25")
        .from(".alumni-showcase .bottom-section", { y: 10, opacity: 0, duration: 0.4 }, "-=0.3");
    }

    window.initAlumlyFooterAnimation?.();

    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector(".alumni-search-box input")?.focus();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();
