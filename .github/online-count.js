// Counts the players online now (profile lastSeen in the last 6 minutes; the game moves it every 5 minutes while open,
// PresenceHeartbeat.cs) and those seen in the last 24 hours, and prints {"online", "today", "updatedAt"}: nothing else
// about the players leaves Firestore. Run by .github/workflows/online.yml; the key comes from the ONLINE_COUNTER_KEY
// secret (a read-only service account: Cloud Datastore Viewer). Locally: node online-count.js <key.json>
const admin = require('firebase-admin');

const key = process.argv[2] ? require(require('path').resolve(process.argv[2])) : JSON.parse(process.env.ONLINE_COUNTER_KEY || 'null');
if (!key) {
  console.error('No key: set ONLINE_COUNTER_KEY or pass a key file.');
  process.exit(1);
}
admin.initializeApp({ credential: admin.credential.cert(key), projectId: 'kalenoth' });
const users = admin.firestore().collection('users');
const since = (minutes) => admin.firestore.Timestamp.fromMillis(Date.now() - minutes * 60000);

(async () => {
  // count(): about one read per 1000 players, whatever the number of players.
  const [online, today] = await Promise.all([
    users.where('lastSeen', '>=', since(6)).count().get(),
    users.where('lastSeen', '>=', since(24 * 60)).count().get()
  ]);
  console.log(JSON.stringify({ online: online.data().count, today: today.data().count, updatedAt: new Date().toISOString() }));
})().catch((error) => {
  console.error('Count failed:', error.message);
  process.exit(1);
});
