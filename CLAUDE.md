# Rhein-Navigation

Web-App für die Binnenschifffahrt auf der Strecke Rhein bis Antwerpen. Früherer Name: Rhein-Planer bzw. Schiff Hinweise. Im Code und in der Oberfläche überall "Rhein-Navigation" verwenden.

## Wie ich arbeite

- Ich bin kein Programmierer. Erklär mir alles auf Deutsch, kurz und ohne Fachbegriffe.
- Frag mich vor jedem Hochladen zu GitHub (git push) und vor jedem Löschen von Dateien.
- Größere Änderungen erst als kurzen Plan zeigen, dann umsetzen.
- Sag mir nach jeder Änderung in zwei, drei Sätzen, was du gemacht hast und wie ich es teste.

## Aufbau

- Repo "schiff" (kleingeschrieben) im GitHub-Konto benjamintoben-gif.
- Die App ist hauptsächlich index.html und läuft über GitHub Pages: https://benjamintoben-gif.github.io/schiff/
- Meldungen für die Schifffahrt kommen von EuRIS über den Cloudflare-Worker "schiff-nfb" (schiff-nfb.benjamin-toben.workers.dev). Der API-Token gehört nicht ins Repo.
- Eine Android-App (APK) wird per GitHub Actions gebaut.

## Feste Regeln für die App

- Mein Name steht nur im Impressum, sonst nirgends. Also "Standardwerte", nicht "Bens Standardwerte".
- Nur kostenlose Dienste verwenden, nichts, was Geld kostet.
- Meldungen für die Schifffahrt (Havarien, Sperrungen, Baustellen) sind immer an und lassen sich nicht abschalten. Andere Funktionen, z. B. die Ansage beim VHF-Kanalwechsel, sollen abschaltbar sein.
- Die eigenen Tonnage- und Tiefgangwerte sind fest im Code und dienen nur zur Berechnung. Sie werden in der App nie angezeigt.
- Design: tagsüber hell, nachts dunkel, automatische Umschaltung, Karte oben.
- Sprachen: Deutsch und Polnisch, komplett umschaltbar inklusive Sprachansagen und Sprachsteuerung.
- Strecke beginnt in Mannheim.
- Schleusen Volkerak und Kreekrak jeweils mit etwa 30 Minuten einrechnen.
- Faustregel Kaub: Pegel plus 80 cm ergibt die Abladetiefe.
- Die App soll rechtlich sauber sein. Die EuRIS-Daten dürfen laut Zusage vom 30.11.2026 genutzt werden, neue Nutzungsbedingungen von EuRIS beachten, sobald sie kommen.
