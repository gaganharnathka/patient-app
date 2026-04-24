import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAtCzX8EwsVzcsd4MRE0wxSi_0p1E-2WD8",
  authDomain: "patient-app-781a0.firebaseapp.com",
  projectId: "patient-app-781a0",
  storageBucket: "patient-app-781a0.firebasestorage.app",
  messagingSenderId: "904052219853",
  appId: "1:904052219853:web:21e8554e6a881766c36e84"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);