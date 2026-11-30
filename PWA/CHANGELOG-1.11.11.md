# Pilot 1.11.11 bêta / Bridge 1.7.0 bêta

- Les fichiers audio et vidéo exportés conservent leur extension. Pour les anciens médias sans extension, Pilot recherche le nom d’origine, la signature du fichier, puis son type MIME. Les fichiers homonymes sont numérotés, sans modifier leur contenu.
- Le ZIP contient les médias dans `media/` et la conduite technique PDF dans `documents/`, utilisables sans Pilot.
- Espace commande lecture/pause, Entrée commande GO et les flèches naviguent entre les Cues, même après un clic sur un bouton. Les zones de saisie et fenêtres de dialogue gardent leur comportement habituel.
- Bridge permet de piloter le numéro affiché dans QLab : lecture/pause, retour au début et déplacement sur la timeline. Un bouton « −10 s » prépare un passage dix secondes avant un repère.
- Les commandes ciblent le workspace et le numéro affichés. Le déplacement sur la timeline reprend la lecture si le numéro était en lecture. Les groupes séquentiels ne proposent pas de déplacement temporel.
- Les interfaces et aides des commandes sont disponibles en français, anglais, espagnol et allemand.

Validation : export ZIP réel, intégrité des fichiers, PDF, réimportation, raccourcis en Edit/Live et saisie de texte ; tests de transport Bridge, compilation universelle macOS et compilation des commandes AppleScript avec le dictionnaire QLab 5. Un essai sur le Mac de spectacle reste nécessaire pour valider les sorties et le comportement avec le workspace utilisé.
