# sententiae.ai

Le contenu de Sententiae est maintenant sur artifici.ai (https://artifici.ai/fr/sententiae/, https://artifici.ai/en/sententiae/).
Ce dépôt ne sert plus que des pages de redirection :

- `/` : vers la page française ou anglaise selon la langue du fureteur (français sans JavaScript) ;
- `/en/` : vers la page anglaise ;
- toute autre adresse (`404.html`) : `/en/...` vers l’anglais, le reste selon la langue du fureteur.

GitHub Pages ne permet pas de redirection 301 : chaque page fait une redirection immédiate
(`meta refresh` et JavaScript) avec une balise `canonical` vers la nouvelle adresse et `noindex`.
L’ancien site est dans l’historique Git (commit aef3705).
