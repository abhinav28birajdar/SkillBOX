# Free enrollment and payments

Only free enrollment is enabled. The course price constraint requires zero. The [enrollment screen](app/payment/index.tsx) uses the authenticated course flow. No card collection, real charges, payment receipts, merchant balances or payouts are available. Revenue reporting must reflect that limitation.

A paid rollout requires an approved business model and country, processor eligibility, mobile storefront review, a test merchant and an approved refund process. Keep processor keys and webhook secrets on the server. Before changing the price constraint, implement server-calculated order amounts, signed webhook verification, duplicate-event handling, entitlement reconciliation and revocation on refunds. Verify failed, pending, canceled, successful and repeated events in test mode. A redirect alone cannot grant access.

Do not ask a learner to enter payment details in chat, feedback, a support ticket or course content.
