const firebaseConfig = {
  apiKey: "AIzaSyCQwzpfLz0Nf6hsNj8u-L8sA4T5LUIwzJo",
  authDomain: "egypt-air-eeb16.firebaseapp.com",
  projectId: "egypt-air-eeb16",
  storageBucket: "egypt-air-eeb16.firebasestorage.app",
  messagingSenderId: "1093006969598",
  appId: "1:1093006969598:web:f71ea31a3af486cd3a73af"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
