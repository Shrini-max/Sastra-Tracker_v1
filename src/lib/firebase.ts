import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Note: In a real app, these would come from environment variables.
// The user provided a specific config in their snippets which I've adapted here.
const firebaseConfig = {
  apiKey: "AIzaSyAvjCGKwGIEKAs4COJZFmhBJpLYHUe67YQ",
  authDomain: "sastra-tracker.firebaseapp.com",
  projectId: "sastra-tracker",
  storageBucket: "sastra-tracker.firebasestorage.app",
  messagingSenderId: "147104906938",
  appId: "1:147104906938:web:b562b6b6f81639b390cc83"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const FB_ON = !!firebaseConfig.apiKey;
