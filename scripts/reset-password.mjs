// Reset a Firebase Auth user's password using the Firebase CLI's stored credentials.
// No service account key needed — reuses the refresh token from `firebase login`.
// Usage: node scripts/reset-password.mjs <email> <newPassword>
import fs from 'fs';
import os from 'os';
import path from 'path';
import admin from 'firebase-admin';

const PROJECT_ID = 'midisysai';
// Public OAuth client used by firebase-tools (not a secret).
const CLIENT_ID = '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com';
const CLIENT_SECRET = 'j9iVZfS8kkCEFUPaAeJV0sAi';

const email = process.argv[2] || 'admin@clinic.com';
const newPassword = process.argv[3] || 'Hossam1990@';

const configPath = path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json');
const cli = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const refreshToken = cli.tokens && cli.tokens.refresh_token;
if (!refreshToken) {
  console.error('No refresh token found. Run: npx firebase login');
  process.exit(1);
}

// Build an "authorized_user" ADC credential file from the CLI refresh token.
const adcPath = path.join(os.tmpdir(), `fb-adc-${process.pid}.json`);
fs.writeFileSync(adcPath, JSON.stringify({
  type: 'authorized_user',
  client_id: CLIENT_ID,
  client_secret: CLIENT_SECRET,
  refresh_token: refreshToken,
}));

async function main() {
  try {
    admin.initializeApp({
      credential: admin.credential.cert ? admin.credential.refreshToken(adcPath) : undefined,
      projectId: PROJECT_ID,
    });

    console.log(`Looking up user: ${email}`);
    const user = await admin.auth().getUserByEmail(email);
    console.log(`Found UID: ${user.uid}`);

    await admin.auth().updateUser(user.uid, { password: newPassword });
    console.log(`\n✅ Password reset for ${email}`);
    console.log(`   New password: ${newPassword}`);

    // Make sure the account is enabled so login works.
    if (user.disabled) {
      await admin.auth().updateUser(user.uid, { disabled: false });
      console.log('   (account was disabled — re-enabled it)');
    }
    console.log('   Custom claims:', JSON.stringify(user.customClaims || {}));
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error:', err.code || '', err.message);
    process.exit(1);
  } finally {
    try { fs.unlinkSync(adcPath); } catch {}
  }
}

main();
