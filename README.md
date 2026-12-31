# FridgIA — déploiement en ligne (avec clé API Gemini gratuite)

Cette version fonctionne en dehors de Claude.ai grâce à une petite fonction
serveur (`netlify/functions/gemini.js`) qui garde votre clé API Google Gemini
en sécurité et relaie les appels. Le navigateur de l'utilisateur ne voit
jamais la clé.

## 1. Obtenir une clé API Gemini (gratuite)

1. Allez sur https://aistudio.google.com/apikey
2. Connectez-vous avec un compte Google (aucune carte bancaire requise)
3. Cliquez **Create API key** → copiez la clé (commence par `AIza...`)
   Gardez-la secrète, ne la mettez jamais dans le code ou sur GitHub.

Le niveau gratuit a des limites (nombre de requêtes par minute/jour) qui
suffisent largement pour un usage personnel. Si vous voyez une erreur "429",
c'est cette limite qui est atteinte — patientez quelques instants.

## 2. Installer les outils nécessaires (une seule fois)

Sur votre ordinateur, ouvrez un terminal :

```bash
# Installer Node.js si ce n'est pas déjà fait : https://nodejs.org (version LTS)

# Installer l'outil Netlify
npm install -g netlify-cli

# Se connecter à votre compte Netlify (un compte gratuit suffit)
netlify login
```

## 3. Déployer le site

Dans le terminal, placez-vous dans le dossier dézippé (celui qui contient
`index.html`, `netlify.toml`, `netlify/`...), puis :

```bash
cd chemin/vers/FridgIA-PWA

# Premier déploiement (crée le site Netlify)
netlify deploy
```

Répondez aux questions :
- "Create & configure a new site" → oui
- "Publish directory" → laissez `.` (le dossier courant)

Cela crée un lien de test (draft). Une fois que tout fonctionne, passez en
production :

```bash
netlify deploy --prod
```

## 4. Ajouter la clé API au site

Toujours dans le terminal, dans le même dossier :

```bash
netlify env:set GEMINI_API_KEY AIza-votre-cle-ici
netlify deploy --prod
```

(Le redéploiement après avoir ajouté la variable est nécessaire pour qu'elle
soit prise en compte.)

## 5. Utiliser l'app

Netlify vous donne une URL du type `https://votre-site.netlify.app`.
Ouvrez-la sur votre téléphone :

- **Android (Chrome)** : une bannière "Installer" apparaît, ou menu ⋮ →
  "Ajouter à l'écran d'accueil"
- **iPhone (Safari uniquement)** : bouton Partager 􀈂 → "Sur l'écran
  d'accueil"

## Notes

- Ne partagez jamais votre clé API publiquement. Elle reste uniquement dans
  les variables d'environnement Netlify, jamais dans le code du dossier.
- Le niveau gratuit de Google peut évoluer (limites, modèles disponibles).
  Si `gemini-2.5-flash` venait à être retiré du niveau gratuit, changez la
  constante `GEMINI_MODEL` en haut de `netlify/functions/gemini.js` par le
  modèle Flash gratuit en vigueur (visible sur https://ai.google.dev/gemini-api/docs/pricing).
- Pour changer le nom du site (`votre-site.netlify.app` → autre chose) :
  Netlify dashboard → Site settings → Change site name.
