#!/bin/bash
# run-round33.sh <key.conllu with heads> — PREREG-ROUND33: the four arms on one file, the official scorer, one run. Needs janus and penelope beside khora (or JANUS_HOME, PENELOPE_HOME).
cd "$(dirname "$0")/../../.." || exit 1; export KHORA_PRIORS_DIR=${KHORA_PRIORS_DIR:-$HOME/Documents/janus/priors}; export COREFUD_FILE=$1; PY=${COREFUD_PY:-python3}; S=identity/givers/corefud-scorer/corefud-scorer.py
D=identity/pronouns-multilingual/score/out; R=$D/round33; mkdir -p $R
for arm in read read-names fold-names fold; do ARM=$arm node identity/pronouns-multilingual/score/predict-corefud.mjs GUMUD dev eng > $R/$arm.write.txt 2>&1 || { echo "arm $arm failed"; tail -3 $R/$arm.write.txt; exit 1; }; tail -2 $R/$arm.write.txt; done
mv $D/GUMUD-dev $D/GUMUD-dev-read
for arm in read read-names fold-names fold; do O=$D/GUMUD-dev-$arm; { echo "== $arm: head match, singletons ignored"; $PY $S $O/key.conllu $O/sys.conllu -m muc bcub ceafe 2>&1 | grep -E "^(muc|bcub|ceafe)|Recall|CoNLL"; echo "== singletons INCLUDED"; $PY $S $O/key.conllu $O/sys.conllu -s -m muc bcub ceafe 2>&1 | grep -E "CoNLL"; } > $R/$arm.txt 2>&1; cat $R/$arm.txt; done
$PY identity/pronouns-multilingual/score/per-doc-conll.py $S $R/per-document.json $D/GUMUD-dev-read $D/GUMUD-dev-read-names $D/GUMUD-dev-fold-names $D/GUMUD-dev-fold GUMUD-dev-read-names:GUMUD-dev-fold-names GUMUD-dev-read:GUMUD-dev-fold | tee $R/per-document.txt
