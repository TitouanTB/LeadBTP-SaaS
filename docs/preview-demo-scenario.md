# Preview demo scenario — LeadBTP SaaS

Objectif : montrer une preview honnête, stable et complète sans bricolage caché.

## Préparation
1. Démarrer la base locale habituelle.
2. Lancer le seed démo :
   - `npm run db:seed:demo`
3. Lancer l’app :
   - `npm run dev`
4. Ouvrir `/login`.

## Parcours recommandé

### 1) Admin ops
- Se connecter en **Admin ops démo**.
- Ouvrir `/admin`.
- Vérifier que le cockpit affiche des **données réelles** et non un fallback.
- Ouvrir `/admin/clients?client=dubois-couverture`.
- Montrer :
  - synthèse business,
  - score intake,
  - assets/preuves,
  - blockers éventuels.

### 2) Site / capture lead
- Ouvrir `/?client=dubois-couverture`.
- Montrer le formulaire “Tester le flux réel du site”.
- Soumettre un lead test.
- Message à tenir :
  - le formulaire crée un lead réel,
  - la preview n’invente pas d’activité si la base est vide.

### 3) Vue artisan
- Se connecter en **Dubois Couverture · artisan**.
- Ouvrir `/app/leads?client=dubois-couverture`.
- Vérifier que le lead soumis apparaît.
- Montrer :
  - source,
  - urgence,
  - statut,
  - message entrant,
  - action rapide.

### 4) Pipeline + traçabilité
- Ouvrir `/app/pipeline?client=dubois-couverture`.
- Passer un lead en `quote_sent`.
- Vérifier qu’un **automation log** est visible si l’automation est active.
- Montrer ensuite :
  - répartition pipeline,
  - valeur pipeline,
  - log planifié.

## Règles de démo
- Ne pas présenter les maquettes visuelles comme des rendus live.
- Si une zone est vide, le dire : c’est volontairement plus honnête qu’un faux dataset.
- Toujours annoncer le client actif montré à l’écran.
- Préférer un seul client cohérent pour toute la démo.

## Vérifications QA minimales avant démo
- `/login` fonctionne.
- `/admin`, `/app`, `/app/leads`, `/app/pipeline` s’ouvrent sans erreur.
- Un lead créé depuis `/` remonte bien dans `/app/leads`.
- Le changement de stage met bien à jour `/app/pipeline`.
- `npm run lint` OK.
- `npm run build` OK.
