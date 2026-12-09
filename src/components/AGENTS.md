- Employee salary records stay separate from shared contacts and require company finance roles in RLS; why: operators may access contacts but not salaries.
- Direct menu sales reuse a one-line recipe and the database order-confirmation stock sync; why: avoid a second stock-consumption path.
- Business workspaces share finance-inspired controls and desktop side navigation through scoped styles; why: preserve public pages and service functions.- The menu item form embeds RecipeSection and saves ingredients through the existing rest_save_recipe RPC, keeping the sheet yield/instructions. Why: one technical-sheet path, no duplicate stock structures.

- Management PDFs are built in the browser by ReportBuilder from report-content.ts sections and report-pdf.ts (jsPDF, loaded on click); service-specific sections come from RestaurantReport / LodgingReport. Why: reports must show the same numbers as the dashboards and never leave the browser.
