#!/usr/bin/env bash
# ============================================================
# DOMINUS — AUTO-COMMIT GIT (desativado até a key chegar)
# Quando o usuário colocar no .env:
#   GIT_PUSH_KEY=github_pat_xxx   (token com permissão repo)
#   GIT_REPO=usuario/repo         (opcional; reconfigura o remote)
# ...este script passa a commitar e pushar automaticamente ao fim
# de cada rodada do pipeline (dados novos → GitHub → Vercel re-deploya).
# Sem key: sai silenciosamente com apenas um commit local seguro.
# ============================================================
set -uo pipefail
cd "$(dirname "$0")/.."

KEY_VAL="$(grep -E '^GIT_PUSH_KEY=' .env 2>/dev/null | cut -d= -f2- | tr -d '"' || true)"
REPO_VAL="$(grep -E '^GIT_REPO=' .env 2>/dev/null | cut -d= -f2- | tr -d '"' || true)"

# nada a commitar? sai
if git diff --quiet src/data research/pipeline 2>/dev/null && [ -z "$(git status --porcelain src/data research/pipeline 2>/dev/null)" ]; then
  echo "[git_sync] nada de novo para commitar ✓"; exit 0
fi

git add src/data research/pipeline scripts/pipeline 2>/dev/null || true
git commit -m "pipeline: sync automático de dados $(date '+%d/%m %H:%M' -d '+3 hours' 2>/dev/null || date '+%d/%m %H:%M')" >/dev/null 2>&1 || { echo "[git_sync] nada a commitar ✓"; exit 0; }

if [ -z "${KEY_VAL}" ]; then
  echo "[git_sync] commit local feito · push desativado (aguardando GIT_PUSH_KEY no .env)"; exit 0
fi

if [ -n "${REPO_VAL}" ]; then
  git remote set-url origin "https://x-access-token:${KEY_VAL}@github.com/${REPO_VAL}.git" 2>/dev/null || true
fi
if git push origin HEAD 2>&1 | tail -1; then
  echo "[git_sync] push ✓ — Vercel re-deploya sozinha"
else
  echo "[git_sync] push FALHOU (key/repo inválidos?) — commit local preservado"; exit 2
fi
