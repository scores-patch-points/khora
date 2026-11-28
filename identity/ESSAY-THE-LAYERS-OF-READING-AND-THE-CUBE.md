# The layers of reading and the layers of the cube: our best understanding

*Written 2026-11-28, after rounds 33 to 35. Numbers are from those rounds' results files (`identity/novels/NOVELS-RESULTS-ROUND33.md`,
`…34.md`, `…35.md`) and from two exploratory counts on GUM dev made the same day. Where a statement is a reading of the design and not a
measurement, it says so.*

## The short version

Reading has two orders, and they are not the same order. One is a nesting of **wholes**: a sentence inside a stretch of talk inside a
document inside a corpus inside a reader. The other is the **cube**: twenty-seven kinds of act, nine operators at three grains. The
wholes say *where* something is decided. The cube says *what kind of deciding* it is. Every whole runs the entire cube. Most of our
mistakes this week came from treating the two as one ladder, so that a decision was made at the wrong size of whole, or an act was
filed under the wrong kind.

## The first order: wholes

A parse never leaves its sentence. That is true by construction, and it makes the sentence the smallest whole in which reading
decides anything. Above it the evidence, not the construction, draws the lines. In GUM dev's gold annotation, 96% of the links from
he, she, it and they reach no further than the same sentence or the two before it; 60% stay inside the sentence. Names and repeated
nouns behave differently: about a third of their links reach into another paragraph. So there is a real whole between the sentence
and the document, a short stretch of talk, and a real whole above it, the document. Above the document is the corpus, where the
question changes from "is this the same one as before?" to "is this the same one as over there?", and above the corpus is the reader,
whose priors are what all that reading leaves behind.

Five wholes, then: the sentence, the stretch, the document, the corpus, the reader. Khora already had this tree for the material
itself (`text-mereology.mjs`: token, phrase, sentence, paragraph, document), and the ingest design names the same levels. What we had
not done is hold each decision to its whole.

## The second order: the cube

The cube is 27 cells, nine operators by three grains, and nothing else. An operator is a pair: a mode (Differentiate, Relate,
Generate) and a domain (Existence, Structure, Interpretation). A grain is the size of a difference: Ground is what a thing is read
against, Figure is one difference from that ground, Pattern is the difference a figure made to the next ground. The rule above all of
it is that a cell classifies a move, never content. "A noun" is not a cell. "Cutting a noun out of a sentence" is.

Read that way, the fold we built is a short list of moves. Cutting a sentence is a Differentiate move on Structure (SEG). Leaving a
token's row in the log is a Generate move on Existence (INS). Saying that this mention and that one are one being is a Relate move on
Existence (SIG); recording the link between them is a Relate move on Structure (CON). Declaring that a pronoun *is* a given referent
is a Differentiate move on Interpretation (DEF), which is why it is penelope's and not khora's. This placement is my reading of the
moves against the cube's definitions; it has not been generated from the capacity registry the way the standing reference was.

The three bodies are the three modes writ large: khora differentiates, janus relates, penelope generates. But inside each body every
mode still occurs. Khora's fold relates mentions to each other all the time. What the division of bodies fixes is who may *commit*:
khora nominates, janus lists candidates and picks none, penelope defines.

## How the two orders cross

Every whole is a complete instance of the cube. A sentence has its own ground (the grammar and the priors), its own figures (a token,
a mention), and its own pattern (what the priors did not predict). So does a document, and so does a corpus. The same cell recurs at
every size. That is why a stage of the pipeline is never "one cell": the encoding step alone cuts, tags, and attaches, three
operators, all at the sentence.

The link between sizes is the grain. One whole's Pattern is the next whole's Ground. What recurs inside a sentence becomes what the
stretch reads against; what recurs inside a document (a name met six times) is the being the document is about; what recurs across
documents is what the corpus knows; what the corpus knows is what the reader primes from next time. This is the helix in the design
notes, and it is also the only honest meaning of "the difference that makes a difference": a figure that changed nothing in the next
ground need not be carried upward.

## What the measurements taught us about this

**The lowest whole pays for everything above it.** Round 35's gain came mostly from the encoding, not from cleverer rules: splitting
contractions the way the existing prior already knew how, and loading the parser with the lexicon it was trained on. Tag agreement
with gold went from 89.0% to 93.4%, and the score on the clean held-out file from 48.08 to 52.65. Nothing above the sentence had
changed. A fault in the ground of the smallest whole shows up as a fault in every figure built on it.

**A decision made at too large a whole is slow and bloated, and not more right.** The he/she binder weighed every being in the
document so far, though the answer lies within two sentences 96% of the time. Its candidate lists were 82% of what we stored about
mentions. Removing them from storage changed no output byte.

**A decision made at too small a whole is a silent claim.** We name a referent by a hash of its words. That makes "John Smith" in two
documents one id, and every document's "report" one id. A corpus-level judgement, sameness across documents, was being made inside
the document fold, by nobody, with no evidence. It did not affect a single score, because scoring is per document, and that is
exactly why it went unnoticed.

**Identity and link are two moves.** The scorer rewards links; shuffling them while keeping every mention costs 17 points. But the
cube is right to separate "these are one" from "here is the tie": an apposition is written as a pair for a reader to merge, not as a
merge, and that kept the entry honest when the rule turned out to matter less than hoped.

**Nomination and commitment sit in different domains.** The fold's recall is 66% and its precision 59%: it nominates. Penelope, who
commits only when one candidate survives, committed 17 of 310 pronouns. Both numbers are correct for their cell. The gap between them
is the work left in the Interpretation domain, and no amount of Existence-domain cleverness in khora will close it.

## Where our understanding is still thin

We write almost everything at the Figure grain. The log holds mentions, links and referents; it holds very little that is honestly a
Pattern, a record of what recurred and what difference it made, and so little that a later read could use as its ground. The night
(what recurs across two or more documents) exists as a script on forty documents and nowhere else.

The stretch, the whole between sentence and document, has no address. Our rows carry a sentence number and nothing for a paragraph or
a speaker's turn. "I" is one person per document for that reason.

And the reader, the largest whole, is not yet changed by any of this. The fold is not in the canonical read. Until a document read
today alters what tomorrow's read expects, the helix has not turned once.

## What follows

Three rules fall out, and each is checkable. A decision is made at the smallest whole that contains its evidence, and no larger. A
whole hands upward only its pattern, never its figures. And an id is scoped to the whole that had the right to mint it; sameness
across wholes is a separate entry, made by whoever is entitled to judge it.
