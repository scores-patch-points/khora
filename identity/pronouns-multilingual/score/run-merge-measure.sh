#!/bin/bash
# run-merge-measure.sh <key.conllu with heads> <split name> — the measurement the 2026-11-28 merge of chat-engine into main left open (eval/reading-baseline/CHANGES.md: "NOT RE-MEASURED"):
# the merged read on the fixed giver with the speaker rung on (the merged default) and off (the control), and the canonical fold with its measured cut (the contraction prior) against the adapter's tokenizer main now gives the codec by default.
cd "$(dirname "$0")/../../.." || exit 1; export KHORA_PRIORS_DIR=${KHORA_PRIORS_DIR:-$HOME/Documents/janus/priors} PHAROS_HOME=${PHAROS_HOME:-../pharos}; export COREFUD_FILE=$1; SP=$2; PY=${COREFUD_PY:-python3}; S=identity/givers/corefud-scorer/corefud-scorer.py
D=identity/pronouns-multilingual/score/out; R=$D/merge-$SP; P=identity/pronouns-multilingual/score/predict-corefud.mjs; mkdir -p $R; W=$(mktemp -d)
K35='{"speakers":true,"nominals":"head","compounds":true,"neuter":{"window":2},"admit":true,"constructs":{"appositions":true}}'
PHAROS=$W/g1 ARM=read node $P GUMUD $SP eng > $R/read-on.write.txt 2>&1 || { echo "read failed"; tail -3 $R/read-on.write.txt; exit 1; }; rm -rf $D/GUMUD-$SP-merged-read-on; mv $D/GUMUD-$SP $D/GUMUD-$SP-merged-read-on
PHAROS=$W/g2 ARM=read SPEAKERS=off node $P GUMUD $SP eng > $R/read-off.write.txt 2>&1 || { echo "read off failed"; tail -3 $R/read-off.write.txt; exit 1; }; rm -rf $D/GUMUD-$SP-merged-read-off; mv $D/GUMUD-$SP-spkoff $D/GUMUD-$SP-merged-read-off
ARM=fold-ref FOLD_KINDS=$K35 FOLD_CLITICS=1 FOLD_LEXICON=1 FOLD_TAG=mcanon node $P GUMUD $SP eng > $R/fold-canon.write.txt 2>&1 || { echo "fold failed"; tail -3 $R/fold-canon.write.txt; exit 1; }
ARM=fold-ref FOLD_KINDS=$K35 FOLD_LEXICON=1 FOLD_TAG=madapter node $P GUMUD $SP eng > $R/fold-adapter.write.txt 2>&1 || { echo "fold adapter failed"; tail -3 $R/fold-adapter.write.txt; exit 1; }
A="GUMUD-$SP-merged-read-on GUMUD-$SP-merged-read-off GUMUD-$SP-fold-ref-mcanon GUMUD-$SP-fold-ref-madapter"
for arm in $A; do O=$D/$arm; { $PY $S $O/key.conllu $O/sys.conllu -m muc bcub ceafe 2>&1 | grep -E "^(muc|bcub|ceafe)|Recall|CoNLL"; } > $R/$arm.txt 2>&1; echo "$arm $(grep -m1 CoNLL $R/$arm.txt)"; done
$PY identity/pronouns-multilingual/score/per-doc-conll.py $S $R/per-document.json $(for a in $A; do echo $D/$a; done) GUMUD-$SP-merged-read-off:GUMUD-$SP-merged-read-on GUMUD-$SP-fold-ref-mcanon:GUMUD-$SP-fold-ref-madapter GUMUD-$SP-merged-read-on:GUMUD-$SP-fold-ref-mcanon | tee $R/per-document.txt
