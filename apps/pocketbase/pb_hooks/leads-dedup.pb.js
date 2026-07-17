/// <reference path="../pb_data/types.d.ts" />
// CRM Leads — déduplication à la capture.
// Les points d'entrée publics (Newsletter, Simulateur, Contact) peuvent créer
// le même prospect plusieurs fois. On garde un seul lead par e-mail : après
// chaque création, si un lead plus ancien existe déjà avec le même e-mail,
// on supprime le doublon fraîchement créé (le premier inscrit fait foi).
onRecordAfterCreateSuccess((e) => {
    try {
        const email = (e.record.getString("email") || "").trim();
        if (email) {
            // Tous les leads de cet e-mail, du plus ancien au plus récent.
            const dups = e.app.findRecordsByFilter(
                "leads",
                "email = {:email}",
                "created",
                100,
                0,
                { email: email }
            );
            if (dups && dups.length > 1) {
                for (let i = 1; i < dups.length; i++) {
                    try { e.app.delete(dups[i]); } catch (_) { /* ignore */ }
                }
            }
        }
    } catch (_) { /* ne jamais bloquer la création */ }
    e.next();
}, "leads");
