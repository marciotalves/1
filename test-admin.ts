import admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

async function test() {
  try {
    const snapshot = await db.collection('users').limit(1).get();
    console.log("Admin SDK works! Found users:", snapshot.size);
  } catch (e) {
    console.error("Admin SDK error:", e);
  }
}

test();
