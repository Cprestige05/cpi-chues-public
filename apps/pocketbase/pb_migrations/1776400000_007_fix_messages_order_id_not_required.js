/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // messages.order_id was required:true which blocks sending messages
  // when no order exists yet for the client (early-stage dossiers).
  try {
    const col = app.findCollectionByNameOrId("messages");
    const field = col.fields.getByName("order_id");
    if (field) {
      field.required = false;
      app.save(col);
      console.log("✓ messages.order_id is now optional");
    } else {
      console.log("order_id field not found in messages — skipping");
    }
  } catch (e) {
    console.warn("Could not fix messages.order_id:", e.message);
  }
}, (app) => {
  // revert is a no-op
});
