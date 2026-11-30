import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * Trusted server-side CLI script to assign the Administrator custom claim.
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json \
 *   npx ts-node scripts/set-admin.ts <admin-email>
 */
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error('Usage: npx ts-node scripts/set-admin.ts <user-email>');
    process.exit(1);
  }

  admin.initializeApp();
  const user = await admin.auth().getUserByEmail(email);
  await admin.auth().setCustomUserClaims(user.uid, { admin: true });

  const databaseId =
    process.env.FIRESTORE_DATABASE_ID ||
    'ai-studio-mealbridge-d6a94ade-aa0b-4871-8e8c-f3408dc86d18';
  const db = getFirestore(admin.app(), databaseId);
  const now = new Date().toISOString();
  await db.collection('admins').doc(user.uid).set({
    uid: user.uid,
    email,
    createdAt: now,
  });

  await db.collection('users').doc(user.uid).set(
    {
      uid: user.uid,
      name: user.displayName || 'Platform Administrator',
      email,
      phone: '',
      role: 'admin',
      organizationName: 'MEALBRIDGE Administration',
      organizationType: 'Platform Governance',
      address: 'Headquarters',
      city: 'Global',
      serviceArea: 'Platform-wide',
      verificationDetails: 'Provisioned via Firebase Admin SDK CLI',
      verificationStatus: 'verified',
      isAvailable: false,
      isSuspended: false,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  console.log(`Successfully granted admin custom claim to ${email} (${user.uid}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
