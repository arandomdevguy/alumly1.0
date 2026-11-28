# Alumly — LYMED Alumni Network & CPGE Resource Platform

[![Static Site](https://img.shields.io/badge/architecture-zero--build%20static-14202e?style=flat-square)](#architecture)
[![Frontend](https://img.shields.io/badge/frontend-HTML%20%7C%20CSS%20%7C%20Alpine.js%20%7C%20GSAP-1b2b3d?style=flat-square)](#tech-stack)
[![Backend](https://img.shields.io/badge/backend-Supabase%20%2B%20Cloudflare%20R2-3ecf8e?style=flat-square)](#tech-stack)

**Alumly** is the web platform of the alumni association of **Lycée Méditerranéen (LYMED)** in Martil, Morocco. Built to bridge current *Classes Préparatoires aux Grandes Écoles* (CPGE) students and graduates across top engineering schools, it combines an editorial landing page, a gated academic archive (**Alumly Drive**), a verified **Alumni Directory**, and a role-based **Admin Moderation Panel**.

> **Live Demo:** https://arandomdevguy.github.io/alumly1.0/index.html
> 
> **Screenshots:** _
<img width="905" height="469" alt="hero" src="https://github.com/user-attachments/assets/8b50501e-762a-48b5-87fe-d44c56c33ab7" />
<img width="902" height="470" alt="archive" src="https://github.com/user-attachments/assets/da268425-cf98-4046-8d91-4a0c2d233966" />
<img width="905" height="474" alt="alumni" src="https://github.com/user-attachments/assets/6dfcd9c2-2a2f-468e-bbeb-92ec7e25802e" />


---

## Key Features

### 1. Editorial Landing Page (`index.html`)
* **Responsive Showcase & Storytelling:** Custom editorial typography (*Bizantheum* + *Poppins*), desktop scroll-linked choreography via GSAP `ScrollTrigger`, and an interactive board carousel powered by Swiper.js.
* **Accessible Motion & UX:** Full `prefers-reduced-motion` support, GPU-composited custom cursor (`translate3d` + `requestAnimationFrame`) automatically disabled on touch devices, and keyboard-accessible navigation.

### 2. Alumly Drive — Academic Archive (`drive.html`)
* **Curated CPGE Knowledge Base:** Houses past exam papers, oral debriefs, and study sheets (X-ENS, Mines-Ponts, Centrale-Supélec, CCINP) organized by track (*MPSI/MP, MP2I/MPI, PCSI/PC, PSI*), subject, and document format.
* **Instant Client-Side Filtering & Search:** Multi-criteria filtering, grid/table view toggle, favorites filter, personal publications view, and `⌘K` / `Ctrl+K` quick search across titles, descriptions, authors, and tags.
* **Decoupled File Storage Pipeline:** Authenticated members upload PDFs through a dedicated **Cloudflare Worker** directly into **Cloudflare R2** object storage, keeping heavy binary egress off the database tier while storing structured metadata and download/star counters in PostgreSQL.
* **Optimistic UI:** Real-time starring/bookmarking with automatic state rollback on network or permission failure, plus skeleton loading states.

### 3. Verified Alumni Directory (`alumni.html`)
* **Privacy-First Profiles:** Displays strictly essential networking fields—full name, graduating promo, engineering school, and LinkedIn profile link.
* **Accent-Insensitive Search:** Normalized (`NFD`) search by alumnus name or school (e.g., querying `centralesupelec` matches `CentraleSupélec`) alongside promo filtering and sorting.
* **Self-Service Onboarding:** Graduates can submit a directory request with strict LinkedIn URL validation; submissions enter a `pending` queue until verified by an administrator.

### 4. Security & Admin Moderation
* **Manual Identity Verification:** Drive account requests require an enrollment certificate or student proof uploaded to a private Supabase Storage bucket (`proofs`), inspected via short-lived signed URLs (`60s` TTL).
* **Centralized Admin Panel:** Two-tab administration dashboard inside `drive.html` (Drive registrations + Alumni Directory moderation) plus inline moderation directly on `alumni.html`. Account approval triggers a Supabase Edge Function (`approve-user`).
* **Database-Enforced Authorization:** Admin elevation is impossible from the client—privileges are controlled exclusively in Supabase (`profiles.role = 'admin'`) and enforced via PostgreSQL **Row Level Security (RLS)** policies.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Semantic HTML5, Modular CSS3 (Design Tokens), Vanilla ES6+, Alpine.js 3 |
| **Motion & UI** | GSAP 3 + ScrollTrigger, Swiper 11, Boxicons, IntersectionObserver |
| **Backend & Auth** | Supabase (PostgreSQL, Auth, Row Level Security, Private Storage, Edge Functions) |
| **Object Storage** | Cloudflare R2 via a custom Cloudflare Worker upload signer |
| **Deployment** | Zero-build static hosting (GitHub Pages / Cloudflare Pages) |

---

## Architecture & Project Structure

The codebase uses a **zero-bundler modular architecture** to eliminate build overhead and CSS specificity conflicts between pages:

```text
.
├── index.html                        # Editorial landing page
├── drive.html                        # Academic resource archive, auth & central admin panel
├── alumni.html                       # Verified alumni directory & join request flow
├── supabase/
│   └── alumni_directory.sql          # Schema, indexes & RLS policies for the alumni directory
└── assets/
    ├── css/
    │   ├── base/
    │   │   ├── tokens.css            # Palette, typography, spacing & z-index design tokens
    │   │   └── reset.css             # Reset, selection states & shared editorial ornaments
    │   ├── components/               # Reusable UI modules (navbar, buttons, contact, footer, cursor)
    │   └── pages/                    # Page-scoped stylesheets (home.css, drive.css, alumni.css)
    ├── js/
    │   ├── config.js                 # Centralized Supabase, R2 Worker & contact configuration
    │   ├── core/                     # Shared modules (cursor.js, contact.js, footer.js)
    │   └── pages/                    # Page controllers (home.js, drive.js, alumni.js)
    ├── fonts/bizantheum/             # Display typeface
    └── img/                          # Optimized WebP/PNG assets grouped by domain
