// Script to set custom claims for a Firebase user
// Run with: node scripts/set-custom-claims.mjs
// Requires: GOOGLE_APPLICATION_CREDENTIALS env var or gcloud auth application-default login

import admin from 'firebase-admin';

// Initialize with Application Default Credentials
admin.initializeApp({
  projectId: 'midisysai'
});

const uid = "JiHGotQEGAgWp9LCpOraX9Oh6eU2";
const clinicId = "clinic-demo";
const role = "ADMIN";

async function setCustomClaims() {
  try {
    console.log(`Setting custom claims for UID: ${uid}`);
    console.log(`  clinicId: ${clinicId}`);
    console.log(`  role: ${role}`);

    await admin.auth().setCustomUserClaims(uid, {
      clinicId: clinicId,
      role: role
    });

    console.log("\n✅ Custom claims set successfully!");
    console.log("The user can now log in to the app.");

    // Verify the claims were set
    const user = await admin.auth().getUser(uid);
    console.log("\nVerified claims:", user.customClaims);

    process.exit(0);
  } catch (error) {
    console.error("Error setting custom claims:", error.message);
    console.error("\nMake sure you have one of the following:");
    console.error("1. GOOGLE_APPLICATION_CREDENTIALS env var pointing to a service account JSON file");
    console.error("2. Run: gcloud auth application-default login");
    process.exit(1);
  }
}

setCustomClaims();
