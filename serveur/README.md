# Notifications du carnet, téléphone verrouillé

Quand l'iPhone est verrouillé, il met le carnet en pause : le carnet ne peut plus rien afficher lui-même. Ce petit serveur envoie à sa place « Prochaine série dans 15 s » et « Fais ta série ! ».

[![Déployer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/gabvador34/carnet/tree/main/serveur)

1. Touche le bouton, crée un compte Cloudflare gratuit (ou connecte-toi), puis relie ton compte GitHub quand Cloudflare le demande.
2. Garde les réglages proposés et lance le déploiement.
3. Ouvre l'adresse affichée à la fin, en `workers.dev`, et touche « Relier au carnet ».
4. Sur l'iPhone, ouvre le carnet depuis l'écran d'accueil, menu Plus, Notifications, puis Activer.

L'offre gratuite suffit largement. Le serveur ne garde que l'abonnement de l'appareil, les rappels du repos en cours et la réponse au dernier envoi. Leur texte est chiffré jusqu'au téléphone.
