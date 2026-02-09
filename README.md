```
                                                      ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⢀⢀⢀⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
                                                      ⠀⠀⠀⠀⠀⠀⠀⠀⢀⠀⡴⠰⠞⠿⠛⠁⠓⠖⠲⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
 ███████╗██████╗ ██████╗  █████╗ ██╗    ██╗██╗        ⠀⠀⠀⠀⠀⠀⠀⢸⠆⢁⠶⠿⠇⠹⠁⠸⠷⠏⣈⡀⢰⠀⠈⠀⠀⠀⠀⠀⠀⠀
 ██╔════╝██╔══██╗██╔══██╗██╔══██╗██║    ██║██║        ⠀⠀⠀⠀⠀⠀⡁⠴⠛⢀⡀⠀⠀⢀⠀⠀⠀⠀⡀⠀⠀⠂⠄⠀⠀⠀⠀⠀⠀⠀
 ███████╗██████╔╝██████╔╝███████║██║ █╗ ██║██║        ⠀⠀⠀⠀⠀⠠⠀⢠⣴⣿⠀⠄⠈⠉⠀⠀⢀⠀⢻⡗⠀⠀⠐⠡⣄⡀⠀⠀⠀⠀
 ╚════██║██╔═══╝ ██╔══██╗██╔══██║██║███╗██║██║        ⠀⠀⠀⠀⠀⣤⠒⢺⣿⣿⣆⠙⠄⢤⠠⠔⠘⢢⣞⠋⠀⢀⣰⣧⣬⡇⠀⠀⠀⠀
 ███████║██║     ██║  ██║██║  ██║╚███╔███╔╝███████╗   ⠀⠀⠀⠀⠈⠪⡅⠲⢿⢽⣿⣿⣶⣶⣦⣶⣿⠇⠴⠋⠍⢉⣹⣿⠿⠀⠀⠀⠀⠀
 ╚══════╝╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝ ╚══╝╚══╝ ╚══════╝   ⠀⠀⠀⠀⠀⠀⠰⠆⠁⠀⢈⠉⠹⣹⠈⠁⠀⠆⢰⢆⢀⣾⣾⠉⠀⠀⠀⠀⠀⠀
                                                      ⠀⠀⠀⠀⠀⠀⠀⠀⠃⠷⠀⠄⣤⡀⠀⣠⠠⣤⠄⠼⠟⠉⠀⠀⠀⠀⠀⠀⠀⠀
                                                      
```

# Serveur de surveillance RTMP local

Transforme ta GoPro Hero 9 en camera de surveillance avec retour video en direct, detection de mouvement et enregistrement automatique.

## Demarrage rapide

```bash
npm install
npm start
```

Ou double-cliquer sur `start.bat`.

Ouvrir **http://localhost:3000** -- login: `admin` / `admin`

## Connecter la GoPro

Dans GoPro Quik > Diffusion en direct > RTMP :

- **URL** : `rtmp://<IP_DU_PC>:1935/live`
- **Cle** : `gopro`

L'IP s'affiche dans le terminal au demarrage et dans le dashboard.

## Fonctionnalites

- Flux video en direct (HTTP-FLV, latence ~1s)
- Detection de mouvement server-side
- Enregistrement MP4 uniquement sur mouvement
- Interface web dark theme avec login
- Indicateurs temps reel (SSE)
- Nettoyage auto des anciens enregistrements

<details>
<summary>Apercu</summary>

![Dashboard](img-readme/img01.png)

</details>

## Configuration

Editer `.env` :

| Variable | Defaut | Description |
|----------|--------|-------------|
| `DEFAULT_PASSWORD` | `admin` | Mot de passe |
| `MOTION_SENSITIVITY` | `25` | Sensibilite par pixel (plus bas = plus sensible) |
| `MOTION_THRESHOLD` | `2` | % de pixels changes pour declencher |
| `MOTION_COOLDOWN` | `10000` | Delai avant arret enregistrement (ms) |
| `RECORDING_MAX_AGE_DAYS` | `7` | Retention des enregistrements |
