// Script to set up clinic and user data in Firestore
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, Timestamp } from 'firebase/firestore';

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
const db = getFirestore(app);

const email = "hossamsharif1990@gmail.com";
const password = "Hossam1990@";
const clinicId = "clinic-demo";
const uid = "JiHGotQEGAgWp9LCpOraX9Oh6eU2";

async function setupData() {
  try {
    // Sign in first
    console.log("Signing in...");
    await signInWithEmailAndPassword(auth, email, password);
    console.log("Signed in successfully");

    // Create clinic document
    console.log("Creating clinic document...");
    const clinicRef = doc(db, 'clinics', clinicId);
    await setDoc(clinicRef, {
      name: "Demo Clinic",
      currency: "USD",
      currencySymbol: "$",
      language: "en",
      expenseCategories: ["Utilities", "Supplies", "Rent", "Salaries", "Other"],
      balanceCash: 0,
      balanceBank: 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    console.log("Clinic document created");

    // Create user document
    console.log("Creating user document...");
    const userRef = doc(db, `clinics/${clinicId}/users`, uid);
    await setDoc(userRef, {
      email: email,
      name: "Hossam Sharif",
      role: "ADMIN",
      active: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    console.log("User document created");

    console.log("\n✅ Setup complete!");
    console.log("\n⚠️  IMPORTANT: You need to set custom claims for the user.");
    console.log("Go to Firebase Console > Authentication > Users");
    console.log(`Find user: ${email}`);
    console.log("Or use Firebase Admin SDK to set claims:");
    console.log(`  clinicId: "${clinicId}"`);
    console.log(`  role: "ADMIN"`);

    process.exit(0);
  } catch (error) {
    console.error("Error:", error.code, error.message);
    process.exit(1);
  }
}

setupData();
