# FREEZE-ROUND40
Preregistration PREREG-ROUND40-FOCUS.md sha256 3767c287… stamped 2026-11-28T23:03:40Z.
Keys: litbank-all.coref.conllu f4ff157f50e05096…; en_gum-ud-train-fresh40b.heads.conllu 361780098de380f1….
Frozen heads: janus 9ab8560; penelope a502bc6; pharos 52aacce (local); khora: the commit that adds this file.
Run (once each): `node identity/novels/round40-focus-count.mjs <key>` on the LitBank key and on the fresh40b key; the two CoNLL arms on fresh40b through `predict-corefud.mjs` (ARM=fold-ref, canonical kinds, FOLD_WEIGH=1 FOLD_FOCUS=subject WEIGH_LAYERS=gender,person,hyper,trials, and the fold without FOLD_WEIGH) and `per-doc-conll.py`.
