// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBh1QkHvHeLYk9rWSE44Iv4Ut3BzGEVc-g",
  authDomain: "v-v-properties.firebaseapp.com",
  projectId: "v-v-properties",
  storageBucket: "v-v-properties.firebasestorage.app",
  messagingSenderId: "652923350549",
  appId: "1:652923350549:web:686e7fb64f7b302fe2681c",
  measurementId: "G-X1N51X19FT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);