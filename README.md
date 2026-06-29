# Data Excellence Wizard — Deployment auf Render.com

Kleiner Node-Server (ohne externe Abhängigkeiten), der den Wizard erst nach **Login** ausliefert. Echte Authentifizierung je Person: Passwörter werden mit `scrypt` gehasht gespeichert, die Sitzung läuft über ein HMAC-signiertes, `HttpOnly`-Cookie.

> **Datenhaltung:** Die erfassten Daten der Organisationen liegen weiterhin **lokal im Browser** (localStorage) der jeweiligen Person — passend zur „Eigenarbeit" je Organisation. Der Login schützt den Zugang zum Werkzeug, nicht eine zentrale Datenbank. Zentrale, geteilte Datenhaltung wäre eine eigene nächste Ausbaustufe.

## Dateien
```
server.js              Auth-Server (Node-Bordmittel, keine npm-Pakete)
wizard.content.html    Der Wizard (Kopie aus ../data-excellence-wizard.html)
users.json             Benutzerliste mit Namen + Passwort-Hash
scripts/hash-password.js  Hilfsskript zum Erzeugen von Passwort-Hashes
render.yaml            Render-Blueprint (ein-Klick-Konfiguration)
package.json           start-Script
```

## Benutzer anlegen / Passwörter setzen

1. Hash für ein Passwort erzeugen:
   ```bash
   node scripts/hash-password.js "GewünschtesPasswort"
   # → scrypt$<salt>$<hash>
   ```
2. In `users.json` einen Eintrag pro Person ergänzen:
   ```json
   { "username": "vorname.nachname", "name": "Vorname Nachname (Org)", "hash": "scrypt$…" }
   ```
3. Committen und deployen.

> Voreingestellt ist ein Demo-Benutzer **`martin.reichhart`** mit Passwort **`DataStewards!2026`** — bitte vor dem Produktivbetrieb ändern und weitere Data Stewards ergänzen.

## Deployment auf Render

**Variante A — Blueprint (empfohlen):**
1. Diesen Ordner in ein Git-Repository legen (GitHub/GitLab).
2. In Render: **New → Blueprint**, Repo auswählen. Render liest `render.yaml`, legt den Web Service an und erzeugt `SESSION_SECRET` automatisch.
3. Nach dem Deploy ist die App unter der Render-URL erreichbar; Aufruf zeigt zuerst die Anmeldemaske.

**Variante B — manuell:**
1. Render: **New → Web Service**, Repo auswählen, Root = dieser Ordner.
2. **Build Command:** leer lassen (keine Abhängigkeiten). **Start Command:** `node server.js`.
3. Unter **Environment** setzen:
   - `SESSION_SECRET` = langer Zufallswert (z. B. `openssl rand -hex 32`)
   - `NODE_ENV` = `production`
4. **Health Check Path:** `/health`.

## Wizard aktualisieren
Der Wizard ist eine Kopie. Nach Änderungen an `../data-excellence-wizard.html`:
```bash
cp ../data-excellence-wizard.html ./wizard.content.html
```
dann neu committen/deployen.

## Lokaler Test
```bash
SESSION_SECRET=test node server.js
# Browser: http://localhost:3000  → Login: martin.reichhart / DataStewards!2026
```

## Sicherheitshinweise (für den Produktivbetrieb)
- `SESSION_SECRET` zwingend als Umgebungsvariable setzen (nie im Code).
- Render liefert automatisch HTTPS; das Session-Cookie wird in `production` mit `Secure` gesetzt.
- Passwort-Reset erfolgt im Prototyp administrativ (neuen Hash in `users.json`). Ein echter E-Mail-Reset-Flow wäre ein nächster Schritt.
- Rate-Limiting/Brute-Force-Schutz ist nicht enthalten — für eine geschlossene Runde vertretbar, vor breiterer Öffnung nachzurüsten.
