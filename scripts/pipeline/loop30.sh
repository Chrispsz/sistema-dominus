#!/usr/bin/env bash
# DOMINUS LOOP 30min — driver persistente do pipeline autônomo (v7.30)
# Reproduz o ciclo observado (sync+qa+selftasks a cada 30 min com auto-commit),
# independente de processo externo. Idempotente: guarda própria PID.
cd "$(git rev-parse --show-toplevel)" || exit 1
LOCK=/tmp/dominus_loop30.pid
if [ -f "$LOCK" ] && kill -0 "$(cat "$LOCK")" 2>/dev/null; then
  echo "[loop30] já rodando (pid $(cat "$LOCK"))"; exit 0
fi
echo $$ > "$LOCK"
LOG=research/pipeline_loop.log
echo "[loop30] iniciado pid $$ em $(date '+%F %T %z')" >> "$LOG"
while true; do
  echo "[loop30] ===== ciclo $(date '+%F %T %z') =====" >> "$LOG"
  node scripts/pipeline/run.mjs >> "$LOG" 2>&1
  echo "[loop30] ciclo concluído rc=$?" >> "$LOG"
  sleep 1800
done
