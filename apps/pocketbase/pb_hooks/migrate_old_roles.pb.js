/// <reference path="../pb_data/types.d.ts" />
// This hook is NOT for migrations - it's for demonstration only
// The actual migration is in pb_migrations/1775600001_migrate_old_roles.js
// This hook should NOT be used in production

onRecordCreate((e) => {
  e.next();
}, "users");