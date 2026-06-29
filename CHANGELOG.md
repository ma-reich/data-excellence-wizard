# Changelog

## v0.1.0 — 2026-06-29

Erstes Release des **Data Excellence Wizard Tourismus Österreich** (Prototyp).

### Enthalten
- Geführter Wizard über alle fünf Ebenen (E1 Standort, E2 Strategie, E3 Dimensionen, E4 Maßnahmen, E5 Brücke).
- Sechs Data-Excellence-Dimensionen mit Self-Assessment (je 6 Fragen, Skala 1–5) und CMMI-nahem 5-stufigem Reifegradmodell.
- Reifegradspinne (heute vs. Ziel) je Organisation und aggregiertes Gesamtbild (kein Benchmarking, aggregiert/anonymisiert).
- Mehrere Organisationen mit variabler **Erhebungstiefe** (minimal/mittel/vollständig).
- **Konfigurationsgetrieben & erweiterbar:** Dimensionen, Fragen und Asset-Attribute live ergänzbar.
- E1 Asset Register als Detailkarten; Attribut-Katalog mit Kern-Attributen + organisationsspezifischen optionalen Attributen.
- RACI-Rollen und Prozesse mit Datenbeständen verknüpft.
- **Vorschlags-Engine:** leitet aus E1/E2 regelbasiert Vorschläge für E3/E4/E5 ab (Human-in-the-Loop, jeweils mit Herkunftsnachweis).
- Login-Server (Node, ohne externe Abhängigkeiten): scrypt-Passwort-Hashing, signierte Session-Cookies.
- Lokale Persistenz (localStorage) + JSON-Import/Export, CSV-Aggregat.

### Hinweise
- Daten liegen pro Browser lokal (passend zur „Eigenarbeit" je Organisation); Login schützt den Zugang, nicht eine zentrale Datenbank.
- Demo-Login `martin.reichhart` / `DataStewards!2026` — vor Produktivbetrieb ändern.
- Geparkt für später: zentrale Datenhaltung (DB), org-eigene Attribute mit Katalog-Vorschlag, Excel/Word-Export, E-Mail-Passwort-Reset.
