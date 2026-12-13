# AGENTS.md — AIdevGame V2

## PROJECT CONTEXT

Project: AIdevGame V2.

Architecture: HTML5, CSS3, Vanilla JavaScript ES Modules, Supabase, and GitHub Pages.

Objective: Functional MVP, controlled Closed Beta, and university admission portfolio.

Visual reference:
https://swashmotion.com/

Technical architecture reference:
https://github.com/pipatphongkam/Questifly_Skill-Swap

The previous Next.js implementation is preserved separately.

Do not migrate the previous Next.js architecture.

## SPECIFICATION LOADING RULES

- Read AGENTS.md at the beginning of each task.
- Read ROADMAP.md to identify current progress when available.
- Read relevant sections of PROJECT_SPEC.md.
- Read DESIGN_SPEC.md only for relevant visual design, UI, typography, animation, accessibility, or responsive design tasks.
- Do not load DESIGN_SPEC.md for unrelated database or authentication tasks.
- Do not repeatedly reload unchanged specifications.
- Do not repeatedly inspect reference websites.
- Record verified reference observations for future reuse.

## TOKEN EFFICIENCY RULES

- Read only files relevant to the current task.
- Implement one phase or clearly defined task at a time.
- Load only necessary Skills.
- Avoid repeated repository scans.
- Prefer targeted file searches.
- Avoid reading generated files and dependency directories.
- Reuse existing components, utilities, migrations, and dependencies.
- Do not regenerate working code without justification.
- Prefer small, focused changes.
- Avoid unnecessary abstractions.
- Keep explanations concise.
- Do not repeat the project specification.
- Maintain progress in ROADMAP.md.
- Record important architectural decisions.
- Run targeted tests after meaningful changes.
- Stop after completing the assigned scope.
- Report results briefly in Thai.

## PHASE EFFICIENCY RULES

- Treat phases as development milestones, not separate chat sessions.
- Group related tasks into a single execution.
- Avoid excessive task fragmentation.
- Do not request approval for every minor implementation detail within an approved phase.
- Request approval for major architectural changes, security-sensitive decisions, destructive operations, paid services, or deployment.
- Run targeted tests during implementation.
- Run broader regression tests at phase completion.
- Avoid unnecessary documentation updates after minor changes.
- Prioritize reducing total rework, context usage, and token consumption.

## ARCHITECTURE RULES

- Use HTML, CSS, and Vanilla JavaScript.
- Use native ES Modules.
- Prefer native browser APIs.
- Maintain GitHub Pages compatibility.
- Use relative paths.
- Separate UI, authentication, database access, validation, analytics, and animation logic.
- Avoid oversized JavaScript files.
- Do not introduce React, Next.js, TypeScript, or Tailwind CSS.
- Do not introduce unnecessary build systems.
- Request approval before adding GSAP, Three.js, WebGL, or additional runtime dependencies.
- Use Supabase as the persistent backend.
- Do not use localStorage as the primary database.
- Do not simulate completed backend functionality.
- Do not sacrifice functional requirements for visual effects.

## SKILL USAGE

- Select only Skills relevant to the assigned task.
- Read only necessary Skill instructions and references.
- Use installed Skills when they provide meaningful benefits.
- Report exact Skill names actually used.
- Do not invent unavailable Skills.
- Do not install new Skills without approval.
- Do not load unrelated Skills.

## SECURITY RULES

- Preserve Row Level Security.
- Enforce authorization at the database or trusted backend level.
- Never rely on frontend role checks as security boundaries.
- Never expose privileged Supabase credentials.
- Never commit secrets.
- Validate external URLs and user inputs.
- Render user-generated content safely.
- Protect private data and draft listings.
- Do not weaken authentication to resolve email delivery problems.
- Test permissions using separate user identities.
- Treat the static frontend as untrusted.
- Do not expose participant identities or private information.

## BUDGET RULES

- Prioritize zero-cost solutions.
- Use Supabase Free Tier.
- Use GitHub Pages for frontend hosting.
- Do not purchase domains, APIs, subscriptions, or infrastructure.
- Do not enable paid services without approval.
- Document free-tier limitations.
- Request approval before changing infrastructure.

## DEVELOPMENT WORKFLOW

Before implementation:

1. Check ROADMAP.md.
2. Read relevant specifications.
3. Identify the smallest practical implementation scope.
4. Select relevant Skills.
5. Provide a concise plan when approval is required.

## MVP-FIRST DEVELOPMENT

- Prioritize complete and working core workflows.
- Preserve approved UI components and visual identity.
- Avoid repeatedly redesigning completed pages.
- Defer optional animations, effects, and visual refinements until Phase 5.
- Fix functional, security, accessibility, and blocking usability issues immediately.
- Use actual beta feedback to prioritize final improvements.

## LEAN PORTFOLIO MVP

- Reuse the current frontend, Supabase, accounts, access policies and MCP. Keep additional cost at zero.
- Use 5–10 consenting testers across two rounds. Collect only data needed for testing and improve the product using their feedback.
- Phase 2 uses individual, admin-provisioned accounts. Verify mailbox ownership before recording an individual confirmation, and keep project-wide email confirmation enabled. Defer V2 public signup, custom SMTP, automatic confirmation emails and self-service recovery.
- Reuse verified results and automate supported work through MCP. Bundle sensitive changes into one approval, scope any write access to AIdevGame, and restore read-only mode after use.
- Begin Phase 3 after live session and access-isolation checks pass. Prioritize publishing and editing, discovery, game details, the creator dashboard, and basic analytics and feedback in that order.
- Report completed work, test results, blockers and the next action in Thai in at most 200 words.
