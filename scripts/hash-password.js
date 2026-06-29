#!/usr/bin/env node
/* Erzeugt einen Passwort-Hash für users.json.
   Aufruf:  node scripts/hash-password.js "DasGewünschtePasswort"
   Ausgabe: scrypt$<salt>$<hash>  -> in users.json beim Benutzer als "hash" eintragen. */
const crypto = require('crypto');
const pw = process.argv[2];
if (!pw) {
  console.error('Bitte Passwort als Argument übergeben:\n  node scripts/hash-password.js "MeinPasswort"');
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(pw, salt, 32);
console.log('scrypt$' + salt.toString('hex') + '$' + hash.toString('hex'));
