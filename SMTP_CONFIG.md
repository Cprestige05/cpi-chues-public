# CPI Immobilier - SMTP & Email Configuration Guide

This document outlines the email delivery system, SMTP configuration, and automated email hooks for the CPI Immobilier platform.

## 1. SMTP Configuration Overview

The platform uses Hostinger's SMTP servers to send automated transactional emails. The configuration is securely stored in the backend environment variables (`apps/api/.env`).

**Current Configuration:**
- **Host:** `smtp.hostinger.com`
- **Port:** `465` (Secure/SSL)
- **TLS/SSL:** Enabled (`true`)
- **Sender Name:** CPI Immobilier
- **Sender Address:** `support@cprestige-immobilier.com`

*Note: The PocketBase instance uses its internal `$app.newMailClient()` which automatically picks up the platform's SMTP settings to dispatch emails.*

---

## 2. Automated Email Hooks

The system utilizes 5 PocketBase server-side hooks to automatically trigger emails based on database events. All emails are sent in French, tailored for the Senegalese audience.

### Hook 1: Registration Confirmation (`registration-confirmation.pb.js`)
- **Trigger:** `onRecordAfterCreateSuccess` in the `registrations` collection.
- **Recipient:** The email address provided in the registration form.
- **Purpose:** Confirms that the user's program registration application has been received.

### Hook 2: Welcome Email (`welcome-email-new-user.pb.js`)
- **Trigger:** `onRecordAfterCreateSuccess` in the `users` collection.
- **Recipient:** The newly created user's email address.
- **Purpose:** Welcomes the user to the platform and provides initial login instructions.

### Hook 3: Payment Confirmation (`payment-confirmation.pb.js`)
- **Trigger:** `onRecordAfterCreateSuccess` in the `payments` collection.
- **Recipient:** The email associated with the linked `registrationId`.
- **Purpose:** Sends a digital receipt containing the payment amount, date, mode, and auto-generated receipt number.

### Hook 4: Construction Update (`construction-update-notification.pb.js`)
- **Trigger:** `onRecordAfterUpdateSuccess` in the `construction_updates` collection (specifically when `isPublished` changes to `true`).
- **Recipient:** All users who have an active registration for the specific `programId`.
- **Purpose:** Notifies clients that new photos or progress updates are available on their dashboard.

### Hook 5: Contact Form Notification (`contact-form-notification.pb.js`)
- **Trigger:** `onRecordAfterCreateSuccess` in the `contacts` collection.
- **Recipient:** `support@cprestige-immobilier.com` (Admin team).
- **Purpose:** Alerts the administrative team of a new inquiry from the public website.

---

## 3. Email Templates & Content

All emails are sent using HTML formatting. Below is a summary of the content structure for each hook:

- **Registration Confirmation:**
  - *Subject:* "Confirmation d'inscription – CPI Immobilier Programme CHUES"
  - *Content:* Greets the user by `firstName`, confirms receipt of the dossier, states a 48-hour processing time, and provides a link to the client dashboard (`https://cprestige-immobilier.com/dashboard`).

- **Welcome Email:**
  - *Subject:* "Bienvenue sur CPI Immobilier – Programme CHUES"
  - *Content:* Welcomes the user, provides their login email, mentions the temporary password, and instructs them to change their password upon first login for security.

- **Payment Confirmation:**
  - *Subject:* "Confirmation de paiement – CPI Immobilier"
  - *Content:* Includes the `receiptNumber`, `amount`, `paymentDate`, `paymentMode`, and the `programName`. Thanks the client for their trust.

- **Construction Update:**
  - *Subject:* "Mise à jour chantier — [Program Name]"
  - *Content:* Includes the update `title`, `description`, and `progressPercent`. Encourages the user to log into their dashboard to view the latest photos.

- **Contact Form Notification:**
  - *Subject:* "Nouveau message de contact: [Subject]"
  - *Content:* Displays the sender's `name`, `email`, `phone`, and the full `message` body for the admin team to review.

---

## 4. Testing SMTP Configuration

You can verify that the backend API has successfully loaded the SMTP configuration by calling the health check endpoint.

**Endpoint:** `GET /health` (via API Server)

**Frontend Implementation Example:**