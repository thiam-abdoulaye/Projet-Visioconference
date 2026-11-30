# SI Visio — Application de visioconférence

Application web de visioconférence en temps réel, développée avec **Node.js**, **Socket.IO** et **WebRTC**. Elle permet de créer une réunion ou d'en rejoindre une avec un code, puis d'échanger en vidéo avec plusieurs participants.

## Fonctionnalités

- **Réunions** : créer une nouvelle réunion ou en rejoindre une avec un code
- **Vidéo et audio** en pair-à-pair (WebRTC), avec plusieurs participants
- **Activer / couper** la caméra et le micro
- **Partage d'écran**
- **Messagerie instantanée** entre les participants d'une réunion
- **Envoi de fichiers** dans la réunion
- **Enregistrement** de la réunion (MediaRecorder)
- **Liste des participants**, mise à jour à chaque connexion ou déconnexion

## Technologies

| Côté | Outils |
|------|--------|
| Serveur | Node.js, Express, Socket.IO (serveur de signalisation), express-fileupload |
| Client | HTML, CSS, JavaScript, jQuery, Bootstrap, API WebRTC |

## Installation

Prérequis : [Node.js](https://nodejs.org/) installé.

```bash
git clone https://github.com/thiam-abdoulaye/Projet-Visioconference.git
cd Projet-Visioconference
npm install
npm run stat
```

Ouvrez ensuite **http://localhost:4003/action.html** dans votre navigateur.

Pour tester à plusieurs sur le même ordinateur, ouvrez la réunion dans deux onglets avec le même code.

> Le navigateur demandera l'accès à la caméra et au micro. Sur un autre appareil que `localhost`, la caméra ne fonctionne qu'en **HTTPS**.

## Structure du projet

```
├── server.js            # Serveur Express + Socket.IO (signalisation, chat, envoi de fichiers)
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
