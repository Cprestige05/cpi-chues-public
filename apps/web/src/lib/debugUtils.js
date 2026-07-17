
/**
 * Comprehensive utility for consistent debug logging across the application.
 * Helps trace PocketBase requests, authentication state, permissions, and identify silent failures.
 */

const isDev = process.env.NODE_ENV !== 'production';

export const logDebug = (context, message, data = null) => {
  if (isDev) {
    const timestamp = new Date().toISOString();
    if (data) {
      console.log(`[DEBUG][${timestamp}][${context}] ${message}`, data);
    } else {
      console.log(`[DEBUG][${timestamp}][${context}] ${message}`);
    }
  }
};

export const logError = (context, message, error) => {
  const timestamp = new Date().toISOString();
  console.error(`[ERROR][${timestamp}][${context}] ${message}`, error);
  if (error?.originalError) {
    console.error(`[ERROR DETAILS]`, error.originalError);
  }
};

export const logDataFetch = (context, collection, queryDetails = {}) => {
  if (isDev) {
    const timestamp = new Date().toISOString();
    console.log(`[FETCH][${timestamp}][${context}] Fetching from '${collection}'`, queryDetails);
  }
};

export const logPermissionError = (context, error) => {
  const timestamp = new Date().toISOString();
  console.error(`[PERMISSION DENIED][${timestamp}][${context}] Access forbidden or listRule violation.`, error);
  if (error?.status === 403 || error?.status === 404) {
    console.warn(`[HINT] Check PocketBase listRule/viewRule for the requested collection. The user might not have access, or the record doesn't exist.`);
  }
};

export const logNavigationError = (context, path, error) => {
  const timestamp = new Date().toISOString();
  console.error(`[NAVIGATION ERROR][${timestamp}][${context}] Failed to navigate to '${path}'`, error);
};

/**
 * Generates a manual test report checklist in the console.
 * Note: This environment does not support automated testing frameworks (Jest, Cypress, etc.).
 * This utility provides a structured way for developers to manually verify the 7 requested scenarios.
 */
export const generateTestReport = () => {
  if (!isDev) return;
  
  console.groupCollapsed('%c📋 CPI Immobilier - Manual Test Suite & Validation Checklist', 'color: #3b82f6; font-size: 14px; font-weight: bold;');
  
  console.log('%c1. Registration Flow', 'font-weight: bold;');
  console.log('  [ ] Form validation prevents empty submissions');
  console.log('  [ ] PocketBase registrations.create() succeeds');
  console.log('  [ ] Hook triggers: User account created in users collection');
  console.log('  [ ] Hook triggers: userId assigned to registration record');
  console.log('  [ ] Hook triggers: Admin notification created');
  
  console.log('%c2. Client Login & Dashboard', 'font-weight: bold;');
  console.log('  [ ] authWithPassword succeeds for valid credentials');
  console.log('  [ ] Redirects to /dashboard for role="user"');
  console.log('  [ ] ClientDashboardPage fetches ONLY user\'s own registration (userId = @request.auth.id)');
  console.log('  [ ] Empty state displays correctly if no registration exists');
  
  console.log('%c3. Admin Login & Dashboard', 'font-weight: bold;');
  console.log('  [ ] Redirects to /admin/dashboard for role="admin"');
  console.log('  [ ] AdminDashboard fetches all registrations (no userId filter)');
  console.log('  [ ] KPI cards and charts render correctly with data');
  
  console.log('%c4. Permissions & Rules (PocketBase)', 'font-weight: bold;');
  console.log('  [ ] registrations listRule: admins see all, users see own');
  console.log('  [ ] users listRule: admins see all, users see own');
  console.log('  [ ] admin_notifications listRule: only admins see');
  
  console.log('%c5. PocketBase Data Integrity', 'font-weight: bold;');
  console.log('  [ ] Relations resolve correctly (registration.userId -> users)');
  console.log('  [ ] Required fields are enforced');
  
  console.log('%c6. Console Errors & Fallbacks', 'font-weight: bold;');
  console.log('  [ ] No silent failures during data fetching');
  console.log('  [ ] 403/404 errors are caught and display user-friendly UI');
  console.log('  [ ] Loading skeletons appear during network requests');
  
  console.log('%c7. Routes & Navigation', 'font-weight: bold;');
  console.log('  [ ] ProtectedRoute blocks unauthorized access');
  console.log('  [ ] ErrorBoundary catches rendering crashes');
  console.log('  [ ] 404 page works for unknown routes');
  
  console.log('%c💡 INSTRUCTIONS:', 'color: #10b981; font-weight: bold;');
  console.log('Run through the application manually and verify each checkbox above. Check the console for [DEBUG] and [FETCH] logs to trace data flow.');
  
  console.groupEnd();
};

/**
 * Final Validation Checklist for all 14 Client/Admin pages
 */
export const runFinalValidation = () => {
  if (!isDev) return;
  
  console.groupCollapsed('%c🚀 FINAL VALIDATION CHECKLIST', 'color: #8b5cf6; font-size: 14px; font-weight: bold;');
  
  console.log('%c1. Client Pages (No Blank Pages, Skeletons, Error States)', 'font-weight: bold;');
  console.log('  [ ] ClientDashboardPage');
  console.log('  [ ] ClientProfilPage');
  console.log('  [ ] ClientDocumentsPage');
  console.log('  [ ] ClientMessagesPage');
  console.log('  [ ] ClientSuiviPage');
  console.log('  [ ] ClientEcheancierPage');
  console.log('  [ ] ClientPaiementsPage');
  console.log('  [ ] ClientCommandePage');
  console.log('  [ ] ClientParrainagePage');

  console.log('%c2. Admin Pages (No Blank Pages, Skeletons, Error States, Role Checks)', 'font-weight: bold;');
  console.log('  [ ] AdminDashboard');
  console.log('  [ ] AdminClientsPage');
  console.log('  [ ] AdminDossiersPage');
  console.log('  [ ] RegistrationDetailPage');
  console.log('  [ ] AdminNotificationsPage');

  console.log('%c3. Auth & Public Pages', 'font-weight: bold;');
  console.log('  [ ] RegistrationPage (Validation, Try-Catch, Success/Error UI)');
  console.log('  [ ] LoginPage (Validation, Try-Catch, Redirects)');
  console.log('  [ ] ContactPage (Validation, Try-Catch, Success UI)');

  console.log('%c4. Layouts & Routing', 'font-weight: bold;');
  console.log('  [ ] ClientDashboardLayout (Outlet context, User info)');
  console.log('  [ ] AdminLayout (Outlet context, Role links)');
  console.log('  [ ] App.jsx (ErrorBoundary, ProtectedRoute, Lazy Loading)');

  console.log('%c💡 INSTRUCTIONS:', 'color: #10b981; font-weight: bold;');
  console.log('Verify that all pages load without white screens. If a network request fails, an Error State with a "Réessayer" button should appear. If data is loading, Skeletons should appear.');
  
  console.groupEnd();
};
