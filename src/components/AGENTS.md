- Employee salary records stay separate from shared contacts and require company finance roles in RLS; why: operators may access contacts but not salaries.
- Direct menu sales reuse a one-line recipe and the database order-confirmation stock sync; why: avoid a second stock-consumption path.
- Business workspaces share finance-inspired controls and desktop side navigation through scoped styles; why: preserve public pages and service functions.- The menu item form embeds RecipeSection and saves ingredients through the existing rest_save_recipe RPC, keeping the sheet yield/instructions. Why: one technical-sheet path, no duplicate stock structures.

- Management PDFs are built in the browser by ReportBuilder from report-content.ts sections and report-pdf.ts (jsPDF, loaded on click); service-specific sections come from RestaurantReport / LodgingReport. Why: reports must show the same numbers as the dashboards and never leave the browser.

- Restaurant and Hospitality share ServiceTopbar (page title, shortcuts, primary action) and SolutionSwitcher, which links Finance to /app and the business services to /empresas with tipo; Finance flushes its data before leaving. Why: one way to move between solutions while each destination keeps checking its own access.

- TrialNotice shares the local useTrialDays clock across service screens; business trial deadlines come only from org_trial_ends_at for active members, and access remains enforced by existing database predicates. Why: show owner-funded deadlines without exposing owner records or bypassing paid/permanent access.

- HomeExperience stays lazy behind ClientOnly on the public home only; CSS perspective previews mirror service dashboard labels with explicitly illustrative data, pointer-only motion and reduced-motion support, without importing authenticated screens. Why: preserve privacy, SSR and service performance.

- PlanChoices uses one billing selector across the three service cards, keeping subscription guards and checkout calls unchanged; expanded resource lists stay available through native details and mouse-only CSS tilt respects reduced motion and coarse pointers. Why: simplify comparison without altering purchase or access rules.

- Authenticated workspaces use the account visual tokens and consistent full-width side navigation; finance account links open /conta through leaveFinance, while its financial-data tools remain separate. Why: one personal profile across all solutions without losing pending financial edits.
