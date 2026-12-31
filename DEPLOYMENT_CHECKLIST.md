# Deployment checklist

- [ ] Adult/guardian reviews public-launch and legal responsibilities.
- [ ] Choose a Node.js-capable host (static-only GitHub Pages is not enough for this backend).
- [ ] Configure persistent disk or managed database; SQLite on ephemeral hosting may lose data on restart/redeploy.
- [ ] Configure `ADMIN_EMAIL`, `JWT_SECRET`, SMTP settings and `APP_ORIGIN` as host environment variables.
- [ ] Set `NODE_ENV=production` and enforce HTTPS.
- [ ] Verify OTP delivery, expiry, invalid attempts, rate limits and session logout.
- [ ] Confirm unauthorized emails cannot request owner access.
- [ ] Add database backups and monitoring.
- [ ] Complete missing production features listed in README before public launch.
- [ ] Publish reviewed Terms and Privacy Policy and test mobile layout.
