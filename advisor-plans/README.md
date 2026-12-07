# Cosmog Improvement Plans

Plans based on Cosmog `b87453d` and Aether `33a2cdb`, audited 2026-10-14. The Cosmog and Aether working trees were already substantially modified. Re-check the scoped changes before implementing each plan.

| Priority | Plan | Scope | Status | Depends on |
|---|---|---|---|---|
| P1 | [001 — Refresh inventory and ledger views after SO transitions](001-refresh-inventory-ledger-after-so-transitions.md) | Sales-order mutation cache invalidation | TODO | — |
| P2 | [002 — Render PO receive results from the response contract](002-render-po-receive-results.md) | Receive results dialog and toast | TODO | — |
| P2 | [003 — Align inventory Available metrics](003-align-inventory-available-metrics.md) | Home and inventory metric definitions | TODO | — |
| P3 | [004 — Label PO creation as draft](004-label-po-creation-as-draft.md) | Purchase-order wizard copy | TODO | — |
| P3 | [005 — Analysis page for business insights](005-analysis-business-insights.md) | Period-based business analysis, order mix, cash-position proxy, and profitability | TODO | — |
| P1/P2 | [013 — Revenue and profit analytics epic](013-analytics-epic.md) | Period totals, comparisons, itemized orders, people attribution, product profit and demand, and trustworthy states | SCOPE PROPOSAL | Existing analytics worktree |
| P1 | [006 — Cancel purchase orders without leaving inventory or metrics behind](006-cancel-purchase-orders-consistently.md) | Atomic PO cancellation, inventory/ledger reversal, UI refresh, and procurement metrics | DONE | — |
| P1 | [012 — Edit confirmed PO quantity; create incoming inventory on transit](012-edit-po-confirm-quantity-and-post-incoming-on-transit.md) | Confirmed PO quantity input; move lot creation, positive incoming ledger write, and allocation preview to in transit | IMPLEMENTED locally — remote migration pending | — |
| P2 | [009 — Show customer name in active sale orders](009-show-customer-on-active-orders.md) | Home active-order table visibility | DONE — browser verified | — |
| P2 | [010 — Searchable customer selector](010-searchable-customer-in-sales-wizard.md) | Sales-order wizard customer search | DONE — browser verified | — |
| P3 | [011 — Relieve OH Value overflow](011-on-hand-value-overflow.md) | Home combined On-Hand / OH Value metric | DONE — visually verified at 1280px | — |

Recommended order for remaining plans: 001 first because stale inventory can affect operational decisions; 002 and 003 can proceed independently; 004 is a small copy correction. Aether plan `../Aether/advisor-plans/001-honor-po-confirm-allocation-edits.md` is a separate cross-repository P1.

For the 11 Nov 2026 requests, plans 009–011 are independent. Plan 012 moves lot creation, the positive incoming ledger entry, and the allocation preview to the in-transit transition, while retaining confirmed quantity editing and conditional cancellation reversals. These plans were written against Cosmog `db238be` and Aether `fc81558`. This review covered the four requested workflows and their direct dependencies, not the whole repository.

Epic 013 defines the selected analytics capabilities. Its [technical handoff draft](013-complete-revenue-profit-analytics.md) was written against Cosmog `ceb0421` and Aether `52f36f0` plus their uncommitted analytics work on 16 Nov 2026; task details should follow the epic's feature scope. Plan 005 predates the current `/analytics` implementation and is superseded for the revenue/profit/staff/product scope; its unrelated cash and procurement ideas are not part of epic 013. This planning pass inspected analytics and its direct dependencies, not the full repositories.
