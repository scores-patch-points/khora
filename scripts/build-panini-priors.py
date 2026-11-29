#!/usr/bin/env python3
"""Builds the two lexicons the Panini-faithful role labeller (native/adapters/text/panini-roles.mjs) reads, into native/priors-shipped/.
  verbnet-classes-en.json : verb lemma -> the VerbNet class numbers it belongs to (VerbNet 3, via the NLTK data distribution); the verb-class conditions of Panini 1.4.24-55 are read through it.
  noun-class-en.json      : noun lemma -> a coarse class (time, person, abstract, place) from the lexicographer file of its FIRST WordNet 3.0 sense; a WordNet noun of any other file is 'thing'; a noun not listed is unknown to WordNet. Declared crude.
Usage (needs nltk and the two corpus zips unpacked under <nltk_data>/corpora): python3 scripts/build-panini-priors.py <nltk_data dir>
The corpora were fetched with curl from https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/{verbnet3,wordnet}.zip (nltk's own downloader refuses the session proxy).
"""
import sys,os,json,re,hashlib,datetime
import nltk
nd=sys.argv[1]; nltk.data.path.insert(0,nd)
from nltk.corpus import wordnet as wn
from nltk.corpus.reader import VerbnetCorpusReader
out=os.path.join(os.path.dirname(__file__),"..","native","priors-shipped")
sha=lambda p:hashlib.sha256(open(p,"rb").read()).hexdigest()[:16]
zips={n:sha(os.path.join(nd,"..","zips",n+".zip")) if os.path.exists(os.path.join(nd,"..","zips",n+".zip")) else None for n in ["verbnet3","wordnet"]}
vn=VerbnetCorpusReader(os.path.join(nd,"corpora","verbnet3"),r"(?!\.).*\.xml")
cls={}
for lem in vn.lemmas():
    ids=set()
    for c in vn.classids(lem):
        m=re.match(r"[a-z_]+-(\d+(?:\.\d+)*)",c)
        if m: ids.add(m.group(1))
    if ids and lem.isalpha(): cls[lem.lower()]=sorted(ids,key=lambda s:[int(x) for x in s.split(".")])
json.dump(dict(schema="VerbClassPrior@1",giver="VerbNet 3 (University of Colorado), via the NLTK data distribution verbnet3.zip",licence="as distributed with VerbNet 3 (verbs.colorado.edu); to be confirmed by the owner before redistribution",source_sha256_16=zips["verbnet3"],built=datetime.date.today().isoformat(),builtBy="scripts/build-panini-priors.py",
    note="class numbers only (e.g. 10.1 remove, 51.2 leave, 13.1 give); sub-classes are folded to their numeric class; a lemma absent here has no class: a typed gap in the consumer",classes=dict(sorted(cls.items()))),open(os.path.join(out,"verbnet-classes-en.json"),"w"),ensure_ascii=False,separators=(",",":"))
COARSE={"noun.time":"time","noun.person":"person","noun.group":"person","noun.feeling":"abstract","noun.state":"abstract","noun.attribute":"abstract","noun.cognition":"abstract","noun.act":"abstract","noun.event":"abstract","noun.motive":"abstract","noun.phenomenon":"abstract","noun.communication":"abstract","noun.location":"place"}
nc={}
for lem in wn.all_lemma_names(pos="n"):
    if not lem.isalnum() or lem!=lem.lower(): continue
    s=wn.synsets(lem,"n")
    if s: nc[lem]=COARSE.get(s[0].lexname(),"thing")
json.dump(dict(schema="NounClassPrior@1",giver="Princeton WordNet 3.0 lexicographer files of the first sense, via the NLTK data distribution wordnet.zip",licence="WordNet 3.0 licence (Princeton University), permissive; its notice is kept with the data",source_sha256_16=zips["wordnet"],built=datetime.date.today().isoformat(),builtBy="scripts/build-panini-priors.py",
    note="coarse classes: time (noun.time), person (noun.person, noun.group), abstract (feeling, state, attribute, cognition, act, event, motive, phenomenon, communication), place (noun.location); every lowercase single-word noun WordNet knows is listed (others are 'thing'); a noun absent here is UNKNOWN to WordNet (a proper noun then reads as a person). The first sense is a crude choice, declared.",classes=dict(sorted(nc.items()))),open(os.path.join(out,"noun-class-en.json"),"w"),ensure_ascii=False,separators=(",",":"))
print("verbs with a class:",len(cls),"| nouns with a coarse class:",len(nc))
