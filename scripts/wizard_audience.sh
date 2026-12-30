#!/usr/bin/env bash
# Assistant : lancer le rapport d’audience agrégée sur GitHub Actions et lire le résultat.
# Utilisation : bash scripts/wizard_audience.sh
set -euo pipefail

REPO_URL="https://github.com/ja3kies/CC-Swiper"
WORKFLOW_URL="${REPO_URL}/actions/workflows/analytics-report.yml"
RUNS_URL="${WORKFLOW_URL}?query=event%3Aworkflow_dispatch"
TOKEN_URL="https://dash.cloudflare.com/profile/api-tokens"
TOTAL_STAGES=3
CURRENT=0

if [ -t 1 ]; then B=$'\033[1m'; G=$'\033[32m'; Y=$'\033[33m'; R=$'\033[31m'; N=$'\033[0m'; else B=""; G=""; Y=""; R=""; N=""; fi
say() { printf '%s\n' "$*"; }
step() { printf '\n%s▸ %s%s\n' "$B" "$*" "$N"; }
ok() { printf '%s✔%s %s\n' "$G" "$N" "$*"; }
warn() { printf '%s⚠%s %s\n' "$Y" "$N" "$*"; }

open_url() {
  local url="$1" opener=""
  case "$(uname -s 2>/dev/null || echo unknown)" in
    Darwin) opener="open" ;;
    MINGW*|MSYS*|CYGWIN*) opener="cmd.exe /c start" ;;
    *) if grep -qi microsoft /proc/version 2>/dev/null && command -v wslview >/dev/null 2>&1; then opener="wslview";
       elif command -v xdg-open >/dev/null 2>&1; then opener="xdg-open"; fi ;;
  esac
  if [ -n "$opener" ]; then
    $opener "$url" >/dev/null 2>&1 || true
    ok "Page ouverte dans le navigateur : $url"
  else
    warn "Impossible d’ouvrir le navigateur seul. Copie cette adresse : $url"
  fi
}

confirm() {
  local answer=""
  read -r -p "$1 [o/N] " answer || true
  case "$answer" in o|O|oui|Oui|y|Y|yes|Yes) return 0 ;; *) return 1 ;; esac
}

stage() {
  CURRENT=$((CURRENT + 1))
  printf '\n%s━━ Étape %d / %d : %s%s\n' "$B" "$CURRENT" "$TOTAL_STAGES" "$*" "$N"
  printf '%s\n\n' "────────────────────────────────────────"
}

say "${B}Assistant — rapport d’audience agrégée (Oobega)${N}"
say "Ce script t’accompagne pour lancer le workflow GitHub « Audience agrégée » et lire le tableau."
say "Il ne manipule aucun jeton : tout se passe dans ton navigateur, sur GitHub."

# ── Étape 1 : lancer le workflow ─────────────────────────────────────────────
stage "Lancer le rapport"
open_url "$WORKFLOW_URL"
cat <<'TXT'
1. Sur la page « Audience agrégée », clique sur « Run workflow » (à droite).
2. Laisse la branche « main ».
3. Nombre de jours : 7 (ou 1 à 90).
4. Clique sur le bouton vert « Run workflow ».
TXT
until confirm "Le workflow est lancé ?"; do warn "Relis les étapes 1 à 4, puis réponds o."; done

# ── Étape 2 : lire le résultat ──────────────────────────────────────────────
stage "Lire le résultat"
open_url "$RUNS_URL"
cat <<'TXT'
1. Ouvre le dernier travail de la liste (il dure moins d’une minute).
2. Clique sur le travail « report », puis sur l’étape « Lire les compteurs ».
3. Le résumé (Summary) affiche le tableau : événement, page, nombre de vues.
   Les compteurs peuvent mettre quelques minutes à apparaître après le déploiement du Worker.
TXT
if confirm "Tu vois le tableau dans le résumé ?"; then
  ok "Rapport lu. Les vues sont des estimations agrégées, sans cookie ni donnée personnelle."
else
  warn "S’il n’y a pas de tableau, passe à l’étape 3 (dépannage)."
fi

# ── Étape 3 : dépannage ─────────────────────────────────────────────────────
stage "Dépannage (seulement en cas de problème)"
open_url "$TOKEN_URL"
cat <<'TXT'
Vérifie ces deux points dans le tableau de bord Cloudflare et GitHub :
1. Jeton Cloudflare : « My Profile → API Tokens ». Le jeton doit avoir la permission
   « Account → Account Analytics → Read » sur ton compte.
2. GitHub : « Settings → Secrets and variables → Actions ». Les secrets
   CLOUDFLARE_API_TOKEN et CLOUDFLARE_ACCOUNT_ID doivent exister.
3. Si le travail dit « Lecture sautée » : un des deux secrets manque.
4. Si erreur HTTP 400/403 venant de l’API Cloudflare : la permission du jeton manque.
   Modifie le jeton, puis relance le workflow à l’étape 1.
5. Si « Aucun événement enregistré » : le Worker n’a pas encore reçu de visite, ou le
   déploiement du Worker a échoué (voir le workflow « Relais Cloudflare »).
TXT
ok "Terminé. Relance ce script à tout moment : bash scripts/wizard_audience.sh"
