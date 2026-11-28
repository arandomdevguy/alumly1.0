/* ==========================================================================
   ALUMLY DRIVE — Application Controller (Alpine.js, Supabase, R2, GSAP)
   ========================================================================== */

(function initDrivePage() {
  const cfg = window.ALUMLY_CONFIG || {};
  const sbClient =
    window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey
      ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
      : null;

  document.addEventListener("alpine:init", () => {
    Alpine.data("alumlyApp", () => ({
      currentView: "drive",
      isLoading: false,
      isLoadingResources: true,
      currentUser: null,
      mobileNavOpen: false,

      /* Auth Modal */
      isAuthModalOpen: false,
      authTab: "login",
      loginEmail: "",
      loginPassword: "",
      loginError: "",
      regError: "",
      registerSubmitted: false,
      regForm: {
        name: "",
        email: "",
        password: "",
        filiere: "MPSI / MP",
        promo: "2026",
      },

      /* Upload Modal */
      isUploadModalOpen: false,
      uploadError: "",
      newResource: {
        title: "",
        description: "",
        matiere: "maths",
        filiere: "MPSI / MP",
        type: "Fiches",
        tags: "",
      },

      /* Admin Panel state */
      adminTab: "drive",
      confirmingRequestId: null,
      confirmingAlumniDeleteId: null,
      alumniRequests: [],

      /* Filters & Sorting */
      viewMode: "grid",
      searchQuery: "",
      selectedFiliere: "Tous",
      selectedMatiere: "all",
      selectedType: "Tous",
      onlyStarred: false,
      onlyMyPublications: false,
      sortBy: "stars",

      /* Data */
      resources: [],
      registrationRequests: [],
      userStarredIds: new Set(),
      toastTimer: null,

      filieres: ["Tous", "MP2I / MPI", "MPSI / MP", "PCSI / PC", "PSI"],
      matieres: [
        { id: "all", label: "Toutes les matières", icon: "📚" },
        { id: "maths", label: "Mathématiques", icon: "📐" },
        { id: "physique", label: "Physique & Chimie", icon: "⚡" },
        { id: "info", label: "Informatique", icon: "💻" },
        { id: "francais", label: "Français-Philo", icon: "📖" },
        { id: "anglais", label: "Anglais", icon: "🌍" },
      ],
      types: ["Tous", "Fiches", "DS / Concours", "Cours", "Exercices / TD"],

      async init() {
        this.$watch("isAuthModalOpen", () => this.syncBodyScroll());
        this.$watch("isUploadModalOpen", () => this.syncBodyScroll());
        this.$watch("currentView", () => this.refreshScrollTriggers());

        if (!sbClient) {
          this.isLoadingResources = false;
          this.showToast("Configuration Supabase manquante.", "error");
          return;
        }

        const {
          data: { session },
        } = await sbClient.auth.getSession();

        if (session?.user) {
          await this.fetchUserProfile(session.user);
        }
        await this.loadResources();

        sbClient.auth.onAuthStateChange(async (event, nextSession) => {
          if (event === "INITIAL_SESSION") return;
          if (nextSession?.user) {
            await this.fetchUserProfile(nextSession.user);
          } else {
            this.currentUser = null;
            this.registrationRequests = [];
            this.alumniRequests = [];
            this.userStarredIds = new Set();
            if (this.currentView === "admin") this.currentView = "drive";
          }
          await this.loadResources();
        });
      },

      syncBodyScroll() {
        const modalOpen = this.isAuthModalOpen || this.isUploadModalOpen;
        document.body.classList.toggle("modal-open", modalOpen);
      },

      closeAllModals() {
        this.isAuthModalOpen = false;
        this.isUploadModalOpen = false;
        this.mobileNavOpen = false;
        this.confirmingRequestId = null;
        this.confirmingAlumniDeleteId = null;
      },

      refreshScrollTriggers() {
        this.$nextTick(() => {
          if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
        });
      },

      get hasActiveFilters() {
        return (
          this.searchQuery.trim() !== "" ||
          this.selectedMatiere !== "all" ||
          this.selectedFiliere !== "Tous" ||
          this.selectedType !== "Tous" ||
          this.onlyStarred ||
          this.onlyMyPublications
        );
      },

      resetFilters() {
        this.onlyMyPublications = false;
        this.selectedMatiere = "all";
        this.selectedType = "Tous";
        this.selectedFiliere = "Tous";
        this.onlyStarred = false;
        this.searchQuery = "";
      },

      goToDrive() {
        this.currentView = "drive";
        this.resetFilters();
      },

      openAdminPanel(tab = "drive") {
        if (this.currentUser?.role !== "admin") return;
        this.adminTab = tab;
        this.currentView = "admin";
        this.confirmingRequestId = null;
        this.confirmingAlumniDeleteId = null;
        this.loadRegistrationRequests();
        this.loadAlumniRequests();
      },

      showMyResources() {
        if (!this.currentUser) {
          this.openAuthModal("login");
          return;
        }
        this.currentView = "drive";
        this.resetFilters();
        this.onlyMyPublications = true;
      },

      async fetchUserProfile(user) {
        try {
          const { data } = await sbClient
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

          this.currentUser = data
            ? {
                id: user.id,
                name: data.full_name,
                email: user.email,
                role: data.role,
                filiere: data.filiere,
                promo: data.promo,
              }
            : {
                id: user.id,
                name: user.email.split("@")[0],
                email: user.email,
                role: "student",
              };

          if (this.currentUser.role === "admin") {
            await Promise.all([
              this.loadRegistrationRequests(),
              this.loadAlumniRequests(),
            ]);
          }
        } catch (err) {
          console.error("Erreur profil :", err);
        }
      },

      async handleLogin() {
        this.loginError = "";
        this.isLoading = true;
        try {
          const { error } = await sbClient.auth.signInWithPassword({
            email: this.loginEmail.toLowerCase().trim(),
            password: this.loginPassword,
          });
          if (error) throw error;
          this.isAuthModalOpen = false;
          this.loginPassword = "";
          this.showToast("Connexion réussie !");
        } catch (err) {
          this.loginError = err.message || "Identifiants incorrects.";
        } finally {
          this.isLoading = false;
        }
      },

      async logout() {
        if (sbClient) await sbClient.auth.signOut();
        this.currentUser = null;
        this.userStarredIds = new Set();
        this.goToDrive();
        this.showToast("Déconnexion effectuée.");
      },

      async loadResources() {
        if (!sbClient) return;
        this.isLoadingResources = true;
        try {
          const [resQuery, starsQuery] = await Promise.all([
            sbClient
              .from("resources")
              .select("*")
              .order("stars", { ascending: false }),
            this.currentUser
              ? sbClient
                  .from("user_stars")
                  .select("resource_id")
                  .eq("user_id", this.currentUser.id)
              : Promise.resolve({ data: [] }),
          ]);

          if (resQuery.error) throw resQuery.error;

          this.userStarredIds = new Set(
            (starsQuery.data || []).map((s) => s.resource_id)
          );
          this.resources = (resQuery.data || []).map((r) => ({
            ...r,
            isStarred: this.userStarredIds.has(r.id),
          }));
        } catch (err) {
          console.error("Erreur chargement ressources :", err);
          this.showToast("Impossible de charger les ressources.", "error");
        } finally {
          this.isLoadingResources = false;
          this.refreshScrollTriggers();
        }
      },

      async toggleStar(item) {
        if (!this.currentUser) {
          this.openAuthModal("login");
          return;
        }

        const prevStarred = item.isStarred;
        const prevCount = item.stars || 0;
        item.isStarred = !prevStarred;
        item.stars = Math.max(0, prevCount + (item.isStarred ? 1 : -1));

        try {
          if (item.isStarred) {
            this.userStarredIds.add(item.id);
            const { error } = await sbClient
              .from("user_stars")
              .insert({ user_id: this.currentUser.id, resource_id: item.id });
            if (error) throw error;
          } else {
            this.userStarredIds.delete(item.id);
            const { error } = await sbClient
              .from("user_stars")
              .delete()
              .match({ user_id: this.currentUser.id, resource_id: item.id });
            if (error) throw error;
          }

          const { error: updateErr } = await sbClient
            .from("resources")
            .update({ stars: item.stars })
            .eq("id", item.id);
          if (updateErr) throw updateErr;
        } catch (err) {
          item.isStarred = prevStarred;
          item.stars = prevCount;
          if (prevStarred) this.userStarredIds.add(item.id);
          else this.userStarredIds.delete(item.id);
          this.showToast("Erreur lors de la mise à jour du favori.", "error");
        }
      },

      async triggerDownload(item) {
        item.downloads = (item.downloads || 0) + 1;
        this.showToast(`Ouverture de : ${item.title}`);
        try {
          await sbClient
            .from("resources")
            .update({ downloads: item.downloads })
            .eq("id", item.id);
        } catch (err) {
          console.error("Erreur compteur téléchargement :", err);
        }
      },

      async handleUploadResource(event) {
        this.uploadError = "";
        const fileInput = event.target.querySelector('input[type="file"]');
        const file = fileInput?.files[0];

        if (!file || !this.newResource.title.trim()) {
          this.uploadError =
            "Veuillez renseigner un titre et sélectionner un fichier PDF.";
          return;
        }

        this.isLoading = true;
        try {
          const uploadRes = await fetch(cfg.r2WorkerUrl, {
            method: "POST",
            headers: {
              "Content-Type": file.type || "application/pdf",
              "X-File-Name": encodeURIComponent(file.name),
              "X-File-Type": file.type || "application/pdf",
            },
            body: file,
          });

          if (!uploadRes.ok) {
            const errData = await uploadRes.json().catch(() => ({}));
            throw new Error(
              errData.error || "Échec de l'envoi vers Cloudflare R2."
            );
          }

          const { publicUrl } = await uploadRes.json();
          const tagsArray = this.newResource.tags
            ? this.newResource.tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
            : [];

          const { error: dbError } = await sbClient.from("resources").insert({
            title: this.newResource.title.trim(),
            description: this.newResource.description.trim(),
            matiere: this.newResource.matiere,
            filiere: this.newResource.filiere,
            type: this.newResource.type,
            author: this.currentUser?.name || "Anonyme",
            year: new Date().getFullYear().toString(),
            file_url: publicUrl,
            tags: tagsArray,
          });

          if (dbError) throw dbError;

          this.isUploadModalOpen = false;
          this.newResource = {
            title: "",
            description: "",
            matiere: "maths",
            filiere: "MPSI / MP",
            type: "Fiches",
            tags: "",
          };
          if (fileInput) fileInput.value = "";
          await this.loadResources();
          this.showToast("Ressource publiée avec succès !");
        } catch (err) {
          console.error("Erreur upload :", err);
          this.uploadError = err.message || "Échec du téléversement.";
        } finally {
          this.isLoading = false;
        }
      },

      async submitRegistrationRequest(event) {
        this.regError = "";
        const fileInput = event.target.querySelector('input[type="file"]');
        const file = fileInput?.files[0];

        if (
          !this.regForm.name.trim() ||
          !this.regForm.email.trim() ||
          !this.regForm.password ||
          !file
        ) {
          this.regError =
            "Remplissez tous les champs et joignez votre justificatif.";
          return;
        }
        if (this.regForm.password.length < 6) {
          this.regError =
            "Le mot de passe doit contenir au moins 6 caractères.";
          return;
        }

        this.isLoading = true;
        try {
          const fileExt = file.name.split(".").pop();
          const cleanName = this.regForm.name
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, "_");
          const filePath = `justificatifs/${Date.now()}_${cleanName}.${fileExt}`;

          const { error: uploadError } = await sbClient.storage
            .from("proofs")
            .upload(filePath, file);
          if (uploadError) throw uploadError;

          const { error: dbError } = await sbClient
            .from("registration_requests")
            .upsert(
              {
                full_name: this.regForm.name.trim(),
                email: this.regForm.email.toLowerCase().trim(),
                password: this.regForm.password,
                filiere: this.regForm.filiere,
                promo: parseInt(this.regForm.promo, 10),
                proof_url: filePath,
                status: "pending",
              },
              { onConflict: "email" }
            );
          if (dbError) throw dbError;

          this.regForm.password = "";
          if (fileInput) fileInput.value = "";
          this.registerSubmitted = true;
        } catch (err) {
          console.error("Erreur soumission :", err);
          this.regError = err.message || "Erreur lors de la soumission.";
        } finally {
          this.isLoading = false;
        }
      },

      async loadRegistrationRequests() {
        if (!sbClient) return;
        try {
          const { data, error } = await sbClient
            .from("registration_requests")
            .select("*")
            .order("created_at", { ascending: false });
          if (error) throw error;
          this.registrationRequests = data || [];
        } catch (err) {
          console.error("Erreur demandes :", err);
        }
      },

      get pendingCount() {
        return this.registrationRequests.filter((r) => r.status === "pending")
          .length;
      },

      get alumniPendingCount() {
        return this.alumniRequests.filter((r) => r.status === "pending").length;
      },

      get totalPendingCount() {
        return this.pendingCount + this.alumniPendingCount;
      },

      async loadAlumniRequests() {
        if (!sbClient) return;
        try {
          const { data, error } = await sbClient
            .from("alumni_directory")
            .select("*")
            .order("created_at", { ascending: false });
          if (error) throw error;
          this.alumniRequests = data || [];
        } catch (err) {
          console.warn("Table alumni_directory non disponible ou erreur :", err.message);
        }
      },

      async updateAlumniStatus(req, nextStatus) {
        if (!sbClient) return;
        try {
          const { error } = await sbClient
            .from("alumni_directory")
            .update({ status: nextStatus })
            .eq("id", req.id);
          if (error) throw error;
          req.status = nextStatus;
          this.showToast(
            nextStatus === "approved"
              ? `${req.full_name} publié(e) dans l'annuaire Alumni !`
              : `Demande Alumni de ${req.full_name} refusée.`
          );
        } catch (err) {
          this.showToast("Erreur : " + err.message, "error");
        }
      },

      async deleteAlumniRequest(req) {
        if (!sbClient) return;
        if (this.confirmingAlumniDeleteId !== req.id) {
          this.confirmingAlumniDeleteId = req.id;
          return;
        }
        this.confirmingAlumniDeleteId = null;
        try {
          const { error } = await sbClient
            .from("alumni_directory")
            .delete()
            .eq("id", req.id);
          if (error) throw error;
          this.alumniRequests = this.alumniRequests.filter(
            (r) => r.id !== req.id
          );
          this.showToast("Fiche alumni supprimée.");
        } catch (err) {
          this.showToast("Erreur : " + err.message, "error");
        }
      },

      async approveRequest(req) {
        if (this.confirmingRequestId !== req.id) {
          this.confirmingRequestId = req.id;
          return;
        }
        this.confirmingRequestId = null;
        this.isLoading = true;
        try {
          const { error } = await sbClient.functions.invoke("approve-user", {
            body: { requestId: req.id },
          });
          if (error) throw error;
          req.status = "approved";
          this.showToast(`Compte validé pour ${req.full_name} !`);
        } catch (err) {
          console.error("Erreur validation :", err);
          this.showToast("Échec de l'approbation : " + err.message, "error");
        } finally {
          this.isLoading = false;
        }
      },

      async rejectRequest(req) {
        this.confirmingRequestId = null;
        try {
          const { error } = await sbClient
            .from("registration_requests")
            .update({ status: "rejected" })
            .eq("id", req.id);
          if (error) throw error;
          req.status = "rejected";
          this.showToast("Demande refusée.");
        } catch (err) {
          this.showToast("Erreur : " + err.message, "error");
        }
      },

      async previewProof(req) {
        try {
          const { data, error } = await sbClient.storage
            .from("proofs")
            .createSignedUrl(req.proof_url, 60);
          if (error) throw error;
          window.open(data.signedUrl, "_blank", "noopener,noreferrer");
        } catch (err) {
          this.showToast(
            "Impossible d'ouvrir le justificatif : " + err.message,
            "error"
          );
        }
      },

      openAuthModal(tab) {
        this.authTab = tab;
        this.registerSubmitted = false;
        this.loginError = "";
        this.regError = "";
        this.isAuthModalOpen = true;
      },

      openUploadModal() {
        this.uploadError = "";
        this.isUploadModalOpen = true;
      },

      getStatusLabel(status) {
        return (
          {
            pending: "En attente",
            approved: "Approuvé",
            rejected: "Rejeté",
          }[status] || status
        );
      },

      filteredResources() {
        const query = this.searchQuery.toLowerCase().trim();
        const list = this.resources.filter((item) => {
          const matchQuery =
            !query ||
            item.title?.toLowerCase().includes(query) ||
            item.description?.toLowerCase().includes(query) ||
            item.author?.toLowerCase().includes(query) ||
            item.tags?.some((t) => t.toLowerCase().includes(query));

          const matchMatiere =
            this.selectedMatiere === "all" ||
            item.matiere === this.selectedMatiere;
          const matchType =
            this.selectedType === "Tous" || item.type === this.selectedType;
          const matchFiliere =
            this.selectedFiliere === "Tous" ||
            item.filiere === this.selectedFiliere ||
            item.filiere === "Tous";
          const matchStarred = !this.onlyStarred || item.isStarred;
          const matchMyPubs =
            !this.onlyMyPublications ||
            (this.currentUser && item.author === this.currentUser.name);

          return (
            matchQuery &&
            matchMatiere &&
            matchType &&
            matchFiliere &&
            matchStarred &&
            matchMyPubs
          );
        });

        if (this.sortBy === "stars") {
          list.sort((a, b) => (b.stars || 0) - (a.stars || 0));
        } else if (this.sortBy === "downloads") {
          list.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
        } else if (this.sortBy === "recent") {
          list.sort(
            (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
          );
        }
        return list;
      },

      countByMatiere(matiereId) {
        if (matiereId === "all") return this.resources.length;
        return this.resources.filter((r) => r.matiere === matiereId).length;
      },

      getMatiereLabel(id) {
        const mat = this.matieres.find((m) => m.id === id);
        return mat ? mat.label : id;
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

  /* Drive Hero Animation & Cmd/Ctrl+K shortcut */
  const onReady = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (typeof gsap !== "undefined" && !prefersReduced) {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".drive-showcase .site-nav", { y: -18, opacity: 0, duration: 0.65 })
        .from(".comment-hero", { y: 14, opacity: 0, duration: 0.5 }, "-=0.4")
        .from(".drive-showcase .big-name", { y: 34, opacity: 0, duration: 0.75 }, "-=0.35")
        .from(".drive-hero-desc", { y: 16, opacity: 0, duration: 0.55 }, "-=0.4")
        .from(".scroll-indicator", { opacity: 0, duration: 0.45 }, "-=0.3")
        .from(".drive-showcase .bottom-section", { y: 12, opacity: 0, duration: 0.45 }, "-=0.35");
    }

    window.initAlumlyFooterAnimation?.();

    window.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector(".drive-search-box input")?.focus();
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();
