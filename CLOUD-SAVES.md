# Google login and cloud saves

The game works in guest mode without Firebase. Guest progress remains in the original browser storage keys.

To enable Google sign-in:
1. Create a Firebase project at https://console.firebase.google.com/ (Spark is sufficient for small-scale testing).
2. Register a Web app; copy the public Firebase SDK configuration into `firebase-config.json` (no service account or secret key).
3. In Authentication, enable Google as a sign-in provider and set the support email.
4. Add the actual Neon District hosting hostname under Authentication > Settings > Authorized domains.
5. Create a Cloud Firestore database and deploy the exact rules from `firestore.rules` before using it.
6. Deploy this repository and test sign-in in Chrome and the Android PWA, using two accounts and two devices. Google popup support depends on browser/PWA context.
7. When a new account has no cloud save, it can explicitly copy the guest's local progress. Each account uses separate local keys and a private Firestore document. The first successful save uploads progress, wardrobe and selected avatar. Cloud sync is throttled to 45 seconds; Save Now requests immediate sync. A revision check refuses to overwrite a newer save from another device. Refresh to resolve a conflict.

Do not set permissive Firestore rules. Do not commit OAuth client secrets or service-account credentials. This game is a client-side single-player game: users can modify their own saves, so these rules are not an anti-cheat system.
