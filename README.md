# locomotiva-EA-060
# Simulator 3D CAD — Locomotiva Electrică CFR 060-EA / 477-689-0 (LE 5100 kW)

Simulator fizic și vizualizator interactiv 3D realizat cu **Three.js**, dedicat dinamicii longitudinale a trenurilor și analizei vectoriale a forțelor pe calea ferată pentru locomotivele electrice românești **LE 5100 kW** (`CFR 477-689-0 Delfin` și `CFR 060-EA-247`).

## Funcționalități Principale

* **Model 3D CAD detaliat (360° + ViewCube):**
  * Configurație **Co'Co'** cu 6 osii motoare independente, arcuri elicoidale duble, cutii de osie și roți sincronizate cu viteza trenului.
  * Două scheme autentice de vopsire comutabile în timp real: **CFR 91-53-0-477-689-0 (Delfin)** și **CFR 060-EA-247 (Clasic)**.
  * Pantografe asimetrice articulate conectate la linia de contact de $25\text{ kV}$, faruri conice cu optice LED/roșu reversibile și garnitură configurabilă (**0, 4 sau 8 vagoane de marfă Eaos**).
* **Motor fizic feroviar complet & Vectori 3D interactivi:**
  * **$F_{tracțiune}$** — forța la obadă cu limitare de aderență **Curtius–Kniffler** și efect vizual de patinare cu scântei;
  * **$F_{frânare}$** — frână pneumatcă **Knorr** + frână reostatică electrică;
  * **$R_{rulare}$** — rezistența principală la înaintare (**formula Strahl**);
  * **$R_{rampă/pantă}$** — componenta tangențială a greutății pe declivități între $-25\text{ ‰}$ și $+25\text{ ‰}$ (inclusiv deplasare gravitațională în sens invers când frâna este slăbită);
  * **$R_{curbă}$** — rezistența suplimentară în curbe (**formula Von Röckl**);
  * **$F_{vânt}$**, **$F_{inerție}$**, **$G_{greutate}$** și **$N_{reacțiune}$**.
* **Regulator automat de viteză ($V_{set}$) & Frână dedicată:**
  * Linie selectivă de viteză ($0 \dots 160\text{ km/h}$) cu menținere automată a vitezei de croazieră și slider separat de frânare ($0 \dots 100\%$).

## Structura Fișierelor

```text
├── index.html   # Structura interfeței CAD, telemetrie și panouri de control
├── style.css    # Stiluri vizuale, slidere tematice și ViewCube 3D
├── app.js       # Scena Three.js, geometria 3D a locomotivei și motorul fizic
└── README.md    # Documentația proiectului
```

## Rulare Locală sau pe GitHub Pages

1. Încarcă toate cele 4 fișiere în rădăcina repository-ului tău de GitHub.
2. Pentru publicare online gratuită, mergi la **Settings → Pages**, alege ramura `main` (`/root`) și apasă **Save**.
