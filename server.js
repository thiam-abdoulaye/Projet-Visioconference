/*.....Configuration du serveur de signalisation.....*/
//On connecte l'utilisateur au socket io a l'aide de serveur express

//On charge notre bibliotheque express pour creer un serveur de base
const express = require("express");
const chemin = require("path");

//On charge la fonction express
var app = express();  //Cela creer un serveur de base implicitement en arriere-plan
var server = app.listen(4003, function(){   //Maintenant le serveur va fonctionner sur le port 3000
    console.log("connexion au serveur sur le port 4003...");
});  
const fs=require('fs');
const fileUpload=require("express-fileupload");

//On utilise cet serveur pour configurer les parametres de socket io
const io = require("socket.io")(server);  //On lie le socket io au serveur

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




    

     //video partie 2 fichier
   /* socket.on("fileTransferToOther", (msg) =>{
        console.log(msg);
        var utilisateur = connexionUtilisateurs.find((p) =>p.connectionId == socket.id);
        if(utilisateur){
            var reunionid = utilisateur.reunionId;
            //On declare une variable a la quelle on va recevoir le message
            var from = utilisateur.user_id;
            var liste = connexionUtilisateurs.filter((p) =>p.reunionId == reunionid);
            //Nous egalement a d'autres clients
            liste.forEach((v) =>{
                socket.to(v.connectionId).emit("afficherfileMessage", {
                    username:msg.username,
                    reunionid:msg.reunionid,
                    filePath:msg.filePath,
                    fileName:msg.fileName,
                });
            });
        } 
    });*/






   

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

app.use(fileUpload());
app.post("/attachimg", function(req,res){
    var data=req.body;
    var imageFile=req.files.zipfile;
    console.log(imageFile);
    var dir="public/attachment/"+data.reunionId+"/";
    if(!fs.existsSync(dir)){
        fs.mkdirSync(dir, { recursive: true });
    }

      imageFile.mv("public/attachment/"+data.reunionId+"/"+imageFile.name,function(error){
        if(error){
            console.log("erreur de chargement, erreur:"+error);
        }else{
            console.log("chargement reussi!!!");
        }
      })
})
/* On va stocker les informations des utilisateurs afin d'informer les autres utilisateurs */