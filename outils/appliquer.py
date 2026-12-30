#!/usr/bin/env python3
"""Reporte reglages.json dans toutes les pages du site.

    python3 outils/appliquer.py

À relancer après chaque changement de reglages.json. Peut être lancé autant de fois que l'on veut.
Ne demande rien d'autre que Python 3.
"""
import html
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
R = json.loads((RACINE / "reglages.json").read_text(encoding="utf8"))
NOMS = {"enigmate": "Enigmate"}  # les jeux du site
fautes, reste = [], []


def verifie(valeur, motif, message):
    valeur = str(valeur or "").strip()
    if valeur and not re.fullmatch(motif, valeur):
        fautes.append(f"{message} : « {valeur} »")
    return valeur


courriel = verifie(R.get("courriel"), r"[^@\s<>\"]+@[^@\s<>\"]+\.[a-zA-Z]{2,}", "courriel : ce n'est pas une adresse")
equipe = verifie(R.get("apple_equipe"), r"[A-Z0-9]{10}", "apple_equipe : dix lettres majuscules ou chiffres")
IDENT = r"[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)+"
JEUX = {}
for cle in NOMS:
    j = R["jeux"].get(cle, {})
    JEUX[cle] = {
        "app_store": verifie(j.get("app_store"), r"\d{6,12}", f"{cle}, app_store : un nombre, sans « id »"),
        "google_play": verifie(j.get("google_play"), IDENT, f"{cle}, google_play : de la forme com.studio.jeu"),
        "ios": verifie(j.get("ios"), IDENT, f"{cle}, ios : de la forme com.studio.jeu"),
        "android": verifie(j.get("android"), IDENT, f"{cle}, android : de la forme com.studio.jeu"),
        "empreintes": [verifie(e, r"([0-9A-F]{2}:){31}[0-9A-F]{2}", f"{cle}, android_empreintes : 32 paires séparées par « : »") for e in j.get("android_empreintes", []) if e],
    }
if fautes:
    print("Rien n'a été changé. À corriger dans reglages.json :")
    for f in fautes:
        print("  -", f)
    sys.exit(1)


def adresses(cle):
    j = JEUX[cle]
    a = f"https://apps.apple.com/app/id{j['app_store']}" if j["app_store"] else ""
    g = f"https://play.google.com/store/apps/details?id={j['google_play']}" if j["google_play"] else ""
    return a, g


def boutiques(cle):
    a, g = adresses(cle)
    if not a and not g:
        return '<p class="etat">En préparation pour iPhone et Android</p>'
    liens = "".join(f'<a href="{html.escape(u)}">{n}</a>' for u, n in ((a, "App Store"), (g, "Google Play")) if u)
    suite = "" if a and g else "<span>En préparation pour " + ("Android" if a else "iPhone") + "</span>"
    return f'<p class="boutiques">{liens}{suite}</p>'


def banniere(cle):
    """La bannière de Safari sur iPhone, « Ouvrir » ou « Obtenir »."""
    n = JEUX[cle]["app_store"]
    return f'<meta name="apple-itunes-app" content="app-id={n}">' if n else ""


def envoi(cle):
    """La page « jouer » envoie vers la boutique du téléphone."""
    a, g = adresses(cle)
    if not a and not g:
        return ""
    return ("<script>(function(){var n=navigator,u=n.userAgent,a=" + json.dumps(a) + ",g=" + json.dumps(g) +
            ",i=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1),v=i?a:/Android/.test(u)?g:'';if(v)location.replace(v)})()</script>")


def adresse(sujet):
    if not courriel:
        return "<strong>adresse à venir</strong>"
    return f'<a href="mailto:{html.escape(courriel)}{"?subject=" + sujet if sujet else ""}">{html.escape(courriel)}</a>'


FAIRE = {"boutiques": boutiques, "banniere": banniere, "envoi": envoi, "courriel": adresse}
MARQUE = re.compile(r"<!--(boutiques|banniere|envoi|courriel):([^>]*?)-->.*?<!--/\1-->", re.S)
changees = 0
for page in sorted(RACINE.rglob("*.html")):
    if "_to_delete" in page.parts:
        continue
    avant = page.read_text(encoding="utf8")
    apres = MARQUE.sub(lambda m: f"<!--{m[1]}:{m[2]}-->{FAIRE[m[1]](m[2])}<!--/{m[1]}-->", avant)
    if apres != avant:
        page.write_text(apres, encoding="utf8")
        changees += 1

# Les fichiers qui autorisent un lien du site à ouvrir le jeu installé.
dossier = RACINE / ".well-known"
pomme = [{"appIDs": [f"{equipe}.{j['ios']}"], "components": [{"/": f"/{c}/jouer/*"}]} for c, j in JEUX.items() if equipe and j["ios"]]
robot = [{"relation": ["delegate_permission/common.handle_all_urls"], "target": {"namespace": "android_app", "package_name": j["android"], "sha256_cert_fingerprints": j["empreintes"]}} for j in JEUX.values() if j["android"] and j["empreintes"]]
for nom, contenu in (("apple-app-site-association", {"applinks": {"details": pomme}} if pomme else None), ("assetlinks.json", robot or None)):
    f = dossier / nom
    if contenu:
        dossier.mkdir(exist_ok=True)
        f.write_text(json.dumps(contenu, indent=2) + "\n", encoding="utf8")
    elif f.exists():
        f.write_text("{}\n" if nom.startswith("apple") else "[]\n", encoding="utf8")

print(f"{changees} page(s) mise(s) à jour.")
if not courriel:
    reste.append("courriel : l'adresse du studio. Sans elle, les pages d'aide affichent « adresse à venir » : ne pas mettre le site en ligne.")
if not equipe:
    reste.append("apple_equipe : le Team ID du compte Apple (pour ouvrir un jeu installé depuis un lien).")
for c, j in JEUX.items():
    m = [k for k in ("app_store", "google_play", "ios", "android") if not j[k]] + ([] if j["empreintes"] else ["android_empreintes"])
    if m:
        reste.append(f"{NOMS[c]} : {', '.join(m)}.")
if reste:
    print("Encore vide dans reglages.json :")
    for l in reste:
        print("  -", l)
