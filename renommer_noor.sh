#!/usr/bin/env bash
# Renomme PMD -> NOOR BUSINESS SERVICE dans le site. A lancer a la racine du projet.
set -e
N="NOOR BUSINESS SERVICE"
FILES=$(grep -rIl -E "PMD|Maraîcher|maraîcher|pmd-" src public --exclude=routeTree.gen.ts --exclude=styles.css --exclude="*.asset.json" || true)
for f in $FILES; do
  N="$N" perl -Mutf8 -CSD -i -pe '
    BEGIN { $n = $ENV{N}; }
    s/PMD — Maraîcher sénégalais, livré à Dakar/$n — Marketplace au Sénégal, livré à Dakar/g;
    s/PMD — Maraîcher sénégalais, du champ à votre table/$n — Marketplace sénégalaise, livrée à Dakar/g;
    s/PMD — Le terroir sénégalais/$n — Votre marketplace au Sénégal/g;
    s/PMD — Maraîcher sénégalais/$n — Marketplace sénégalaise/g;
    s/PMD — def bamou · Maraîcher sénégalais/$n · Marketplace sénégalaise/g;
    s/NOOR BUSINESS SERVICE : légumes, fruits, herbes et paniers maraîchers récoltés au Sénégal et livrés à Dakar\./NOOR BUSINESS SERVICE : produits frais et du quotidien livrés à Dakar et dans les régions./g;
    s/Trouvez vos produits maraîchers NOOR BUSINESS SERVICE/Trouvez vos produits sur NOOR BUSINESS SERVICE/g;
    s/PMD, maraîcher sénégalais/$n/g;
    s/Maraîcher PMD Sénégal/$n/g;
    s/PMD \(def bamou\)/$n/g;
    s/PMD (·|—) def bamou/$n/g;
    s/PMD def bamou : légumes, fruits, herbes et paniers maraîchers récoltés au Sénégal et livrés à Dakar\./$n : produits frais et du quotidien livrés à Dakar et dans les régions./g;
    s/PMD def bamou/$n/g;
    s/PMD Sénégal/$n/g;
    s/PMD · Équipe/$n · Équipe/g;
    s/Maraîcher sénégalais\. Récolté le matin, livré le jour même\./Marketplace sénégalaise. Produits frais et du quotidien, livrés à Dakar et dans les régions./g;
    s/Légumes, fruits, herbes et paniers maraîchers récoltés au Sénégal et livrés à Dakar\./Produits frais et du quotidien, livrés à Dakar et dans les régions./g;
    s/Sélection maraîchère d.exception, livrée du champ à votre table à Dakar\./Votre marketplace au Sénégal, livrée chez vous./g;
    s/(display text-2xl font-extrabold tracking-tighter">)PMD</$1NOOR</g;
    s/product\.brand \?\? "PMD"/product.brand ?? "NOOR"/g;
    s/Trouvez vos produits maraîchers PMD/Trouvez vos produits sur $n/g;
    s/pmd-commandes/noor-commandes/g; s/pmd-ventes/noor-ventes/g;
    s/"pmd-cart-v1"/"noor-cart-v1"/g; s/"pmd-v3"/"noor-v1"/g;
    s/replace\(\/\^PMD-\/, ""\)/replace(\/^(PMD|NBS)-\/, "")/g;
    s/\bPMD\b(?![-|])/$n/g;
    s/"short_name": "$n"/"short_name": "NOOR"/g;
    s/(apple-mobile-web-app-title", content: ")$n"/$1NOOR"/g;
  ' "$f"
done
echo "Termine. Restes eventuels :"
grep -rIn -E "PMD|aîcher|def bamou" src public --exclude=routeTree.gen.ts --exclude=styles.css --exclude="*.asset.json" | cut -c1-160 || true