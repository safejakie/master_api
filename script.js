const cle_fda = "qBBLNh1vGCD0aQngFz4f03q9qjm6egh7V6hanXB6";
const cle_traduction = "f5c7182a9f8f4d6aadeaf2461ef3cf87";

async function traduireTexte(texte, langueSource, langueCible) {
    if (!texte) return "";
    
    const texteCourt = texte.slice(0, 500);

    try {
        const reponseFlexi = await fetch("https://api.flexitranslation.com/v1/translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${cle_traduction}`
            },
            body: JSON.stringify({ q: texteCourt, source: langueSource, target: langueCible })
        });
        const donneesFlexi = await reponseFlexi.json();
        return donneesFlexi.translatedText || texteCourt;
    } catch (erreur) {
        const reponseSecours = await fetch(`https://lingva.ml/api/v1/${langueSource}/${langueCible}/${encodeURIComponent(texteCourt)}`);
        const donneesSecours = await reponseSecours.json();
        return donneesSecours.translation || texteCourt;
    }
}

async function analyserSante() {
    const symptomeSaisi = document.getElementById('symptomsInput').value;
    const ageUtilisateur = document.getElementById('ageInput').value;
    const zoneAffichageResultats = document.getElementById('resultats');

    if (!symptomeSaisi || !ageUtilisateur) {
        return alert("Veuillez remplir tous les champs !");
    }

    zoneAffichageResultats.style.display = "block";
    zoneAffichageResultats.innerHTML = "<em>Recherche en cours...</em>";

    try {
        const symptomeEnAnglais = await traduireTexte(symptomeSaisi, "fr", "en");

        const urlFDA = `https://api.fda.gov/drug/label.json?api_key=${cle_fda}&search=indications_and_usage:"${symptomeEnAnglais}"+AND+openfda.brand_name:*&limit=1`;
        const reponseFDA = await fetch(urlFDA);
        const donneesFDA = await reponseFDA.json();

        if (donneesFDA.results && donneesFDA.results.length > 0) {
            const medicament = donneesFDA.results[0];

            const nomAnglais = medicament.openfda?.brand_name?.[0] || medicament.openfda?.generic_name?.[0] || "Inconnu";
            
            // On récupère le texte brut. S'il est absent, on utilise un texte de secours.
            const usageAnglais = medicament.dosage_and_administration?.[0] || medicament.indications_and_usage?.[0] || "Information non disponible.";
            const contreIndicationsAnglais = medicament.contraindications?.[0] || medicament.warnings?.[0] || "Aucune contre-indication listée.";

            // Traduction simultanée (les textes envoyés seront limités par le .slice dans traduireTexte)
            const [nomFr, usageFr, contreIndicationsFr] = await Promise.all([
                traduireTexte(nomAnglais, "en", "fr"),
                traduireTexte(usageAnglais, "en", "fr"),
                traduireTexte(contreIndicationsAnglais, "en", "fr")
            ]);

            zoneAffichageResultats.innerHTML = `
                <div class="med-card">
                    <h2 style="color:#2c3e50">💊 ${nomFr}</h2>
                    <p><strong>Usage & Posologie :</strong> ${usageFr}...</p>
                    <div style="background:#fff5f5; padding:15px; border-left:4px solid #e74c3c; margin-top:10px;">
                        <strong style="color:#c0392b">🚫 Contre-indications :</strong>
                        <p style="margin-top:5px; font-size:0.9em;">${contreIndicationsFr}...</p>
                    </div>
                </div>
                <div style="margin-top:20px; background:#e1f5fe; padding:15px; border-radius:8px; border:1px solid #b3e5fc;">
                    <h4 style="margin-top:0; color:#0277bd;">🌿 Conseils Généraux (${ageUtilisateur} ans)</h4>
                    <ul style="margin-bottom:0;">
                        <li>Hydratation régulière et repos conseillés.</li>
                        <li>Vérifiez toujours la posologie exacte sur la notice papier.</li>
                        <li>En cas de doute, demandez l'avis d'un professionnel de santé.</li>
                    </ul>
                </div>`;
        } else {
            zoneAffichageResultats.innerHTML = "❌ Aucun médicament trouvé pour ce symptôme.";
        }
    } catch (erreurServeur) {
        zoneAffichageResultats.innerHTML = "❌ Une erreur est survenue lors de la récupération des données.";
    }
}