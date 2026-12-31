# TRADEMASTER AI — Starter Project

A mobile-responsive React + Express starter for an educational fictional-market platform.

## Included in this ZIP
- Dark professional trading-terminal style UI.
- Fictional company watchlist, sample index and simulated market news.
- Learning Academy and Trading Indicators preview sections.
- User-selectable language, daily study duration (30 minutes to 7 hours), and reminder-time UI (preferences are currently local preview only).
- Owner-only admin login flow: manually enter the authorized email, request an email OTP, then verify it. No email or OTP is pre-filled or remembered.
- Backend owner-email allowlist, OTP expiry (5 minutes), attempt/rate limits, hashed OTP storage, HttpOnly admin session cookie, and login audit entry.
- SQLite persistence for OTP/audit and initial market snapshot.

## Requirements
- Node.js 20 or newer recommended.
- An SMTP account/service for sending real OTP emails.

## Run locally
1. Extract the ZIP.
2. Open the folder in a terminal.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Set `JWT_SECRET` to a long random secret.
6. Set `ADMIN_EMAIL` to the private owner email.
7. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM.
8. Run `npm run dev`.
9. Open http://localhost:5173

## Important
The admin OTP flow will not send email until valid SMTP settings are configured. Never put SMTP credentials, JWT secrets, Gemini keys, or other secrets in frontend code or GitHub.

This is a STARTER, not a finished production financial/trading platform. The following still need implementation and testing before public launch:
- Google + email user authentication and user account persistence.
- Persistent user wallets, coin ledger, referrals, virtual orders and portfolio.
- Atomic server-side coin converter and order execution.
- Server-side shared market simulation engine, OHLC candles, indicators, order book and event engine.
- Full course content, adaptive AI Teacher, quiz bank and scoring.
- AI-generated fictional news service and Gemini server integration.
- Push notifications / PWA.
- Full owner admin tools for user management, wallet adjustments, market controls and course management.
- Terms, Privacy Policy, security review, backups, monitoring and automated tests.

The admin overview endpoint currently demonstrates owner-only authorization and reports the intended unlimited owner privileges; it does not yet implement all wallet/admin operations. Do not represent those operations as complete until the ledger and admin actions are built.

All market information and balances must remain fictional and virtual. No real-money trading, deposits, withdrawals or cash conversion.
