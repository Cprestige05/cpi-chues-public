/// <reference path="../pb_data/types.d.ts" />
// Sync orders to FluentCRM on create and update
onRecordAfterCreateSuccess((e) => {
  syncOrderToFluentCRM(e.record);
  e.next();
}, "orders");

onRecordAfterUpdateSuccess((e) => {
  syncOrderToFluentCRM(e.record);
  e.next();
}, "orders");

function syncOrderToFluentCRM(orderRecord) {
  try {
    // Get environment variables
    const apiUrl = $app.settings().meta.apiUrl || "http://localhost:8090";
    const apiSecretKey = $app.settings().meta.apiSecretKey || "";

    if (!apiSecretKey) {
      console.log("API_SECRET_KEY not configured, skipping FluentCRM sync");
      return;
    }

    // Get user data from users collection
    const userId = orderRecord.get("client_id");
    if (!userId) {
      console.log("No client_id found in order, skipping sync");
      return;
    }

    let userRecord;
    try {
      userRecord = $app.findRecordById("users", userId);
    } catch (err) {
      console.log("User not found: " + userId);
      return;
    }

    // Construct userData object with mapped fields
    const userData = {
      email: userRecord.get("email") || "",
      prenom: userRecord.get("name") || "",
      nom: userRecord.get("name") || "",
      telephone: userRecord.get("phone") || "",
      region: userRecord.get("region") || "",
      statut: userRecord.get("role") || "",
      revenu: userRecord.get("salary") || "",
      type_bien: orderRecord.get("type_bien") || "",
      construction_mode: orderRecord.get("construction_mode") || ""
    };

    // Prepare order data
    const orderData = {
      id: orderRecord.id,
      clientName: orderRecord.get("clientName") || "",
      programName: orderRecord.get("programName") || "",
      lotReference: orderRecord.get("lotReference") || "",
      surface: orderRecord.get("surface") || 0,
      totalPrice: orderRecord.get("totalPrice") || 0,
      paidAmount: orderRecord.get("paidAmount") || 0,
      status: orderRecord.get("status") || "",
      zone: orderRecord.get("zone") || "",
      periode: orderRecord.get("periode") || "",
      type_bien: orderRecord.get("type_bien") || "",
      construction_mode: orderRecord.get("construction_mode") || "",
      crm_segment: orderRecord.get("crm_segment") || "",
      crm_priority: orderRecord.get("crm_priority") || 0
    };

    // Construct request body
    const requestBody = {
      order: orderData,
      userData: userData
    };

    // Determine protocol from API_URL
    let protocol = "http";
    if (apiUrl.startsWith("https://")) {
      protocol = "https";
    }

    // Construct full endpoint URL
    const endpointUrl = apiUrl + "/hcgi/api/fluentcrm/sync-order";

    // Make HTTP POST request
    const httpClient = $http.client();
    const response = httpClient.post(endpointUrl, {
      headers: {
        "Authorization": "Bearer " + apiSecretKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    if (response.statusCode >= 200 && response.statusCode < 300) {
      console.log("Order synced to FluentCRM successfully: " + orderRecord.id);
    } else {
      console.log("FluentCRM sync failed with status " + response.statusCode + ": " + response.raw);
    }
  } catch (err) {
    console.log("Error syncing order to FluentCRM: " + err.message);
  }
}