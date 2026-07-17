/// <reference path="../pb_data/types.d.ts" />
// Fix 1 : ajouter les page_name villa/parcelle dans pages_content (select field)
// Fix 2 : ajouter le champ image_url dans la collection biens (photo par lot)
migrate((app) => {

  // ── pages_content : élargir les valeurs autorisées du champ page_name ──────
  const pagesContent = app.findCollectionByNameOrId("pages_content");
  const pageNameField = pagesContent.fields.getByName("page_name");
  if (pageNameField) {
    pageNameField.values = [
      "accueil", "apropos", "contact", "faq",
      "villa_F3", "villa_F4", "villa_F4_R1", "parcelles",
    ];
  }
  // Rendre title non-required pour pouvoir créer des sections sans titre
  const titleField = pagesContent.fields.getByName("title");
  if (titleField) {
    titleField.required = false;
  }
  app.save(pagesContent);

  // ── biens : ajouter champ image_url (URL photo par lot) ────────────────────
  const biens = app.findCollectionByNameOrId("biens");
  if (!biens.fields.getByName("image_url")) {
    biens.fields.add({
      "hidden": false,
      "id": "text_image_url_bien",
      "name": "image_url",
      "presentable": false,
      "primaryKey": false,
      "required": false,
      "system": false,
      "type": "text",
      "autogeneratePattern": "",
      "max": 0,
      "min": 0,
      "pattern": ""
    });
    app.save(biens);
  }

}, (app) => {
  // Revert pages_content
  const pagesContent = app.findCollectionByNameOrId("pages_content");
  const pageNameField = pagesContent.fields.getByName("page_name");
  if (pageNameField) {
    pageNameField.values = ["accueil", "apropos", "contact", "faq"];
  }
  const titleField = pagesContent.fields.getByName("title");
  if (titleField) {
    titleField.required = true;
  }
  app.save(pagesContent);

  // Revert biens image_url
  const biens = app.findCollectionByNameOrId("biens");
  const imageUrlField = biens.fields.getByName("image_url");
  if (imageUrlField) {
    biens.fields.remove(imageUrlField);
    app.save(biens);
  }
})
