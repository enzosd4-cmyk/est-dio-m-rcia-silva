/* ===========================================================
   CONFIGURAÇÃO DO FIREBASE
   Enquanto estiver "null", o site funciona normalmente (agendamento
   pelo WhatsApp), mas o painel da equipe e o bloqueio de horários
   ficam desligados.

   Para ligar: siga o passo a passo do arquivo LEIA-ME-FIREBASE.md e
   cole aqui o objeto que o Firebase mostra. Exemplo:

   var FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "seu-projeto.firebaseapp.com",
     projectId: "seu-projeto",
     storageBucket: "seu-projeto.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abcdef"
   };
   =========================================================;
*/
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAGuJIWd8VuD64A81TldZYYmMOZTzsJqvA",
  authDomain: "estudio-marcia-silva.firebaseapp.com",
  projectId: "estudio-marcia-silva",
  storageBucket: "estudio-marcia-silva.firebasestorage.app",
  messagingSenderId: "792485442380",
  appId: "1:792485442380:web:d4c3a482e7affe5cdf55e9"
};



// E-mail que o Firebase usa para o login "usuário". Se a pessoa digitar só
// o usuário (ex.: estudiomarcia7422), o site completa com este final.
const LOGIN_DOMINIO = "@equipe.estudiomarcia.com"
