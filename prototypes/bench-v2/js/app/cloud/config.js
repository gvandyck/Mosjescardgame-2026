/* Bench v2: the Firebase web config of the "mosjes-bench" project (FIREBASE-PLAN.md step F6; made 2 Dec 2026).
   This config isn't secret (every Firebase website shows it); the security comes from firestore.rules.
   With this set the game uses the cloud save (Google sign-in). ?local forces the device save (the Playwright specs);
   ?emulator uses the Firebase Emulator Suite on this PC instead (fake accounts, nothing online). */
window.MosjesCloudConfig = {
  apiKey: 'AIzaSyCkGGyNEFb2OphV80HdwsL0oOjf8duxE4k',
  authDomain: 'mosjes-bench.firebaseapp.com',
  projectId: 'mosjes-bench',
  storageBucket: 'mosjes-bench.firebasestorage.app',
  messagingSenderId: '209734995379',
  appId: '1:209734995379:web:6f6b1d136501154bc28fc6'
};
