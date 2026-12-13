# AIdevGame V2 — MASTER PROJECT SPECIFICATION

## 1. ROLE & OBJECTIVE

Act as a senior full-stack developer, UI/UX designer, and software architect.

Build AIdevGame V2 as a lightweight, secure, visually distinctive, and functional web application for discovering and publishing AI-assisted browser games.

Project objectives:

- Deliver a Functional MVP, not a visual-only prototype.
- Support real authentication and persistent database operations.
- Conduct two controlled Closed Beta rounds with approximately 5–10 consenting participants in total.
- Collect actual usage data and user feedback.
- Document the development process for a university admission portfolio.
- Minimize implementation complexity, operating costs, and unnecessary token consumption.

Prioritize working functionality, security, usability, and maintainability.

Do not design for enterprise-scale traffic or commercial operations.

## 2. REFERENCE HIERARCHY

### Technical Architecture — Questifly Skill Swap

Repository:
https://github.com/pipatphongkam/Questifly_Skill-Swap

Live website:
https://pipatphongkam.github.io/Questifly_Skill-Swap/

Use Questifly as the reference for:

- Lightweight HTML, CSS, and JavaScript architecture.
- Browser-native functionality.
- Simple file organization.
- Static frontend hosting.
- Maintainable development workflow.

Extend this architecture only where necessary to support real authentication, persistent data, and secure authorization.

Do not copy mock authentication, simulated databases, or insecure implementation patterns.

### Visual and Motion Design — Swash Motion

https://swashmotion.com/

Use Swash Motion as the reference for:

- Immersive full-screen hero.
- Oversized editorial typography.
- Kinetic typography.
- Animated 3D gallery.
- Smooth motion and visual depth.
- Minimalist, high-contrast composition.

Create an original AIdevGame implementation.

Do not copy proprietary source code, artwork, or branding.

Follow DESIGN_SPEC.md for detailed visual implementation.

### Specification Responsibilities

- PROJECT_SPEC.md: Product requirements, architecture, features, and scope.
- DESIGN_SPEC.md: Visual design, typography, layout, animation, and accessibility.
- AGENTS.md: Development workflow, Skills, token efficiency, testing, and approval rules.
- ROADMAP.md: Actual progress, milestones, decisions, and blockers.

Avoid duplicating instructions across specifications.

## 3. TECHNOLOGY & TOOLS

Required frontend:

- HTML5.
- CSS3.
- Vanilla JavaScript.
- Native ES Modules.
- CSS Grid and Flexbox.
- CSS custom properties.

Backend:

- Supabase Free Tier.
- PostgreSQL.
- Supabase Authentication.
- Supabase JavaScript SDK.
- Supabase Storage for approved images.
- Row Level Security.

Hosting:

- GitHub Pages, subject to applicable service requirements.

Development tools:

- Visual Studio Code.
- Codex.
- Git and GitHub.
- Local HTTP development server.
- Browser DevTools.
- Playwright for essential browser tests.
- Lighthouse for performance and accessibility checks.

Animation tools:

- CSS transitions and keyframes.
- CSS 3D transforms.
- Web Animations API.
- requestAnimationFrame.
- IntersectionObserver.

Use relevant installed Skills for frontend design, responsive design, Thai typography, database security, and testing.

Do not introduce React, Next.js, TypeScript, Tailwind CSS, or unnecessary production build systems.

GSAP, Three.js, WebGL, and additional runtime dependencies require justification and approval.

Development-only tooling may use Node.js when necessary.

## 4. BRAND & VISUAL DIRECTION

Brand: AIdevGame.

Tagline:

Built with AI.
Made to Play.

Visual identity:

- Futuristic minimalism.
- Premium creative gaming aesthetic.
- Motion-first landing page.
- High-contrast dark interface.
- Editorial typography.
- Intentional negative space.

### Color Palette

- Background: #000000
- Surface: #0D0D10
- Primary text: #E6E6E9
- Secondary text: #929299
- Accent: #24FF84
- Border: #242428

Use an approximate 80/15/5 distribution of dark surfaces, neutral content, and neon accents.

### Typography

- Primary display: Stack Sans Headline.
- Body and interface: Inter.
- Thai typography: Noto Sans Thai or IBM Plex Sans Thai.
- Fallback: Arial, sans-serif.

Use appropriately licensed fonts.

Preserve readable Thai typography.

### Layout

Landing page:

- Full-screen hero using min-height: 100svh.
- Minimal responsive navigation.
- Oversized centered two-line headline.
- Animated game gallery behind the headline.
- Supporting description.
- Primary CTA: Explore Games.
- Secondary CTA: Publish Your Game.

Internal pages:

- Consistent dark visual system.
- Responsive game-card grids.
- Clear navigation.
- Readable forms and content.
- Lightweight dashboards.

### Animation

Required visual effects:

- Kinetic animation of the word Play.
- Slowly rotating cylindrical 3D game gallery.
- Masked headline entrance.
- Subtle pointer-responsive parallax.
- Smooth button and navigation transitions.
- Reduced-motion and mobile fallbacks.

Prefer native CSS and JavaScript implementations.

Apply advanced motion primarily to the landing page.

Follow DESIGN_SPEC.md for exact animation behavior, timing, typography, responsive requirements, and performance targets.

Do not sacrifice functionality or accessibility for visual effects.

## 5. LIGHTWEIGHT ARCHITECTURE

Use a multi-page static frontend inspired by Questifly.

Suggested structure:

```text
AIdevGAME-V2/
├── index.html
├── explore.html
├── game.html
├── publish.html
├── login.html
├── register.html
├── auth-confirm.html
├── reset-password.html
├── dashboard.html
├── admin.html
├── privacy.html
├── css/
│   ├── tokens.css
│   ├── styles.css
│   └── animations.css
├── js/
│   ├── app.js
│   ├── supabase.js
│   ├── auth.js
│   ├── games.js
│   ├── analytics.js
│   ├── animations.js
│   └── ui.js
├── assets/
├── supabase/migrations/
├── tests/
├── PROJECT_SPEC.md
├── DESIGN_SPEC.md
├── AGENTS.md
├── ROADMAP.md
└── README.md
```

This is a suggested structure, not a mandatory file-generation checklist.

Create files only when required.

Add or separate modules when justified by actual implementation needs.

Use relative paths compatible with GitHub Pages.

Use query parameters for dynamic records, such as game.html?id=GAME_ID.

Avoid server-side routing and unnecessary frontend abstractions.

## 6. USER ROLES & AUTHENTICATION

Support three roles:

### Visitor

- Explore permitted published games.
- View game details.
- Access external game links.

### Approved Beta Member

- Authenticate securely.
- Manage a basic developer profile.
- Create, edit, publish, and archive owned game listings.
- View basic statistics for owned games.
- Submit feedback and reports.

### Administrator

- Manage beta access.
- Moderate game listings.
- Review reports and feedback.
- View aggregate platform statistics.

Use Supabase Authentication.

For the MVP, have the administrator provision individual test accounts after verifying mailbox ownership. Keep project-wide email confirmation enabled and grant beta access separately. Support login, logout, and session restoration. Defer V2 public signup, custom SMTP, automated email verification, and self-service password recovery.

Enforce beta approval and administrative permissions at the database or trusted backend level.

Never rely on frontend role checks alone.

Keep profile information minimal: display name, optional biography, and optional avatar.

## 7. CORE MVP FEATURES

### A. Landing Page

Implement the Swash Motion-inspired hero according to DESIGN_SPEC.md.

Navigation and CTAs must connect to implemented functionality.

### B. Game Publishing

Allow approved members to create, edit, save drafts, publish, and archive their own game listings.

Required information:

- Game title.
- Short description.
- Full description.
- Category.
- Cover image.
- External browser game URL.
- Inspiration.
- Development process.
- How to play.
- AI tools used.

Optional information:

- GitHub repository.
- Wiki or documentation link.
- Credits.
- Additional screenshots.

Persist all published information in Supabase.

### C. Game Discovery

Implement:

- Responsive game-card grid.
- Search by game title.
- Category filtering.
- AI tool filtering where practical.
- Sorting by newest.
- Game detail pages.
- External Play Game links.
- Loading, empty, and error states.

Use actual published database records.

### D. Member Dashboard

Provide:

- My games.
- Draft and published listings.
- Editing and archiving.
- Basic profile settings.
- Game-level statistics.

### E. Admin Dashboard

Provide only essential administrative functionality:

- Beta account approval.
- Game moderation.
- Reports and feedback.
- Aggregate usage statistics.

Use the Supabase Dashboard for privileged operations that cannot be implemented securely within the approved architecture.

### F. Analytics & Feedback

Collect:

- Registered account count.
- Approved beta account count.
- Published game count.
- Game detail views.
- Outbound Play Game clicks.
- Beta feedback.

Use actual database records.

Do not fabricate statistics.

A Play Game click represents an outbound interaction, not verified gameplay.

Do not implement advanced analytics or behavioral tracking.

### Secondary Features

Implement only after core workflows are stable and if approved:

- Separate AI Tools directory.
- Detailed developer profiles.
- Advanced filters and tags.
- Additional game screenshots.
- Popularity sorting.

## 8. DATABASE & EXISTING SUPABASE

Use the existing Supabase project if compatibility and security are verified.

Suggested minimum logical tables:

- profiles
- games
- categories
- tools
- game_tools
- analytics_events
- reports
- beta_feedback

Add tables only when justified.

Use appropriate primary keys, foreign keys, constraints, indexes, timestamps, and access policies.

Game statuses:

- Draft.
- Published.
- Hidden.
- Archived.

During Phase 2:

- Inspect relevant existing migrations and authentication resources.
- Review the current database schema and RLS policies.
- Reuse verified compatible resources.
- Identify required schema changes.
- Record deferred email flows and use verified admin-provisioned accounts for live checks.

Do not automatically rerun applied migrations.

Do not reset the existing database.

Do not delete existing accounts or data.

Do not migrate the previous Next.js frontend.

Request approval before modifying existing database configuration.

## 9. SECURITY, PRIVACY & CONTENT

Follow AGENTS.md security rules.

Required security boundaries:

- Database-enforced ownership and authorization.
- Protected administrative roles and beta approval.
- RLS for exposed database tables.
- Appropriate storage access policies.
- Protection of draft and hidden records.
- Safe rendering of user-generated content.
- Validated inputs and external HTTPS URLs.
- Restricted image uploads.
- No privileged credentials in frontend code.

Only use the Supabase publishable client key in the static frontend with appropriate security policies.

Never expose service-role keys, database passwords, SMTP credentials, or administrative tokens.

AIdevGame is a game directory, not a game-hosting service.

Do not execute arbitrary user-submitted HTML or JavaScript.

Open games through external links.

Provide content reporting and appropriate moderation.

Collect only necessary participant information.

Use voluntary participation, appropriate permissions, and anonymized or aggregated beta results.

GitHub Pages frontend assets are publicly accessible. Protect restricted beta data and actions through database authorization.

## 10. BUDGET & SCOPE LIMITS

Target additional operating budget: 0 THB where feasible.

Prefer existing tools, Supabase Free Tier, GitHub Pages, and appropriately licensed free assets.

Verify service limitations before deployment.

Do not introduce paid services without approval.

Out of scope:

- AI game generation.
- Game source-code hosting.
- Real-time chat and messaging.
- Social following and complex comment systems.
- Payments and monetization.
- AI recommendation engines.
- Advanced analytics.
- Enterprise infrastructure.
- Native mobile applications.
- PWA and Service Workers.

Record additional ideas as future improvements.

Do not expand the MVP automatically.

## 11. DEVELOPMENT PHASES

Follow AGENTS.md for execution and token efficiency.

### Phase 1 — Planning & Frontend

- Define the minimum architecture.
- Create ROADMAP.md.
- Establish design tokens and shared UI.
- Implement the landing page, hero animation, and responsive navigation.
- Verify visual quality and accessibility.

### Phase 2 — Backend & Authentication

- Inspect existing Supabase resources.
- Verify database compatibility.
- Connect the frontend to Supabase.
- Implement authentication and beta approval.
- Establish profile, database, and storage authorization.
- Verify real sessions and access isolation between anonymous, pending, approved member and administrator accounts, including separate members and revocation.

### Phase 3 — Core Platform

- Implement game publishing, editing, and archiving.
- Implement game discovery and search.
- Implement game details with external links, inspiration, AI tools, instructions, and optional wiki links.
- Implement the creator dashboard.
- Implement basic privacy-conscious analytics and feedback. Keep essential moderation and reporting behind existing authorization.
- Verify persistent data and authorized operations.

### Phase 4 — Testing & Closed Beta

- Test core workflows end to end.
- Verify authentication, authorization, mobile behavior, and error handling.
- Review hosting and privacy requirements.
- Deploy only after approval.
- Run two rounds with 5–10 consenting participants in total. Collect only necessary data, act on round-one feedback, and verify improvements in round two.

### Phase 5 — Improvement & Portfolio

- Review actual feedback and usage data.
- Fix meaningful usability and technical issues.
- Document architecture, challenges, decisions, and verified outcomes.
- Prepare an honest portfolio case study.

Phases are development milestones, not separate chat sessions.

## 12. ACCEPTANCE CRITERIA & INITIAL EXECUTION

The MVP is complete when:

- The landing page follows the approved visual design.
- Approved users can authenticate.
- Users can publish and manage their own persistent game listings.
- Published games appear in discovery results.
- Game details and external links work.
- Unauthorized users cannot modify protected records.
- Administrators can perform authorized moderation.
- Basic statistics originate from actual recorded data.
- Feedback can be submitted and reviewed.
- Core workflows work on mobile and desktop.
- Relevant tests have been executed.
- Known limitations are documented.

### Initial Execution

Read AGENTS.md, PROJECT_SPEC.md, and DESIGN_SPEC.md.

Perform Phase 1 planning only.

Create ROADMAP.md containing:

- Minimum architecture.
- Initial file structure.
- Reference integration strategy.
- Relevant installed Skills.
- Implementation milestones.
- Major risks and required manual actions.

Do not write application code before initial approval.

Do not modify the previous project or existing Supabase configuration.

Follow AGENTS.md throughout development.

Write code and technical identifiers in English.

Report concisely in Thai.

END OF MASTER PROJECT SPECIFICATION.
