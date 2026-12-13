# AIdevGame  — DESIGN SPECIFICATION

## ROLE

Act as a senior creative frontend engineer, UI/UX designer, motion designer, and web animation specialist.

## OBJECTIVE

Design a premium, immersive, full-screen landing-page hero for AIdevGame.

Visual and motion reference:
https://swashmotion.com/

Technical architecture reference:
https://github.com/pipatphongkam/Questifly_Skill-Swap

Live architecture reference:
https://pipatphongkam.github.io/Questifly_Skill-Swap/

Use Swash Motion for visual design and motion inspiration.

Use Questifly for lightweight technical architecture.

Create an original implementation while preserving AIdevGame's identity, functionality, and Functional MVP objectives.

## 1. ART DIRECTION

- Futuristic minimalism.
- Motion-first digital experience.
- Editorial typography.
- High-contrast dark interface.
- Immersive three-dimensional composition.
- Premium creative studio aesthetic.
- Modern game developer culture.
- Minimal visual clutter.
- Strong visual hierarchy.
- Intentional negative space.
- Functional and purposeful motion.

Avoid generic SaaS templates, excessive gradients, unnecessary glassmorphism, decorative blobs, excessive rounded cards, and random animations.

## 2. COLOR SYSTEM

Define reusable CSS design tokens:

- Background: #000000
- Primary text: #E6E6E9
- Secondary text: #929299
- Accent: #24FF84
- Surface: #0D0D10
- Border: #242428

Use an approximate 80/15/5 distribution of dark surfaces, neutral content, and neon accents.

Reserve neon green for primary actions, selected states, and important interactive elements.

Maintain accessible contrast.

## 3. TYPOGRAPHY

Primary display font: Stack Sans Headline.

Fallback: Inter, Arial, sans-serif.

Thai fallback: Noto Sans Thai or IBM Plex Sans Thai.

Use freely licensed fonts.

Hero headline:

Built with AI.
Made to Play.

Hero typography:

- Font weight: 700–900.
- Font size: clamp(64px, 12vw, 220px).
- Adjust font size for smaller screens.
- Letter spacing: -0.06em for Latin display text.
- Line height: 0.85–0.95 for Latin display text.
- Center-aligned composition.
- Oversized two-line headline.
- Animate the word Play on the second line.

Supporting typography:

- Navigation: 14px.
- Body: 16–18px.
- CTA: 14–16px.
- CTA weight: 600–700.

Use variable font axes where supported.

For Thai text, preserve vowel marks, tone marks, and grapheme clusters.

Use natural letter spacing and sufficient line height.

Use Intl.Segmenter for grapheme-aware animation where supported.

Avoid text clipping and incorrect character splitting.

## 4. HERO LAYOUT

Create a viewport-filling hero using min-height: 100svh.

Navigation:

- AIdevGame logo on the left.
- Explore, AI Tools, and About links in the center.
- Sign In and Publish Game actions on the right.
- Responsive mobile navigation.
- Authenticated navigation when available.

Main composition:

- Centered oversized headline.
- Short supporting description.
- High-contrast primary CTA.
- Minimal secondary CTA.
- Full-bleed animated 3D gallery behind the headline.
- Radial or edge masking for readability.
- Intentional negative space.

Supporting description:

Discover, create, and share browser games built with AI. A home for the next generation of game developers.

Primary CTA: Explore Games.

Secondary CTA: Publish Your Game.

Layer hierarchy:

1. Solid black background.
2. Three-dimensional animated gallery.
3. Readability overlay.
4. Kinetic typography.
5. Supporting content and CTA.
6. Navigation and motion controls.

Use semantic HTML, CSS Grid, and Flexbox.

Prevent unwanted horizontal overflow.

Connect navigation and CTAs to actual application functionality when implemented.

## 5. INTERACTIVE 3D GALLERY

Create an immersive cylindrical gallery containing original game covers, approved project-specific assets, or original decorative artwork.

Use CSS 3D transforms as the primary implementation.

Preferred techniques:

- CSS perspective.
- transform-style: preserve-3d.
- rotateY.
- translateZ.
- CSS custom properties.
- CSS keyframes.
- requestAnimationFrame when necessary.

Requirements:

- Arrange approximately 10–16 cards around a virtual cylindrical axis on capable desktop devices.
- Use perspective projection and spatial depth.
- Apply a subtle 5–12 degree scene tilt.
- Rotate continuously around the vertical axis.
- Use slow and seamless motion.
- Add subtle pointer-responsive parallax on desktop.
- Optionally synchronize rotation with scroll progress.
- Maintain headline readability.
- Avoid visible animation resets or abrupt jumps.

Suggested rotation duration: 25–40 seconds per revolution.

Separate scene tilt, rotation, and pointer parallax into independent transform layers.

On mobile:

- Reduce card count.
- Reduce image resolution.
- Reduce rendering complexity.
- Disable unnecessary pointer parallax.
- Provide a static fallback where necessary.

Use approved game covers when available.

Clearly distinguish decorative development assets from actual published games.

Do not copy reference-site artwork.

## 6. KINETIC TYPOGRAPHY

Treat the headline as an animated visual object.

Implement a combination of:

- Staggered character or grapheme animation.
- Variable font weight and width transitions.
- Vertical wave deformation.
- Scale and translation.
- Smooth glyph or outline effects where compatible.
- Masked text reveals.
- Seamless animation loops.

Suggested loop duration: 2.5–4 seconds.

Suggested stagger: 40–120 milliseconds.

Prioritize animation of the word Play.

Use CSS animations and the Web Animations API first.

Maintain text readability.

Keep an accessible semantic H1 independent of decorative animation layers.

Hide duplicated decorative text from assistive technologies.

## 7. MOTION SYSTEM

Entrance animations:

- Navigation: subtle fade-in.
- Headline: masked upward reveal.
- Description: delayed fade-in.
- CTA: subtle upward reveal.
- Gallery: gradual appearance.

Interaction animations:

- Smooth pointer parallax.
- Subtle button scale to approximately 1.03.
- Button transition duration of 200–300ms.
- Continuous background rotation.
- Optional scroll-linked transitions.
- Subtle image scaling.

Use consistent easing:

cubic-bezier(0.16, 1, 0.3, 1)

Prefer transform and opacity animations.

Respect prefers-reduced-motion.

Provide an accessible pause control for continuous decorative motion.

Pause animations when the hero is outside the viewport or the browser tab is hidden.

Avoid flashing, forced scroll hijacking, intrusive autoplay audio, and excessive motion.

## 8. TECHNOLOGY AND TOOLS

Required:

- HTML5.
- CSS3.
- Vanilla JavaScript.
- Native ES Modules.
- CSS custom properties.
- CSS Grid.
- Flexbox.

Preferred animation technologies:

- CSS transitions.
- CSS keyframes.
- CSS 3D transforms.
- Web Animations API.
- requestAnimationFrame.
- IntersectionObserver.
- Page Visibility API.

Optional:

- GSAP and ScrollTrigger.
- Three.js.
- WebGL.
- GLSL shaders.

Use optional dependencies only when native technologies cannot achieve the required result and approval has been granted.

Testing tools:

- Browser DevTools.
- Playwright.
- Lighthouse.

Do not use React, Next.js, TypeScript, Tailwind CSS, React Three Fiber, or unnecessary production build systems.

Maintain GitHub Pages compatibility.

Use relative asset paths.

Provide CSS-based or static fallbacks for unsupported advanced graphics.

## 9. COMPONENT ARCHITECTURE

Create lightweight modular UI functions and reusable CSS components:

- HeroSection.
- Navbar.
- KineticHeadline.
- MotionGallery.
- GalleryCard.
- HeroOverlay.
- HeroCTA.
- MotionControls.
- ResponsiveFallback.

Suggested file responsibilities:

- index.html: Semantic page structure.
- css/tokens.css: Design tokens.
- css/styles.css: Global styling.
- css/components.css: Reusable components.
- css/animations.css: Motion and animation.
- css/responsive.css: Responsive layouts.
- js/app.js: Page initialization.
- js/animations.js: Gallery, typography, and parallax.
- js/ui.js: Shared UI and accessibility.
- assets/: Original images, icons, and fonts.

Create files only when required.

Separate animation configuration, design tokens, content, and presentation logic.

Do not recreate a complex frontend framework using Vanilla JavaScript.

## 10. RESPONSIVE DESIGN

Support:

- Mobile: 320–767px.
- Tablet: 768–1023px.
- Desktop: 1024–1439px.
- Large desktop: 1440px and above.

Ensure:

- No unwanted horizontal scrolling.
- No text clipping.
- Readable Thai and English typography.
- Touch-friendly controls of approximately 44px.
- Responsive headline scaling.
- Reduced animation complexity on mobile.
- Stable layout during asset loading.
- Consistent visual hierarchy.
- Keyboard-accessible navigation.
- Visible focus indicators.
- Accessible motion controls.

Use responsive CSS rather than duplicated desktop and mobile pages.

## 11. PERFORMANCE AND STABILITY

- Target smooth 60 FPS motion on capable devices.
- Adapt quality on lower-powered devices.
- Optimize and compress images.
- Lazy-load noncritical assets.
- Prioritize critical hero assets.
- Pause off-screen animations.
- Pause rendering when the tab is hidden.
- Clean up observers and event listeners.
- Cancel unnecessary animation frames.
- Avoid repeated layout calculations.
- Provide graceful fallback states.

If WebGL is approved:

- Cap device pixel ratio at approximately 1.5.
- Reduce texture resolution on mobile.
- Dispose of rendering resources correctly.
- Provide a non-WebGL fallback.

Core Web Vitals targets:

- LCP: 2.5 seconds or less.
- CLS: 0.1 or less.
- INP: 200 milliseconds or less.

Treat these as performance targets, not guaranteed results.

Measure actual performance before claiming success.

## 12. SKILL SELECTION

Select relevant installed Skills covering:

- UI/UX design.
- Creative frontend development.
- Frontend architecture.
- Web animation.
- Responsive design.
- Thai typography.
- Accessibility.
- Browser testing.
- Performance optimization.

Report exact Skill names actually used.

Do not invent unavailable Skills.

Do not install new Skills without approval.

Do not load unrelated Skills.

## 13. EXECUTION WORKFLOW

Follow AGENTS.md and ROADMAP.md.

Before implementation:

- Inspect only relevant project files.
- Review Swash Motion if browser tools are available.
- Inspect Questifly architecture when necessary.
- Distinguish verified reference properties from assumptions.
- Identify implementation risks.
- Propose a concise implementation plan.
- Identify files and required dependencies.

After phase approval:

- Establish design tokens.
- Build the navigation and static hero.
- Implement kinetic typography.
- Implement the CSS 3D gallery.
- Add pointer interactions.
- Add responsive and reduced-motion fallbacks.
- Test desktop and mobile layouts.
- Verify Thai typography.
- Test accessibility and performance.

Group related implementation tasks.

Do not request approval for every minor change within an approved phase.

Update ROADMAP.md after meaningful milestones.

## 14. CONSTRAINTS

- Preserve AIdevGame's original identity.
- Preserve business logic and functionality.
- Preserve Functional MVP and Closed Beta objectives.
- Do not copy proprietary source code or artwork.
- Do not modify unrelated pages.
- Do not modify Supabase during visual design tasks.
- Do not expose credentials.
- Do not perform destructive operations.
- Do not introduce paid services.
- Avoid unnecessary dependencies.
- Minimize token consumption.
- Do not implement fake statistics or misleading functionality.
- Do not sacrifice usability for visual complexity.

## 15. DELIVERABLES

Before implementation:

1. Concise design analysis.
2. Verified reference observations and assumptions.
3. Selected Skills.
4. Implementation plan.
5. Files requiring modification.
6. Performance and compatibility risks.
7. Testing checklist.

After implementation:

1. Completed features.
2. Modified files.
3. Skills actually used.
4. Verified test results.
5. Known limitations.
6. Remaining improvements.

Write code and technical identifiers in English.

Report concisely in Thai.

Wait for initial phase approval before implementation.