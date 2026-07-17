/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("registrations");

  const existing = collection.fields.getByName("paymentStatus");
  if (existing) {
    if (existing.type === "select") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("paymentStatus"); // exists with wrong type, remove first
  }

  collection.fields.add(new SelectField({
    name: "paymentStatus",
    required: false,
    values: ["Pending", "Partial", "Completed", "Overdue"]
  }));

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("registrations");
  collection.fields.removeByName("paymentStatus");
  return app.save(collection);
})