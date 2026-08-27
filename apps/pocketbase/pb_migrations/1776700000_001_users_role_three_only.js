/// <reference path="../pb_data/types.d.ts" />
// Ne garder QUE les 3 rôles voulus : user (Client), commercial (Agent CPI), admin (Administrateur).
// Retire superadmin, agent_terrain, agent_commercial des options du champ select `role`.
// (Aucun compte n'utilise ces valeurs — marketing@cpi.sn a déjà été repassé en admin.)
migrate((app) => {
  const c = app.findCollectionByNameOrId("users");
  const f = c.fields.getByName("role");
  if (f) {
    f.values = ["user", "commercial", "admin"];
  }
  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("users");
  const f = c.fields.getByName("role");
  if (f) {
    f.values = ["user", "commercial", "agent_terrain", "admin", "superadmin", "agent_commercial"];
  }
  return app.save(c);
})
