# Alumly v3 — Site vitrine, Drive & Annuaire Alumnis LYMED

Version statique, modulaire et sans bundler, prête pour **GitHub Pages** ou **Cloudflare Pages**.

## Arborescence

```text
alumly-v3/
├── index.html                    # Landing page (Hero, About, Mission, Contact, Board, CTA)
├── alumni.html                   # Annuaire officiel des Alumnis + demande d'adhésion + modération admin
├── drive.html                    # Alumly Drive (Archives, Auth, Upload R2, Panel Admin central)
├── supabase/
│   └── alumni_directory.sql      # Script SQL + RLS à exécuter dans Supabase pour l'annuaire
└── assets/
    ├── css/
    │   ├── base/                 # tokens.css, reset.css
    │   ├── components/           # cursor.css, buttons.css, navbar.css, contact.css, footer.css
    │   └── pages/                # home.css, drive.css, alumni.css
    ├── js/
    │   ├── config.js             # Configuration Supabase, Cloudflare R2 et email de contact
    │   ├── core/                 # cursor.js, contact.js, footer.js
    │   └── pages/                # home.js, drive.js, alumni.js
    ├── fonts/bizantheum/         # Bizantheum.otf
    └── img/                      # brand/, hero/, campus/, board/
```

## Installation de la table Annuaire dans Supabase

1. Ouvre ton projet Supabase → **SQL Editor** → **New query**.
2. Colle et exécute le contenu de `supabase/alumni_directory.sql`.
3. Les demandes envoyées depuis `alumni.html` arrivent en statut `pending` et sont validables uniquement par un compte ayant `role = 'admin'` dans `profiles` (depuis `drive.html` → **Panel Admin → Annuaire Alumni** ou directement depuis le bouton **Modération** sur `alumni.html`).
