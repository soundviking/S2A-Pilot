# Pilot 1.11.12 bêta / Bridge 1.7.0 préparé

- Copilot affiche uniquement les personnes présentes, avec leur nom, rôle et bouton Retirer. Les mentions connecté/déconnecté par personne sont supprimées.
- La fermeture du dernier onglet signale le départ. Fermer un seul de plusieurs onglets ne retire pas la personne. En cas de coupure sans signal, la présence expire après huit secondes, puis disparaît au rafraîchissement.
- Autoriser les télécommandes est décoché au démarrage. L’accès Télécommande apparaît sur le QR uniquement après autorisation explicite, et disparaît après désactivation. Le serveur contrôle aussi cette autorisation. Les télécommandes déjà connectées reviennent en Régie si l’autorisation est retirée.
- Les corrections précédentes des extensions d’export et raccourcis clavier sont conservées.
- Les sources Bridge 1.7.0 contiennent ces adaptations et les commandes QLab. Leur nouvelle compilation Mac reste en attente d’autorisation. L’application Bridge incluse dans ce ZIP est encore la 1.6.33.

Validation : PHP et SQLite réels, navigation QR, ouverture et fermeture de deux vrais onglets, reprise de connexion, expiration, révocation, choix des rôles, blocage serveur et tests d’interface Pilot/Bridge.
