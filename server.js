/*.....Configuration du serveur de signalisation.....*/
//On connecte l'utilisateur au socket io a l'aide de serveur express

//On charge notre bibliotheque express pour creer un serveur de base
const express = require("express");
const chemin = require("path");

//On charge la fonction express
var app = express();  //Cela creer un serveur de base implicitement en arriere-plan
//L'hebergeur (Render...) impose son port via la variable PORT, sinon on utilise 4003 en local
const PORT = process.env.PORT || 4003;
var server = app.listen(PORT, function(){
    console.log("connexion au serveur sur le port " + PORT + "...");
});

//Taille maximale d'un fichier partage dans une reunion (10 Mo)
const TAILLE_MAX_FICHIER = 10 * 1024 * 1024;

//On utilise cet serveur pour configurer les parametres de socket io
const io = require("socket.io")(server, {
    maxHttpBufferSize: TAILLE_MAX_FICHIER + 1024 * 1024  //Permet de faire passer les fichiers partages
});  //On lie le socket io au serveur

//Route utilisee par un service de surveillance (UptimeRobot...) pour garder le serveur eveille
app.get("/sante", function(req, res){
    res.send("ok");
});

//Configuration STUN/TURN envoyee au navigateur.
//Le serveur TURN est optionnel : il se configure avec les variables d'environnement
//TURN_URLS (plusieurs adresses separees par des virgules), TURN_USERNAME et TURN_CREDENTIAL
app.get("/config-ice", function(req, res){
    var iceServers = [
        { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }
    ];
    if(process.env.TURN_URLS){
        iceServers.push({
            urls: process.env.TURN_URLS.split(",").map((u) => u.trim()),
            username: process.env.TURN_USERNAME,
            credential: process.env.TURN_CREDENTIAL
        });
    }
    res.json({ iceServers: iceServers });
});

//On definit le repertoire static
app.use(express.static(chemin.join(__dirname, ""))); //dossier racine, a chaque fois que nous executons plusieurs fichiers de base seront crees dans la bibliotheque express

//On declare une variable de type tble
var connexionUtilisateurs = [];

//C'est une methode de socket io
io.on("connection",(socket) =>{   //On a utilise ici une fonction flechee
    console.log("L'id du socket est: "+socket.id);  //le serveur informera socket qu'il y'a une nouvelle connexion
    //nous utilisons ici la methode userconnect defini dans le fichier application
    socket.on("userconnect", (donnees) =>{
        console.log("L'utilisateur "+donnees.displayName+" s'est connecte avec l'id "+donnees.reunionide);

        //On va stocker les informations des utilisateurs afin d'informer les autres utilisateurs//
        //Cette variable contient les informations destinees aux autres utilisateurs, et pour transmettre ces informations on peut utilser des methodes de filtres
        var autres_utilisateurs = connexionUtilisateurs.filter((p) => p.reunionId == donnees.reunionide)   //Et nous verifions chaque donnees pour un seul utilisateur et nous transmettons leurs parametres
        connexionUtilisateurs.push({
            connectionId: socket.id,
            user_id: donnees.displayName,
            reunionId: donnees.reunionide
        });

        //Ensuite nous informons aux utilisateurs que je viens de me connecter en visioconference
        autres_utilisateurs.forEach((v) =>{
            socket.to(v.connectionId).emit("inform_autres_propos_moi", {
                other_user_id: donnees.displayName,
                connId: socket.id,
                
            })
        })

        //Informe moi des autres utilisateurs
        socket.emit("inform_moi_propos_autres", autres_utilisateurs);


    });
    socket.on("processusSDP", (donnees) =>{
        socket.to(donnees.to_connid).emit("processusSDP", {
            message: donnees.message,
            from_connid: socket.id,    //C'est donnees sont envoye par moi
        })
    })

    //Systeme de messagerie
    socket.on("envoiMessage", (msg) =>{
        console.log(msg);
        var utilisateur = connexionUtilisateurs.find((p) =>p.connectionId == socket.id);
        if(utilisateur){
            var reunionid = utilisateur.reunionId;
            //On declare une variable a la quelle on va recevoir le message
            var from = utilisateur.user_id;
            var liste = connexionUtilisateurs.filter((p) =>p.reunionId == reunionid);
            //Nous egalement a d'autres clients
            liste.forEach((v) =>{
                socket.to(v.connectionId).emit("afficherMessage", {
                    from: from,
                    message: msg
                });
            });
        }
    });




    

    //Partage de fichiers : le fichier est transmis directement aux autres participants
    //de la reunion, sans etre enregistre sur le serveur
    socket.on("fileTransferToOther", (fichier) =>{
        var utilisateur = connexionUtilisateurs.find((p) =>p.connectionId == socket.id);
        if(!utilisateur || !fichier || !fichier.data) return;
        if(fichier.data.length > TAILLE_MAX_FICHIER) return;

        var liste = connexionUtilisateurs.filter((p) =>p.reunionId == utilisateur.reunionId);
        liste.forEach((v) =>{
            socket.to(v.connectionId).emit("afficherfileMessage", {
                username: utilisateur.user_id,
                fileName: String(fichier.fileName),
                fileType: String(fichier.fileType || ""),
                data: fichier.data
            });
        });
    });






   

    //Systeme de deconnexion d'un utilisateur
    socket.on("disconnect", function(){
        console.log("Un utilisateur s'est deconnecte");
        var disUtilisateur = connexionUtilisateurs.find((p) => p.connectionId == socket.id);  //Nous avons ici l'utilisateur qui vient d'etre deconnecte
        if(disUtilisateur){
            var reunionid = disUtilisateur.reunionId;
            //Maintenant nous allons filtrer les utilisateurs qui se sont deconnectes
            connexionUtilisateurs = connexionUtilisateurs.filter((p) => p.connectionId != socket.id);
            //Nous devons informer aux autres utilisateurs de l'utilidateurs qui s'est deconnecte
            var liste = connexionUtilisateurs.filter((p) => p.reunionId == reunionid);
            liste.forEach((v) => {
                //Ici nous allons supprimer les utilisateurs de la liste des participants lorsqu'ils se deconnectent
                var nbUtilisateursApresDecon = connexionUtilisateurs.length;

                //et ici on execute le code pour informer aux autres de l'utiisateur qui s'est deconnecte
                socket.to(v.connectionId).emit("inform_autres_disconnexion_utilisateurs", {
                    connId: socket.id,
                    //Propriete pour la partie participant
                    nombUtilisateur: nbUtilisateursApresDecon
                });
            });

        }
    });
});

/* On va stocker les informations des utilisateurs afin d'informer les autres utilisateurs */