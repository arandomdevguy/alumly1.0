# Alumly v2 — Site vitrine & Drive CPGE LYMED

Version nettoyée, modulable et 100 % statique (sans bundler), directement déployable sur **GitHub Pages** ou **Cloudflare Pages**.

## Arborescence

```text
alumly-v2/
├── index.html                    # Landing page (Hero, About, Mission, Contact, Board, CTA)
├── drive.html                    # Plateforme Alumly Drive (Archives, Auth, Upload, Admin)
└── assets/
    ├── css/
    │   ├── base/                 # tokens.css, reset.css
    │   ├── components/           # cursor.css, buttons.css, navbar.css, contact.css, footer.css
    │   └── pages/                # home.css, drive.css
    ├── js/
    │   ├── config.js             # Configuration Supabase, Cloudflare R2 et email de contact
    │   ├── core/                 # cursor.js, contact.js, footer.js
    │   └── pages/                # home.js, drive.js
    ├── fonts/bizantheum/         # Bizantheum.otf
    └── img/                      # brand/, hero/, campus/, board/
```

## Configuration

Modifier `assets/js/config.js` si besoin (URL Supabase, clé publique, Worker R2, email de contact du bureau).
