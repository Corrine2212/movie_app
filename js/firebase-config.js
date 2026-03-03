// js/firebase-config.js
// 🔑 Replace these with YOUR Firebase project config
// Firebase Console → Project Settings → Your apps → Web app → Config

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore }  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBJieP-YgjmhswZ786Qk3YQRKg2kVtskrE",
  authDomain: "movie-app-1b668.firebaseapp.com",
  projectId: "movie-app-1b668",
  storageBucket: "movie-app-1b668.firebasestorage.app",
  messagingSenderId: "457917193013",
  appId: "1:457917193013:web:333f717e933706c8f50a7c",
  measurementId: "G-2JQSZD30Y2"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
