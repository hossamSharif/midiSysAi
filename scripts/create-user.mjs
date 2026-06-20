// Script to create a Firebase user
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBKawSITa43Td39db7blYAJflXiXG1mKXc",
  authDomain: "midisysai.firebaseapp.com",
  projectId: "midisysai",
  storageBucket: "midisysai.firebasestorage.app",
  messagingSenderId: "325599766999",
  appId: "1:325599766999:web:f45441e0820228c22d0392"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const email = "hossamsharif1990@gmail.com";
const password = "Hossam1990@";

console.log(`Creating user: ${email}`);

try {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  console.log("User created successfully!");
  console.log("UID:", userCredential.user.uid);
  console.log("Email:", userCredential.user.email);
  process.exit(0);
} catch (error) {
  if (error.code === 'auth/email-already-in-use') {
    console.log("User already exists with this email.");
    process.exit(0);
  }
  console.error("Error creating user:", error.code, error.message);
  process.exit(1);
}
