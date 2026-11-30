var processusApplication = (function(){   //Fonctions d'aide

    //etat de la video
    var etat_video = {
        Rien: 0,
        Camera: 1,
        Capture_ecran: 2
    }

    //l'etat de la video, cela signifie qu'il n'y a pas de video pour le moment
    var video_eta = etat_video.Rien;   

    var div_local;
    var processus_serveur;
    
    async function _init(fonction_SDP, ma_connexion_id){
        processus_serveur = fonction_SDP;
        mon_id_connexion = ma_connexion_id;
        Processus_evenement();
        div_local = document.getElementById("lecteur_video_local");
    }

    var audio;
    var SiAudioDes = true;
    var emetteur_audio = [];

    function Processus_evenement(){
        //Microphote desactivation
        $("#microphoneDes").on("click", async function(){
            if(!audio){
                await chargerAudio();
            }
            if(!audio){
                alert("La permission de l'audio n'est pas accordee");
                return;
            }
            if(SiAudioDes){
                audio.enabled = true;
                $(this).html("<span> <svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='currentColor' class='bi bi-mic-fill' viewBox='0 0 16 16'> <path d='M5 3a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0V3z'/> <path d='M3.5 6.5A.5.5 0 0 1 4 7v1a4 4 0 0 0 8 0V7a.5.5 0 0 1 1 0v1a5 5 0 0 1-4.5 4.975V15h3a.5.5 0 0 1 0 1h-7a.5.5 0 0 1 0-1h3v-2.025A5 5 0 0 1 3 8V7a.5.5 0 0 1 .5-.5z'/> </svg> </span>");
                //Nous executerons une fonction pour mettre a jour cette audio (emetteur)
                misAJourMedia(audio, emetteur_audio);
            }
            else{
                audio.enabled = false;
                $(this).html("<span> <svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='currentColor' class='bi bi-mic-mute-fill' viewBox='0 0 16 16'> <path d='M13 8c0 .564-.094 1.107-.266 1.613l-.814-.814A4.02 4.02 0 0 0 12 8V7a.5.5 0 0 1 1 0v1zm-5 4c.818 0 1.578-.245 2.212-.667l.718.719a4.973 4.973 0 0 1-2.43.923V15h3a.5.5 0 0 1 0 1h-7a.5.5 0 0 1 0-1h3v-2.025A5 5 0 0 1 3 8V7a.5.5 0 0 1 1 0v1a4 4 0 0 0 4 4zm3-9v4.879L5.158 2.037A3.001 3.001 0 0 1 11 3z'/> <path d='M9.486 10.607 5 6.12V8a3 3 0 0 0 4.486 2.607zm-7.84-9.253 12 12 .708-.708-12-12-.708.708z'/></svg> </span>");
                //Nous executerons une fonction pour supprimer cette audio (emetteur)
                supprimerMedia(emetteur_audio);
            }
            SiAudioDes =! SiAudioDes; //Cela signifie que dans les deux cas (muet ou pas) nous le rendons muet
            
        });
        $("#videoCamOnOff").on("click", async function(){
             if(video_eta == etat_video.Camera){
                await processusVideo(etat_video.Rien);
             }
             else{
                await processusVideo(etat_video.Camera);
             }
        });

        $("#ScreenShareOnOff").on("click", async function(){ // Systeme de partage d'ecran en utilisant l'api WebRTC getDisplayMedia (pour capturer un ecran)
            if(video_eta == etat_video.Capture_ecran){
               await processusVideo(etat_video.Rien);
            }
            else{
               await processusVideo(etat_video.Capture_ecran);
            }
       });
    }

    async function chargerAudio(){
        try{
            var fluxAudio = await navigator.mediaDevices.getUserMedia({
                video: false,
                audio: true
            });
            //La methode getAudioTracks() de l'interface MediaStream renvoie une sequence qui represente tous les objets MediaStreamTrack de ce flux
            audio = fluxAudio.getAudioTracks()[0];
            audio.enabled = false;
        }
        catch(e){
            console.log(e);
        }
    }

    function etatConnexion(connexion){
        /*la propriete connectionState de l'API RTCPeerConnection indique l'etat actuel de la connexion homologue 
        en renvoyant l'une des valeurs de chaine*/
        if(connexion && (connexion.connectionState == "new" || connexion.connectionState == "connecting" || connexion.connectionState == "connected")){
            return true; //si la condition est vraie
        }
        else{
            return false;  //au cas contraire
        }
    }

    var pairs_connection_ids = [];
    var pairs_connection = [];

    async function misAJourMedia(track, media_emetteur){
        //Ici nous examinons toutes lespossiblites de connexion entre pairs
        for(var connexion_id in pairs_connection_ids){
            if(etatConnexion(pairs_connection[connexion_id])){
                if(media_emetteur[connexion_id] && media_emetteur[connexion_id].track){
                    //La methode replaceTrack() remplace la piste actuellement utilise comme source de l'emetteur par une nouvelle piste
                    media_emetteur[connexion_id].replaceTrack(track);
                }
                else{
                    //La methode addTrack ajoute une nouvelle piste multimedia a l'ensemble de piste qui sera transmise a l'autre utilisateur
                    media_emetteur[connexion_id] == pairs_connection[connexion_id].addTrack(track);
                }
            }
        }
    }

    //cette fonction supprime la video de notre interface
    function supprimerMedia(media_emetteur){
        for(var connexion_id in pairs_connection_ids){
            if(media_emetteur[connexion_id] && etatConnexion(pairs_connection[connexion_id])){
                pairs_connection[connexion_id].removeTrack(media_emetteur[connexion_id]);
                media_emetteur[connexion_id] = null;
            }
        }
    }

    var emetteur_video = [];
    var pisteVideoCam;

    function supprimerFluxVideo(emetteur_video){
        if(pisteVideoCam){
            pisteVideoCam.stop();
            pisteVideoCam = null;
            local_div.srcObject = null;
            supprimerMedia(emetteur_video);
        }
    }

    async function processusVideo(nouvelEtatVideo){

        //Desactivation de la video
        if(nouvelEtatVideo == etat_video.Rien){
            $("#videoCamOnOff").html("<span> <svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='currentColor' class='bi bi-camera-video-off-fill' viewBox='0 0 16 16'> <path fill-rule='evenodd' d='M10.961 12.365a1.99 1.99 0 0 0 .522-1.103l3.11 1.382A1 1 0 0 0 16 11.731V4.269a1 1 0 0 0-1.406-.913l-3.111 1.382A2 2 0 0 0 9.5 3H4.272l6.69 9.365zm-10.114-9A2.001 2.001 0 0 0 0 5v6a2 2 0 0 0 2 2h5.728L.847 3.366zm9.746 11.925-10-14 .814-.58 10 14-.814.58z'/> </svg> </span>");
            
            $("#ScreenShareOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-down-square" viewBox="0 0 16 16"> <path fill-rule="evenodd" d="M15 2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2zM0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm8.5 2.5a.5.5 0 0 0-1 0v5.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V4.5z"/></svg></span> <div>Presenter maintenant</div>');


            video_eta == nouvelEtatVideo;
            supprimerFluxVideo(emetteur_video);
            return;
        }

        //Icone de desactivation
        if(nouvelEtatVideo == etat_video.Camera){
            $("#videoCamOnOff").html("<span> <svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='currentColor' class='bi bi-camera-video-fill' viewBox='0 0 16 16'> <path fill-rule='evenodd' d='M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2V5z'/> </svg> </span>");
        }

        try{
            var fluxVideo = null;
            if(nouvelEtatVideo == etat_video.Camera){
                //Ici nous invitons l'utilisateur a autorise l'utilisation d'une entree multimedia 
                fluxVideo = await navigator.mediaDevices.getUserMedia({
                    video:{
                        width: 1925,
                        height: 1085
                    },
                    audio:false
                })
            }
            //Ici nous invitons l'utilisateur a selectionner et a accorder l'utilisation de capturer le contenu d'un affichage
            else if(nouvelEtatVideo == etat_video.Capture_ecran){
                fluxVideo = await navigator.mediaDevices.getDisplayMedia({
                    
                    video:{
                        width: 1925,
                        height: 1085
                    },
                    audio:false
                });

                //Un gestionnaire pour un evenement actif qui est declare lorsqu'un objet MediaStream devient actif
                fluxVideo.oninactive = (e) =>{
                    //Nous allons donc supprimer le flux video pour les autres
                    supprimerFluxVideo(emetteur_video);
                    $("#ScreenShareOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-down-square" viewBox="0 0 16 16"> <path fill-rule="evenodd" d="M15 2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2zM0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm8.5 2.5a.5.5 0 0 0-1 0v5.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V4.5z"/></svg></span> <div>Presenter maintenant</div>');
                }
            }
            //La methode getVideoTracks() renvoie une sequence d'objet mediaStreamTrack representant les pistes videos de ce flux
            if(fluxVideo && fluxVideo.getVideoTracks().length > 0){
                pisteVideoCam = fluxVideo.getVideoTracks()[0];
                if(pisteVideoCam){
                    div_local.srcObject = new MediaStream([pisteVideoCam]);
                    misAJourMedia(pisteVideoCam, emetteur_video);
                }
            }
        }
        catch(e){
            console.log(e);
            return;
        }

        video_eta = nouvelEtatVideo;

        //Cette condition permet d'executer qu'une seule operation soit le partager d'ecran ou l'activation de la video
        if(nouvelEtatVideo == etat_video.Camera){
            //Avec video on
            $("#videoCamOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-camera-video-fill" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2V5z"/></svg> </span>');
            $("#ScreenShareOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-down-square" viewBox="0 0 16 16"> <path fill-rule="evenodd" d="M15 2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2zM0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm8.5 2.5a.5.5 0 0 0-1 0v5.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V4.5z"/></svg></span> <div>Presenter maintenant</div>');
        }
        else if(nouvelEtatVideo == etat_video.Capture_ecran){
            //Avec video off
            $("#videoCamOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-camera-video-off-fill" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M10.961 12.365a1.99 1.99 0 0 0 .522-1.103l3.11 1.382A1 1 0 0 0 16 11.731V4.269a1 1 0 0 0-1.406-.913l-3.111 1.382A2 2 0 0 0 9.5 3H4.272l6.69 9.365zm-10.114-9A2.001 2.001 0 0 0 0 5v6a2 2 0 0 0 2 2h5.728L.847 3.366zm9.746 11.925-10-14 .814-.58 10 14-.814.58z"/></svg> </span>');
            $("#ScreenShareOnOff").html('<span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-arrow-down-square text-success" viewBox="0 0 16 16"> <path fill-rule="evenodd" d="M15 2a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2zM0 2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2zm8.5 2.5a.5.5 0 0 0-1 0v5.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V4.5z"/></svg></span> <div class="text-success">Arreter le partage</div>');

        }
    }



    //Configuration
    var configurationICE = {
        iceServers:[
            {
                urls:"stun:stun.l.google.com:19302",
                urls:"stun:stun1.l.google.com:19302",
                
            },
            {
                urls: 'turn:my-turn-server.mycompany.com:19403',
                username: 'optional-username',
                credential: 'auth-token'
            }
        ]
    }

    var flux_video_distant = [];
    var flux_audio_distant = [];

    async function etablirConnexion(connid){
        //Maintenant nous pouvons acceder a la nouvelle connexion via ce processus
        var connexion = new RTCPeerConnection(configurationICE);  //Maintenant cette variable de connection possede de nombreuses proprietes de connection webrtc

        /*Tout dabord nous avons envoye des offres aux utilisateurs pour etablir une connexion sur le web
        Ceci sera donc envoye en utilisant ce point de connexion sur la methode de negociation*/
        connexion.onnegotiationneeded = async function(event) {
            await etablirOffre(connid);
        }

        //Apres avoir envoye l'offre, nous enverrons une connexion direct a tous les candidats
        connexion.onicecandidate = function(event){ //le onicecandidate est appele l'orsque le des candidats reseau deviennent disponibles
            if(event.candidate){
                processus_serveur(JSON.stringify({icecandidate: event.candidate}), connid);  //Il s'agit d'une fonction de processus pour envoyer des informations sur le candidat a d'autres utilisateurs
            }
        };
        connexion.ontrack = function(event){ //Cela indique lorsqu'une piste a ete envoye
            if(!flux_video_distant[connid]){
                flux_video_distant[connid] = new MediaStream();
            }
            if(!flux_audio_distant[connid]){
                flux_audio_distant[connid] = new MediaStream();
            }

            if(event.track.kind == "video"){
                flux_video_distant[connid].getVideoTracks().forEach((t) =>flux_video_distant[connid].removeTrack(t));
                flux_video_distant[connid].addTrack(event.track);

                //Apres avoir ajoute un conteneur video a la connexion, nous allons d'abord obtenir un lecteur video distant
                var lecteur_video_distant = document.getElementById("v_"+connid);  //v_: c'est ainsi que nous identifions un utilisateur particulier
                lecteur_video_distant.srcObject = null;
                //Puis nous definirons le flux video distant pour une connexion particulier
                lecteur_video_distant.srcObject = flux_video_distant[connid];
                lecteur_video_distant.load();
            }
            else if(event.track.kind == "audio"){ //C'est une propriete en lecture seule et renvoie une chaine definie dur audio si la piste est une piste audio et sur video s'il s'agit d'une video
                flux_audio_distant[connid].getAudioTracks().forEach((t) =>flux_audio_distant[connid].removeTrack(t));
                flux_audio_distant[connid].addTrack(event.track);

                var lecteur_video_distant= document.getElementById("a_"+connid); 
                lecteur_video_distant.srcObject = null;
    
                lecteur_video_distant.srcObject = flux_audio_distant[connid];
                lecteur_video_distant.load();
            }
        };

        pairs_connection_ids[connid] = connid; //On etablit la connexion, il sera stocke sous forme de tableau
        pairs_connection[connid] = connexion;

        //Fonction pour mettre a jour le media
        if(video_eta == etat_video.Camera || video_eta == etat_video.Capture_ecran){
            if(pisteVideoCam){
                misAJourMedia(pisteVideoCam, emetteur_video);
            }
            
        }

        return connexion;
        
    }

    async function etablirOffre(connid){
        var connection = pairs_connection[connid];
        var offer = await connection.createOffer();
        await connection.setLocalDescription(offer);
        processus_serveur(JSON.stringify({
            offer: connection.localDescription,
        }), connid);
    }
    
    async function processusSDP(message, from_connid){
        message = JSON.parse(message);
        if(message.answer){
            //S'il s'agit d'une reponse alors l'expediteur definira cette reponse comme sa description a distance
            await pairs_connection[from_connid].setRemoteDescription(new RTCSessionDescription(message.answer))
        }
        else if(message.offer){
            if(!pairs_connection[from_connid]){
                await etablirConnexion(from_connid)
            }

            await pairs_connection[from_connid].setRemoteDescription(new RTCSessionDescription(message.offer))

            var answer = await pairs_connection[from_connid].createAnswer();
            await pairs_connection[from_connid].setLocalDescription(answer);

            //Ensuite nous le renverrons a l'expediteur qui nous a envoye
            processus_serveur(JSON.stringify({  //JSON.stringfy convertie une valeur javascript en chaine json
                answer: answer,
            }), 
            from_connid);
        }
        else if(message.icecandidate){
            if(!pairs_connection[from_connid]){
                await etablirConnexion(from_connid);
            }
            try{
                //Lorseque notre application recoit un nouveau candidat ICE de l'homologue distant via son canal de signalisation il transmet le candidat nouvellement recu RTCPPeerConnection.addIceCandidate() du navigateur en appelant
                await pairs_connection[from_connid].addIceCandidate(message.icecandidate);
            }
            catch(e){
                console.log(e);
            }
        }
    }

    async function fermerConnexion(connid){
        pairs_connection_ids[connid] = null;
        if(pairs_connection[connid]){
            pairs_connection[connid].close();
            pairs_connection[connid] = null;
        }
        //On doit aussi supprimer le flux audio
        if(flux_audio_distant[connid]){
            flux_audio_distant[connid].getTracks().forEach((t) => {
                if(t.stop){
                    t.stop();
                }
            })
            flux_audio_distant[connid] = null;
        }
        //On doit aussi supprimer le flux video
        if(flux_video_distant[connid]){
            flux_video_distant[connid].getTracks().forEach((t) => {
                if(t.stop){
                    t.stop();
                }
            })
            flux_video_distant[connid] = null;
        }
    }

    return {
        etablirNouvelleConnexion: async function(connid){
            await etablirConnexion(connid);
        },
        //On cree une fonction de propriete
        init: async function(fonction_SDP, ma_connexion_id){
            await _init(fonction_SDP, ma_connexion_id);
        },

        processusClientFonction: async function(donnees, from_connid){
            await processusSDP(donnees, from_connid);
        },

        fermerConnexionAppel: async function(connid){
            await fermerConnexion(connid);
        }
    };
})();
var monApplication = (function(){ //Ceci est une fonction immediatement invoquee

    var socket = null;
    var user_id ="";
    var reunionId ="";

    function initialisation(uid, rid){
        user_id = uid;
        reunionId = rid;
        //On affiche la video
        $("#reunionContainer");
        //Nous voulons aussi afficher le nom d'utilisateur
        $("#moi h2").text(user_id + "(moi)");
        document.title = user_id;

        processus_signalisation_serveur();

        //Pour gerer la partie message
        gestion_evenement_message();
    }

    function processus_signalisation_serveur(){
        socket = io.connect();

        var fonction_SDP = function(donnees, to_connid){
            socket.emit("processusSDP", {  //Cette methode permet d'envoyer des informations du client au serveur
                message: donnees,
                to_connid: to_connid
            })
        }

        socket.on("connect", () =>{
            //On verifie si le socket est connecte
            if(socket.connected){
                //On initialise la fonction init ici
                processusApplication.init(fonction_SDP, socket.id);  //Nous avons donc eu acces a cette propriete de fonction
                if(user_id != ""  && reunionId != ""){
                    //Ensuite nous envoyons au serveur en utilisant socket.io 
                    socket.emit("userconnect", {
                        displayName: user_id,
                        reunionide : reunionId  //reunionide c'est la reunion a la quelle on a participe
                    });  //Ainsi on peut obtenir les informations envoyees depuis le site client
                }
            }
        });

        socket.on("inform_autres_disconnexion_utilisateurs", function(donnees){
            //Nous allons supprimer l'interface utilisateur de l'utilisater qui s'est deconnecte
            $("#"+donnees.connId).remove();

            //Ici nous allons mettre a jour le nombre de particpant sur l'interface des autres utilisateurs en les supprimant
            $("#participant_"+donnees.connId+"").remove();

            processusApplication.fermerConnexionAppel(donnees.connId);
        });
        socket.on("inform_autres_propos_moi", function(donnees){
            ajouterUtilisateur(donnees.other_user_id, donnees.connId);
            processusApplication.etablirNouvelleConnexion(donnees.connId);    //Cette fonction permet d'etablir une connection avec d'autres utilisateurs pour envoyer de la video et audio entre navigateurs sans avoir besoin d'un serveur

        });


        //video partie 2 
        /*socket.on("afficherfileMessage", function (donnees){
            var time=new Date();
            var ltime= time.toLocaleString("en-US",{
                hour:"numeric",
                minute:"numeric",
                hour12:true
            })
            var attachFileAreaForOther=doocument.querySelector(".show-attach-file");

            attachFileAreaForOther.innerHTML+="<div class='left-align' style='display:flex;align-items:center;'><img  src='piblic/other.png' style='height:40px;width:40px'class='caller-image circle'><div style='font-weight:600px;margin:0 5px;'>"+donnees.username+"</div>:</div><a style='color:#007bff;' href='"+donnees.filePath+"' download>"
            +donnees.fileName+"</a><div></div><br/>"
        })*/






        socket.on("inform_moi_propos_autres", function(autres_utilisateurs){
            if(autres_utilisateurs){
                for(var i=0; i<autres_utilisateurs.length; i++){
                    ajouterUtilisateur(autres_utilisateurs[i].user_id, autres_utilisateurs[i].connectionId);
                    processusApplication.etablirNouvelleConnexion(autres_utilisateurs[i].connectionId);
                }
            }
              

        });
        socket.on("processusSDP", async function(donnees){
            await processusApplication.processusClientFonction(donnees.message, donnees.from_connid);
        });

        socket.on("afficherMessage", function(donnees){
            //Pour afficher l'heure du message
            var temps = new Date();
            var tempsLocal = temps.toLocaleString("en-US", {
                hour: "numeric",
                minute: "numeric",
                hour12: true
            });
            
            var block = $("<div style='background-color: #77b6fe44; padding: 5px; border-radius: 5px; display: inline-block; margin-bottom: 5px;'>").html("<span class='font-weight-bold me-3' style='background-color: black; padding: 0px 4px; border-radius: 3px; color: white;'>"+donnees.from+"</span><span style='font-family: ALGERIAN;'>"+tempsLocal+"</span></br><span style='margin: 5px 10px; font-size: 18px;'>"+donnees.message+"</span>");
            //Maintenant on declare une variable pour afficher les messages
            $("#messages").append(block);
        });
    }

    //Partie message
    function gestion_evenement_message(){
        //On recupere le champ de saisi (input)
        $("#boutonEnvoi").on("click", function(){
            //on envoie le message
            socket.emit("envoiMessage", $("#contenuMessage").val());
            
            //On duplique aussi ce block de code ici pour que tous les utilisateurs puissent voir les messages
            var temps = new Date();
            var tempsLocal = temps.toLocaleString("en-FR", {
                hour: "numeric",
                minute: "numeric"
            });
            
            var block = $("<div style='background-color: #77b6fe44; padding: 5px; border-radius: 5px; display: inline-block; margin-bottom: 5px;'>").html("<span class='font-weight-bold me-3' style='background-color: black; padding: 0px 4px; border-radius: 3px; color: white;'>"+user_id+"</span><span style='font-family: ALGERIAN;'>"+tempsLocal+"</span></br><span style='margin: 5px 10px; font-size: 18px;'>"+$("#contenuMessage").val()+"</span>");
            //Maintenant on declare une variable pour afficher les messages
            $("#messages").append(block);

            //Apres on reinitialise la valeur du champ
            $("#contenuMessage").val("");
        });

    }

    

    function ajouterUtilisateur(autre_id_utilisateur, connId){
        //On va creer un clone de notre notre modele division
        var nouveauDiv = $("#otherTemplate").clone();
        //Le nouveau identifiant est egal a l'attribut du nouveau div
        nouveauDiv = nouveauDiv.attr("id", connId).addClass("other");    //La nouvelle division sera mise a jour a chaque fois que nous ajouterons un nouveau
        nouveauDiv.find("h2").text(autre_id_utilisateur);   //C'est pour trouver le nom de l'utilisateur afin de l'afficher
        nouveauDiv.find("video").attr("id", "v_"+connId);  //v_ pour video, ex: <video id="v_kjnkd"></video>
        nouveauDiv.find("audio").attr("id", "a_"+connId);
        nouveauDiv.show();   //ceci pour affcher le div
        $("#divUsers").append(nouveauDiv);  //Permet d'ajouter l'objet chaine

        //Partie participant
        $(".afficher-participant").append('<div class="afficher-nom-participant mt-2 ms-2 p-2" style="background-color: #77b6fe44; color: white; border-radius: 5px; position: relative;" id="participant_'+connId+'">'+autre_id_utilisateur+' <span style="position: absolute; right: 0;"><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="currentColor" class="bi bi-dot" viewBox="0 0 16 16" style="color: #00ff00;"><path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg></span> </div>');
    }

    /*Ici nous allons creer le systeme d'enregistrement de notre reunion*/

    $(document).on("click", ".commencer-enregistrement", function(){
        //Au moment de l'enregistrement nous allons afficher un message qui permet d'arreter l'enregistrement
        var div = $(this).removeClass().addClass("arreter-enregistrement");
        div.html('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-record-btn" viewBox="0 0 16 16" style="color:red;"><path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm15 0a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4z"/></svg><br><span style="margin: 0px 14px;">Arreter</span>');
        //Fonction pour enregistrer
        commencerEnregistrement();
    });

    $(document).on("click", ".arreter-enregistrement", function(){
        //Ici nous voulons a nouveau enregistrer
        var div = $(this).removeClass().addClass("commencer-enregistrement");
        div.html('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-record-btn" viewBox="0 0 16 16" style="color:red;"><path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V4zm15 0a1 1 0 0 0-1-1H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4z"/></svg><br>Enregistrer');
        //Fonction pour arreter l'enregistrement
        enregistrementMedia.stop();
    });

    var enregistrementMedia;
    var element = [];

    
    //Fonction pour enregistrer l'ecran
    async function captureEcran(contraintes_media = {
        video: true
    }){
        const fluxEcran = await navigator.mediaDevices.getDisplayMedia(contraintes_media);
        return fluxEcran;
    }

    //Fonction pour enregistrer l'audio
    async function captureAudio(contraintes_media = {
        video: false,
        audio: true
    }){
        const fluxAudio = await navigator.mediaDevices.getUserMedia(contraintes_media);
        return fluxAudio;
    }

    async function commencerEnregistrement(){
        const fluxEcran = await captureEcran();  //Pour enregistrer l'ecran
        const fluxAudio = await captureAudio();  //Pour enregistrer l'audio
        const flux = new MediaStream([...fluxEcran.getTracks(), ...fluxAudio.getTracks(),]);

        //Nous utilisons ici l'objet mediaRecorder
        enregistrementMedia = new MediaRecorder(flux);

        //Nous allons commencer a enregistrer le media
        enregistrementMedia.start();

        //Avant d'arreter notre enregistrement nous devons nous assurer que les donnees ont bien ete enregistrer
        enregistrementMedia.onstop = function(evenement){
            //Nous allons demander a l'utilisateur de donner un nom pour le fichier
            var nomFichier = prompt("Entrer le nom du fichier");

            //Apres l'enreistrement nous allons creer un lien de telechargement de notre fichier
            flux.getTracks().forEach((piste) => piste.stop());     //Nous allons dabord arreter la piste

            /*Un objet Blob represente un objet semblable a un fichier qui est immuable et qui contient des donnees brutes.
            L'interface File est basee sur l'interface Blob et herite des fonctionnalites de cette derniere tout en ajoutant des 
            fonctionnalites pour gerer les fichiers sur le systeme de l'utiisateur*/

            const blob = new Blob(element, {
                type: "video/mp4"
            });

            const chemin = window.URL.createObjectURL(blob);
            //On cree un lien
            const lien = document.createElement("a");
            //Nous allons mettre en forme notre lien
            lien.style.display = "none";
            lien.href = chemin;
            //on fait la concatenation avec l'extension
            lien.download = nomFichier + ".mp4"; 
            //On ajoute un element a la fin de la liste des enfants du body specifie 
            document.body.appendChild(lien);
            lien.click();
            setTimeout(() => {
                document.body.removeChild(lien);
                window.URL.revokeObjectURL(chemin);
            }, 100)

        }

        enregistrementMedia.ondataavailable = function(evenement){
            element.push(evenement.data);
        }
    }
    var base_url=window.location.origin;

    $(document).on("change",".custom-file-input", function(){
        var fileName=$(this).val().split("\\").pop();
        $(this).siblings(".custom-file-label").addClass("selected").html(fileName);
    })


    $(document).on("click",".share-attach", function(e){
        e.preventDefault();
       var att_img= $("#customFile").prop('files')[0];
       var formData=new FormData();
       formData.append("zipfile",att_img);
       formData.append("reunion_id",reunionId);
       formData.append("username",user_id);
       console.log(formData);
       $.ajax({
        url :base_url+"/attachimg",
        type:"POST",
        data:formData,
        contentType:false,
        processData:false,
        success: function(response){
            console.log(response)
        },
        error:function(){
            console.log("error");
        },

       });

       /*var attachFileArea = document.querySelector(".show-attach-file");
       var attachFileName = $("#customFile").val().split("\\").pop();
       var attachFilePath = "public/attachment/"+reunionId+"/"+attachFileName;
       attachFileArea.innerHTML += "<div class='left-align' style='display:flex;align-items:center;'><img  src='public/other.png' style='height:40px;width:40px'class='caller-image circle'><div style='font-weight:600;margin:0 5px;'>"+user_id+"</div>:<div><a style='color:#007bff;' href='"+attachFilePath+"' download>"
        +attachFileName+"</a></div></div><br/>";
        $("label.custom-file-label").text("");
        socket.emit("fileTransferToOther",{
            username:user_id,
            reunionid:reunionId,
            filePath:attachFilePath,
            fileName:attachFileName,
        });*/

    })

    return {
        _init: function(utiisateur_id, reunion_id){
            initialisation(utiisateur_id,reunion_id);
        }
    }
})();
processus_signalisation_serveur