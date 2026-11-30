# SI Visio — Application de visioconférence

Application web de visioconférence en temps réel, développée avec **Node.js**, **Socket.IO** et **WebRTC**. Elle permet de créer une réunion ou d'en rejoindre une avec un code, puis d'échanger en vidéo avec plusieurs participants.

## Fonctionnalités

- **Réunions** : créer une nouvelle réunion ou en rejoindre une avec un code
- **Vidéo et audio** en pair-à-pair (WebRTC), avec plusieurs participants
- **Activer / couper** la caméra et le micro
- **Partage d'écran**
- **Messagerie instantanée** entre les participants d'une réunion
- **Partage de fichiers** (10 Mo max) : envoyés directement aux participants, sans stockage sur le serveur
- **Enregistrement** de la réunion (MediaRecorder)
- **Liste des participants**, mise à jour à chaque connexion ou déconnexion

## Technologies

| Côté | Outils |
|------|--------|
| Serveur | Node.js, Express, Socket.IO (serveur de signalisation), express-fileupload |
| Client | HTML, CSS, JavaScript, jQuery, Bootstrap, API WebRTC |

## Installation

Prérequis : [Node.js](https://nodejs.org/) installé (version 18 ou plus récente).

```bash
git clone https://github.com/thiam-abdoulaye/Projet-Visioconference.git
cd Projet-Visioconference
npm install
npm run stat
```

Ouvrez ensuite **http://localhost:4003/action.html** dans votre navigateur.

Pour tester à plusieurs sur le même ordinateur, ouvrez la réunion dans deux onglets avec le même code.

> Le navigateur demandera l'accès à la caméra et au micro. Sur un autre appareil que `localhost`, la caméra ne fonctionne qu'en **HTTPS**.

## Déploiement (Render)

1. Sur [render.com](https://render.com), créez un **Web Service** à partir de ce dépôt GitHub.
2. Build Command : `npm install` — Start Command : `npm start` — Plan : Free.
3. L'application est disponible à l'adresse `https://<votre-service>.onrender.com/action.html`.

**Garder le serveur éveillé** : sur l'offre gratuite, le serveur s'endort après 15 minutes sans visite. Un moniteur gratuit [UptimeRobot](https://uptimerobot.com) qui appelle `https://<votre-service>.onrender.com/sante` toutes les 5 minutes l'en empêche.

**Serveur TURN (optionnel)** : pour que les appels passent entre réseaux restrictifs (4G, Wi-Fi d'entreprise…), ajoutez ces variables d'environnement dans Render, avec les identifiants d'un serveur TURN (par exemple [Metered](https://www.metered.ca/stun-turn), offre gratuite) :

| Variable | Exemple |
|----------|---------|
| `TURN_URLS` | `turn:global.relay.metered.ca:80,turns:global.relay.metered.ca:443?transport=tcp` |
| `TURN_USERNAME` | identifiant fourni |
| `TURN_CREDENTIAL` | mot de passe fourni |

## Structure du projet

```
├── server.js            # Serveur Express + Socket.IO (signalisation, chat, partage de fichiers, config STUN/TURN)
├── action.html          # Page d'accueil
├── connexion.html       # Créer ou rejoindre une réunion
├── index.html           # Salle de réunion
└── public/
    └── fichiers-autres/
        ├── css/         # Styles
        ├── images/      # Images
        └── js/          # Logique client (WebRTC, chat, enregistrement…)
```

## Auteurs

- **Abdoulaye Thiam** — [GitHub](https://github.com/thiam-abdoulaye) · [LinkedIn](https://www.linkedin.com/in/abdoulaye-thiam-aaa7a225a/)
- **Seydou Sylla** — [LinkedIn](http://www.linkedin.com/in/seydou-sylla-ss2000)
