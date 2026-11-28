# The layers of reading and the layers of the cube: our best understanding

*Written 2026-11-28, after rounds 33 to 35; second, longer version the same day. Numbers come from those rounds' results files
(`identity/novels/NOVELS-RESULTS-ROUND33.md`, `…34.md`, `…35.md`) and from exploratory counts on GUM dev made that day. A statement
that is a reading of the design, and not a measurement, says so. The placing of our fold's moves on the cube is such a reading: it
was not generated from the capacity registry the way `native/docs/THE-27-CELLS.md` was.*

## The claim

Reading has two orders. One is a nesting of **wholes**: a sentence inside a stretch of talk, inside a document, inside a corpus,
inside a reader. The other is the **cube**: twenty-seven kinds of act, nine operators at three grains. For a week we treated them as
one ladder, as if "sentence, document, corpus" and "cut, link, define" were rungs of the same thing. They are not. The wholes say
*where* a thing is decided. The cube says *what kind of deciding* it is. And they are joined at exactly one place, the grain, in a way
that turns out to explain most of what we measured: why the fold got faster as it got better, why 82% of what we stored could be
thrown away without changing one output byte, why a rule from the literature lost points here, and why a wrong identity claim sat in
the code for days without moving any score.

## The first order: wholes, and how we know where their edges are

A parse never leaves its sentence. That is true by construction, and it makes the sentence the smallest whole in which reading
decides anything. Above it, construction stops helping and evidence has to draw the lines. So I counted, in GUM dev's gold
annotation, how far each kind of link reaches back to the previous mention of the same thing.

| the mention is | same sentence | one or two sentences back | further, same paragraph | another paragraph |
|---|---|---|---|---|
| he, she, it, they | 60% | 36% | 1% | 3% |
| I, you | 39% | 40% | 5% | 17% |
| a name | 22% | 39% | 6% | 33% |
| a common noun | 27% | 36% | 6% | 31% |

Two populations, not one. A third-person pronoun almost never looks past the last two sentences (96%). A name or a noun does so a
third of the time. That is not a difference of degree. It says there are two different wholes above the sentence: a short **stretch**
of talk, inside which a pronoun lives and dies, and the **document**, across which a name persists. The stretch is real even though
nothing in our rows names it.

Above the document the question itself changes. Inside a document we ask "is this the same one as before?" Across documents we ask
"is this the same one as over there?", and no amount of reading one document can answer it. That is the **corpus**. Above the corpus
is the **reader**: what all of that reading leaves behind as the priors the next read starts from.

Five wholes: sentence, stretch, document, corpus, reader. Khora already had the lower part of this tree for the material itself
(`text-mereology.mjs`: token, phrase, sentence, paragraph, document) and the ingest design names the upper part. What we lacked was
the discipline of holding each decision to its whole.

## The second order: the cube, read as three questions

The cube is 27 cells, nine operators by three grains, and there is no third free axis. An operator is a pair: a **mode**
(Differentiate, Relate, Generate) and a **domain** (Existence, Structure, Interpretation). A **grain** is the size of a difference:
Ground is what a thing is read against, Figure is one difference from that ground, Pattern is the difference a figure made to the
next ground. And the rule above all of it: a cell classifies a *move*, never content. "A noun" is not a cell. "Cutting a noun out of
its sentence" is.

It helps to hear the three axes as three questions asked of any act of reading.

**The mode asks which way the act moves through the wholes.** This is my reading, but it fits the definitions and it fits what we
built. To differentiate is to cut something apart from something: it moves *down*, from a whole to its parts. To relate is to put
something beside something: it moves *sideways*, between peers at one level. To generate is to bring something into being, a birth, a
composition, a new ground: it moves *up*, from parts to a whole that was not there before. Seen so, reading is a descent, a crossing
and an ascent. The encoding descends: document to sentences to tokens (SEG). The fold crosses: this mention beside that one (SIG,
CON). Then it ascends: a referent that did not exist until its mentions were gathered (INS, SYN). The night ascends again, from
documents to what the corpus holds. An answer to a question descends once more, from the asker's words back down to the bytes. The
pipeline is not a line. It is a V, and a question draws a second V inside it.

**The domain asks how much the act commits the reader.** Existence: something is there. Structure: it hangs together with something
else. Interpretation: the reader now *holds* something to be so. These are not three topics; they are three depths of commitment, and
they are the real boundary between the bodies. Janus's own rule says it out loud: every cell janus writes is Existence or Structure,
never a DEF, an EVA or a REC, because observing is not defining. Khora nominates; janus lists every candidate and picks none;
penelope alone defines. When we measured the fold's recall at 66% and penelope's commitment at 17 pronouns of 310, we were not looking
at a good component and a bad one. We were looking at two domains. The first is how much the reader can see. The second is how much
it is willing to stand behind. A superposition, a pronoun held as several candidates until something collapses it, is simply a
Structure-domain fact that no Interpretation-domain act has yet been made about.

**The grain asks what the act is measured against, and this is where the two orders join.**

## The join: one whole's Pattern is the next whole's Ground

Ground, Figure, Pattern looks like a third list. It is the nesting of wholes seen from *inside* one of them. Stand in a sentence:
its Ground is the grammar and the priors, its Figures are the tokens and mentions, its Pattern is whatever those figures did that
the ground did not predict. Now step up into the stretch: what it reads against, its Ground, is precisely what the sentences before
it left standing. Step up again: a document's Ground is what its stretches made recur; a corpus's Ground is what its documents made
recur; the reader's priors are the corpus's Pattern, compiled.

So the cube is not laid across the wholes like a grid over a map. Every whole contains the entire cube, all nine operators at all
three grains, and the wholes are *chained through the grain*: Pattern below, Ground above. This is the helix in the design notes
(Ground, Figure, Pattern; a recurring figure compiles into a new ground; we re-ground, we never stream). It is also the only honest
meaning of "the difference that makes a difference". A figure that changed nothing in the next ground made no difference, and
nothing obliges anyone to carry it upward.

Three consequences follow from that one joint, and we measured all three before we understood them.

### First consequence: what to store is decided by grain

If a Ground is what a level reads against, and it is handed down by the level below, then a Ground is *derivable*. A Figure is not:
it is the one new thing. A Pattern is what gets promoted. That gives a rule we did not have: **store figures, promote patterns,
recompute grounds.**

We broke it without noticing. For every he/she pronoun the fold stored the full list of beings present and how present each was.
That list is not a figure. It is the ground against which penelope will later decide: an atmosphere of candidates. On one
320,000-character book it was 82% of everything we kept about mentions: 2.9 MB, against 242 KB for the entire parse. When we stopped
storing it and recomputed it on demand, the mention record fell to 56 KB and the scorer's output did not change by a byte, on either
held-out file. We had been archiving weather.

The same rule explains the other direction. The parse rows *are* figures at the sentence level, and nothing above can regenerate
them except by parsing again, which is 95% of all the time reading takes. They earn their 0.66 bytes per character. The referents
are the document's figures: 0.18 bytes per character. Each step up keeps less, because each step up keeps only what recurred.

### Second consequence: this is why smarter can mean cheaper

"As things get smarter they should get more efficient" sounded like a hope. Under the joint it is close to a theorem, with one
condition. Each ascent is a lossy compression that keeps the pattern and drops the figures. If the level above reads only what was
handed up, its work is proportional to the pattern, not to the material. The condition is that it must never reach back down and
re-read the figures on its own initiative.

The old reader broke that condition constantly. Having read the text, it searched the whole text again for each being's name: a
document-level act re-doing a sentence-level one. That one function was the largest single cost in a long read (15.5% of a profiled
640,000-character read), and the read as a whole grew faster than the text did. The fold, which only ever looks at what the sentences handed up, reads the same 40 documents in 7 seconds where the
old reader took 20, while scoring 46 against 28. It did not get faster *despite* doing more. It got faster *because* each level
stopped doing the level below's work.

Descent is still allowed, but only when something asks. A question starts at the top and folds backward to the one figure it needs.
The only risk in that, as you put it, is reading more than was needed.

### Third consequence: a decision has a proper size, and missing it in either direction has a signature

**Too large a whole: slow, bloated, and no more right.** The he/she binder weighed every being in the document so far, when the
table above says the answer is within two sentences 96% of the time. The symptom was exactly the candidate lists that grew with the
length of the document. A decision made too high accumulates ground that is not its own.

**Too small a whole: a silent claim.** We name a referent by a hash of its words. So "John Smith" in two documents is one id, every
document's "report" is one id, and "the speaker" is one being across the entire corpus. A corpus-level judgement, sameness across
documents, was being made inside the document fold, by nobody, on no evidence. It moved no score, because every score is computed
inside one document, and that is the signature of this kind of error: it is invisible from the level that commits it. Only the level
above can see it, and we had no measurement up there.

The rule: **a decision is made at the smallest whole that contains its evidence, and an id is scoped to the whole that had the right
to mint it.** Sameness across wholes is a separate entry, written by whoever is entitled to judge it. Our own cube already said so.
"These two are one" is SIG, a Relate move on Existence. "Here is the tie between them" is CON, a Relate move on Structure. They are
different cells, and the apposition rule in round 35 respected that: it writes a pair for a reader to merge, never a merge.

## Four further things the week taught, read through this

**The ground of the smallest whole taxes everything above it, and it changes which higher rules are worth having.** Round 35's
gain came mostly from the encoding: splitting contractions the way the existing prior already knew how, and loading the parser with
the lexicon it was trained on. Tag agreement with gold rose from 89.0% to 93.4% and the clean held-out score from 48.08 to 52.65,
with nothing above the sentence touched. More telling: treating a noun that modifies a noun as a mention *lost* 0.07 on dev before
the lexicon and *gained* 0.62 after it. The rule had not changed. Its ground had. A higher rule cannot be judged, kept or discarded
until the levels beneath it are sound, which means the order of work is not a matter of taste: lowest whole first.

**A void has to be written, or it must be proven again every time.** The backward fold answers "what is the latest definition of
this node?" by reading from the newest entry back, and stops as soon as it can prove nothing older matters. For a node written
recently that is a small fraction of the log. For a node that does not exist, it is the entire log, because absence can only be
proven by reading to the beginning. We measured it: the one question whose answer did not exist yet read everything. In the cube's
terms an absence is a NUL at the Ground grain, a void, and the lesson is that the void is an *act* like any other. The repo's oldest
rule, that a typed gap beats a guess, turns out to be an efficiency rule as well as an honesty rule: a gap that is written down is
found once, and a gap that is merely true is rediscovered at full price by everyone who asks.

**A part is not a peer.** The published sieve calls "the man who left: who = man" a precise construct, among the safest links there
are. Here it cost a point of score, twice, before and after the encoding fix. The likeliest reason, which I have not verified against
the annotation guide, is that in this corpus the relative pronoun sits *inside* the noun phrase that is already the mention. It is a
part of that whole, not a second figure beside it. Mereology is not decoration. Whether two things are nested or adjacent decides
whether linking them is a discovery or a double count, and that is a fact about the material's own nesting that no agreement
feature can tell you.

**A level can be real and still buy nothing.** "I" belongs to a speaker's turn, a whole we do not address. Yet round 30 found that
one speaker for the whole document scored as well as following the quotation structure (44.74 against 43.75). That does not show the
turn is unreal. It shows that in most of these documents there is one speaker, so the turn and the document coincide. When a whole
has a single part, the level between them is degenerate and invisible to any score. It will stop being invisible the moment the
material is a conversation, and conversations are exactly where the fold is weakest.

## What the giver counts, placed on the cube

It is worth placing the judge too. The official scorer ignores singletons and matches a mention by its head. So it does not score
whether a thing was *found* (an Existence, Generate move). It scores whether two found things were *tied* (Relate). And it collapses
a phrase to one token before it looks. Our permuted control shows what that means: keep every mention and shuffle only which
referent each belongs to, and the score falls from 52.65 to 35.38. With singletons counted, our figure is 49.56. The bar of 94 is
therefore a bar on one face of the cube, the Relate mode over Existence, at the Figure grain, at the document level. It says nothing
about whether the reader's grounds are right, whether it knows what it does not know, or whether anything it read changed what it
will expect tomorrow. That is not a complaint about the giver. A fixed external judge is what keeps the goalposts still. But "the
reading is 53% right" is a statement about one cell-face of one whole.

## Preregistration is the same law as causal reading

One more join, and it surprised me. A prior is the Pattern of an earlier reading, compiled into the Ground of a later one. We found
this week that one small prior the pronoun step relies on had been built from the same corpus family as two of our "fresh" test
files. In the helix's terms, the ground already contained the figure it was about to read. That is the *same* violation as a reader
that peeks ahead in a text: the order Ground, then Figure, then Pattern was broken, here across experiments and not across
sentences. Preregistering, stamping, freezing and running once is not bureaucracy laid over the science. It is the reading rule,
applied one whole up, to ourselves. The reader must fix its ground before it meets the figure, and so must we.

## Where our understanding is still thin

We write almost everything at the Figure grain. The log holds mentions, links and referents. It holds very little that is honestly a
Pattern, a record of what recurred and what difference it made, and so very little that a later read could take as its ground. The
night, the step that keeps what recurs across two or more documents, exists as a script run on forty documents.

The stretch has no address. Our rows carry a sentence number and nothing for a paragraph or a turn, so the level the pronoun
actually lives at is one we can only approximate by counting sentences.

The Interpretation domain is nearly empty. Penelope commits 5% of what she is shown because the evidence she is handed carries no
fact she can act on: a name has no gender in the rows, so every agreement check returns "unknown". The nominations are there. The
grounds for judging them are not.

And the largest whole has not moved. The fold is not in the canonical read. Until a document read today alters what tomorrow's read
expects, the helix has not completed a single turn, and everything above is a description of a staircase we have climbed once and
not yet walked round.

## What would show this understanding wrong

Each claim here predicts something we can run.

- If decisions belong to the smallest sufficient whole, a pronoun binder limited to a short window of sentences should give the same
  bindings as the document-wide one on nearly every pronoun, in less time and with less stored. If it does markedly worse, the stretch
  is not the pronoun's whole.
- If grounds are recomputable, more of what we store can be dropped with byte-identical output. If dropping something changes the
  output, it was a figure and we have misfiled it.
- If ids belong to the whole that mints them, scoping them to the document should change no per-document score at all, and should
  change the corpus's count of "the same being in two documents" a great deal. If that count barely moves, the silent claim was
  nearly always true and the error was harmless.
- If a written void is cheaper than a proven one, an explicit "nothing here yet" entry should cut the cost of asking about an absent
  node from the whole log to a small part of it.
- If the modes are directions, then every place where a level re-reads the level below on its own initiative should show up as a
  cost that grows faster than the material. The profile of the old reader was one such place. There may be others in the fold we
  have not looked for.

Three rules, then, each checkable. A decision is made at the smallest whole that contains its evidence. A whole hands upward only
its pattern, stores its figures, and recomputes its grounds. And nothing is the same as something in another whole until someone
entitled to say so has said it.
