#!/bin/bash
# run-round34-packed.sh <key.conllu with heads> <split name> <work dir> <round 34 trail-full sys.conllu> — PREREG-ROUND34 ADDENDUM-1: the same fold through a BINARY log of PACKED marks. One run.
cd "$(dirname "$0")/../../.." || exit 1; export KHORA_PRIORS_DIR=${KHORA_PRIORS_DIR:-$HOME/Documents/janus/priors}; export COREFUD_FILE=$1; SP=$2; WORK=$3; REF=$4; PY=${COREFUD_PY:-python3}; S=identity/givers/corefud-scorer/corefud-scorer.py
export PHAROS_HOME=${PHAROS_HOME:-../pharos} PHAROS_LOG=trail PHAROS_FORMAT=phb FOLD_KINDS='{"speakers":true,"nominals":"head","neuter":{"window":2}}'; D=identity/pronouns-multilingual/score/out; R=$D/round34-${TRAIL_COMPACT:+compact-}packed-$SP;   # TRAIL_COMPACT=1 (ADDENDUM-2) is passed through to the writer
 mkdir -p $R $WORK; rm -rf $WORK/log
t() { local a=$(date +%s.%N); "$@"; local b=$(date +%s.%N); echo "  seconds: $(echo "$b - $a" | bc)"; }
{ echo "== khora: packed marks and the fold, into a binary log"; PHAROS=$WORK/log t node identity/pronouns-multilingual/score/trail-write-packed.mjs eng
  echo "== the fold again over the unchanged log (must write nothing)"; PHAROS=$WORK/log t node identity/pronouns-multilingual/score/trail-write-packed.mjs eng --again
  echo "== log bytes"; du -b $WORK/log/* | sed 's|'$WORK'/log/||'; } > $R/trail.txt 2>&1; cat $R/trail.txt
PHAROS=$WORK/log ARM=trail-full FOLD_TAG=${TRAIL_COMPACT:+compact-}packed node identity/pronouns-multilingual/score/predict-corefud.mjs GUMUD $SP eng > $R/trail-full.write.txt 2>&1 || { echo "arm failed"; tail -3 $R/trail-full.write.txt; exit 1; }; tail -2 $R/trail-full.write.txt
O=$D/GUMUD-$SP-trail-full-${TRAIL_COMPACT:+compact-}packed; { echo "== trail-full from the packed binary log: head match, singletons ignored"; $PY $S $O/key.conllu $O/sys.conllu -m muc bcub ceafe 2>&1 | grep -E "^(muc|bcub|ceafe)|Recall|CoNLL"; echo "== the system file against round 34's trail-full system file (JSON-lines log)"; if cmp -s $O/sys.conllu $REF; then echo "IDENTICAL ($(sha256sum $O/sys.conllu | cut -c1-16))"; else echo "DIFFERENT: $(diff $O/sys.conllu $REF | grep -c '^[<>]') lines differ"; fi; } | tee $R/trail-full.txt
