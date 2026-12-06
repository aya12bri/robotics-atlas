# Plan du projet : agent de candidature aux stages

## Objectif
Un agent IA qui cherche chaque jour des offres de stage (automatisme, automatique,
systèmes de contrôle, robotique), les note selon mon profil, adapte mon CV et ma
lettre, et me prépare tout. **C'est moi qui clique sur « Envoyer ».**

## Décisions prises
- **Dépôt séparé** pour le portfolio (à créer sur GitHub). En attendant, le code est dans
  `internship-agent/` sur la branche `claude/eager-bardeen-8vz4wl` de `aya12bri/robotics-atlas`.
- **Python**, niveau débutant : code simple et commenté.
- **Validation humaine** avant chaque candidature.
- **Pas de connexion de l'agent à LinkedIn ni Indeed** (risque de bannissement du compte).
  Il lit uniquement les pages publiques, lentement, sans se connecter.
- **Données personnelles jamais publiques** : `.env` et `profile/me.json` sont ignorés par Git.
- **Aucune compétence inventée** : l'agent ne peut écrire que ce qui est dans mon profil.

## Sources d'offres
| Source | Méthode |
|---|---|
| Welcome to the Jungle, HelloWork, Wizbii | navigateur (Playwright), pages publiques, sans connexion |
| Indeed, LinkedIn | pages publiques en prudence + alertes e-mail en renfort |
| France Travail | API officielle (compte gratuit sur francetravail.io) |
| Posts LinkedIn | je colle le texte ou une capture dans une boîte d'entrée |
| Pages carrières d'entreprises | flux publics (Greenhouse, Lever), plus tard |

Chaque source est un petit module (« adaptateur ») qui renvoie le même format d'offre,
puis un dédoublonnage fusionne les copies.

## Requêtes de recherche (alertes ou recherches)
```
stage AND (automatisme OR automatique OR automatisation OR robotique OR "systèmes de contrôle" OR "contrôle commande" OR PLC OR automate)
stage AND (robotique OR robot OR ROS OR "vision industrielle")
(intern OR internship) AND (robotics OR automation OR "control systems")
```
Filtre : lieu France, type de contrat **Stage**.

## Choix du modèle IA (pas d'API payante)
Une interface commune `agent/llm.py` : `ask(prompt) -> réponse`. Fournisseurs possibles :
1. **Claude Code en mode non interactif** (`claude -p`), inclus dans mon abonnement.
2. **Mistral** ou **Gemini** (offres gratuites, quotas à vérifier).
3. **Ollama** en local (gratuit, qualité moyenne).

Réduire les appels : filtre par mots-clés, dédoublonnage, puis le modèle ne note que les
10 à 20 offres restantes.

## Feuille de route
- [x] Étape 1 : squelette, configuration, profil validé
- [ ] Étape 2 : récupération des offres (navigateur + France Travail + format commun)
- [ ] Étape 2b : lecture des offres trouvées dans des posts
- [ ] Étape 3 : notation des offres (interface `llm.py`)
- [ ] Étape 4 : CV et lettre adaptés, avec garde-fou anti-invention
- [ ] Étape 5 : la boucle d'agent (le modèle choisit les outils)
- [ ] Étape 6 : rapport quotidien
- [ ] Étape 7 : commande « j'ai postulé » et suivi (Google Sheets)
- [ ] Étape 8 : tests, schéma d'architecture, démo, README pour recruteurs

## Ce que je dois faire
1. Installer Python 3.11+ et Git.
2. Récupérer le dossier `internship-agent/` et suivre le `README.md`.
3. Remplir `profile/me.json` avec mes vraies informations.
4. Donner à Claude : mots-clés, lieu, période et durée du stage, niveau d'études.
5. Dire quel abonnement Claude j'ai et si `claude` marche dans mon terminal.
6. Créer un compte gratuit sur francetravail.io (clé API).
7. Lancer `python -m agent check` et vérifier deux `[ok]`.

## Au quotidien
1. Ouvrir le rapport du matin.
2. Relire le CV et la lettre adaptés pour les offres qui me plaisent.
3. Cliquer sur « Envoyer » moi-même.
