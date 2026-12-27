importScripts("/captain-firebase-config.js");
if (self.CAPTAIN_FIREBASE_CONFIG) {
  importScripts("https://www.gstatic.com/firebasejs/9.22.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/9.22.2/firebase-messaging-compat.js");
  firebase.initializeApp(self.CAPTAIN_FIREBASE_CONFIG);
  firebase.messaging();
}