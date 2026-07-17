
# Deployment Checklist

## 1. Frontend
- [ ] All pages load without errors
- [ ] Routing works correctly (including 404 pages)
- [ ] Authentication flows (login, register, reset password) function properly
- [ ] All forms validate correctly and show appropriate error messages
- [ ] Design is responsive across mobile, tablet, and desktop
- [ ] Performance metrics meet targets (Lighthouse score > 90)
- [ ] Accessibility meets WCAG AA standards

## 2. Backend
- [ ] API endpoints respond correctly
- [ ] PocketBase connection is stable
- [ ] Security middleware (Helmet, CORS, Rate Limiting) is active
- [ ] Email service is configured and sending correctly

## 3. Database
- [ ] All collections exist with correct schemas
- [ ] Relations between collections are properly configured
- [ ] API rules (list, view, create, update, delete) are secure
- [ ] Database backups are scheduled

## 4. Integrations
- [ ] FluentCRM integration is active and syncing contacts
- [ ] CBAO integration/links are functioning

## 5. Infrastructure
- [ ] Domain DNS records are correctly pointed
- [ ] SSL certificate is valid and auto-renewing
- [ ] PM2 or Docker is managing the processes
- [ ] Monitoring tools (Sentry, etc.) are receiving data

## 6. Content
- [ ] All placeholder texts have been replaced
- [ ] Images are optimized and loading correctly
- [ ] Program data is accurate and up-to-date

## 7. Legal
- [ ] Privacy Policy (RGPD) is accessible
- [ ] Terms of Service are accessible
- [ ] Legal mentions are present in the footer
