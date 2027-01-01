# LearnApp

Lern-App zur Vorbereitung auf eine Schulaufgabe, zuerst für Französisch. Läuft ohne Installation im Browser und als Web-App auf dem iPhone.

- **Inhalte:** `content/franzoesisch/` mit Lernplan, Vokabeln, Grammatik sowie Lese- und Hörtexten. Alle Beispielsätze und Texte sind selbst geschrieben. Ein neues Fach ist ein neuer Ordner.
- **Lernlogik:** `js/kern.js` prüft Antworten, plant Wiederholungen und berechnet Punkte und Streak.
- **Abgleich:** `js/sync.js` speichert den Lernstand verschlüsselt im Zweig `daten`. Jedes Gerät schreibt eine eigene Datei, beim Laden werden alle zusammengeführt.
- **Geheimnisse:** GitHub-Schlüssel und Passwort liegen nur auf dem Gerät. Sie gehören nie in dieses Repository, ebenso wenig echte Namen oder Fotos von Schulunterlagen.

Tests: `npm test`. Lokal starten: `python3 -m http.server`, dann `http://localhost:8000` öffnen.
