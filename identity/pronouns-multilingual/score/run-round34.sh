#!/bin/bash
# run-round34.sh <key.conllu with heads> <split name> <work dir> — PREREG-ROUND34: the fold with every kind of referent, through the pharos log, against the read. One run.
cd "$(dirname "$0")/../../.." || exit 1; export KHORA_PRIORS_DIR=${KHORA_PRIORS_DIR:-$HOME/Documents/janus/priors}; export COREFUD_FILE=$1; SP=$2; WORK=$3; PY=${COREFUD_PY:-python3}; S=identity/givers/corefud-scorer/corefud-scorer.py
export PHAROS_HOME=${PHAROS_HOME:-../pharos} PHAROS_LOG=trail; D=identity/pronouns-multilingual/score/out; R=$D/round34-$SP; P=identity/pronouns-multilingual/score/predict-corefud.mjs; mkdir -p $R $WORK; rm -rf $WORK/log $WORK/empty; mkdir -p $WORK/empty
KINDS='{"speakers":true,"nominals":"head","neuter":{"window":2}}'
t() { local a=$(date +%s.%N); "$@"; local b=$(date +%s.%N); echo "  seconds: $(echo "$b - $a" | bc)"; }
{ echo "== khora: encode and fold (all kinds) into the log"; PHAROS=$WORK/log FOLD_KINDS=$KINDS t node identity/pronouns-multilingual/score/trail-write.mjs eng
  echo "== control REUSE: the fold again over the unchanged log (must write nothing)"; PHAROS=$WORK/log FOLD_KINDS=$KINDS t node identity/pronouns-multilingual/score/trail-write.mjs eng --again
  echo "== log bytes"; du -b $WORK/log/* | sed 's|'$WORK'/log/||'; } > $R/trail.txt 2>&1; cat $R/trail.txt
for arm in trail-full trail-full-null trail-guess; do PHAROS=$WORK/log ARM=$arm node $P GUMUD $SP eng > $R/$arm.write.txt 2>&1 || { echo "arm $arm failed"; tail -3 $R/$arm.write.txt; exit 1; }; tail -2 $R/$arm.write.txt; done
{ echo "== control EMPTY LOG"; PHAROS=$WORK/empty ARM=trail-full node $P GUMUDEMPTY $SP eng 2>&1 | tail -2; } | tee $R/empty.txt; rm -rf $D/GUMUDEMPTY-$SP-trail-full
# the fold in memory (the same pure function), all kinds and each kind alone: where the gain comes from, and the fold's own speed without the log
for kv in "all|$KINDS" 'speakers|{"speakers":true}' 'nominals|{"nominals":"head"}'; do tag=${kv%%|*}; ARM=fold-ref FOLD_TAG=$tag FOLD_KINDS=${kv#*|} node $P GUMUD $SP eng > $R/fold-ref-$tag.write.txt 2>&1 || { echo "fold-ref $tag failed"; exit 1; }; tail -2 $R/fold-ref-$tag.write.txt | head -1 | cut -c1-60; done
PHAROS=$WORK/gate ARM=read node $P GUMUD $SP eng > $R/read.write.txt 2>&1 || { echo "read failed"; tail -3 $R/read.write.txt; exit 1; }; tail -2 $R/read.write.txt; rm -rf $D/GUMUD-$SP-read; mv $D/GUMUD-$SP $D/GUMUD-$SP-read
PHAROS=$WORK/gate ARM=read SPEAKERS=1 node $P GUMUD $SP eng > $R/read-spk1.write.txt 2>&1 || { echo "read spk failed"; exit 1; }; tail -2 $R/read-spk1.write.txt; rm -rf $D/GUMUD-$SP-readspk; mv $D/GUMUD-$SP-spk1 $D/GUMUD-$SP-readspk
for arm in read readspk trail-guess trail-full trail-full-null fold-ref-all fold-ref-speakers fold-ref-nominals; do O=$D/GUMUD-$SP-$arm; { echo "== $arm: head match, singletons ignored"; $PY $S $O/key.conllu $O/sys.conllu -m muc bcub ceafe 2>&1 | grep -E "^(muc|bcub|ceafe)|Recall|CoNLL"; echo "== singletons INCLUDED"; $PY $S $O/key.conllu $O/sys.conllu -s -m muc bcub ceafe 2>&1 | grep -E "CoNLL"; } > $R/$arm.txt 2>&1; echo "$arm $(grep -m1 CoNLL $R/$arm.txt)"; done
$PY identity/pronouns-multilingual/score/per-doc-conll.py $S $R/per-document.json $D/GUMUD-$SP-read $D/GUMUD-$SP-readspk $D/GUMUD-$SP-trail-full $D/GUMUD-$SP-trail-full-null GUMUD-$SP-readspk:GUMUD-$SP-trail-full GUMUD-$SP-read:GUMUD-$SP-trail-full GUMUD-$SP-trail-full-null:GUMUD-$SP-trail-full | tee $R/per-document.txt
node identity/pronouns-multilingual/score/mention-mix.mjs $D/GUMUD-$SP-read/key.conllu 2>&1 | tail -6 | tee $R/mention-mix.txt
