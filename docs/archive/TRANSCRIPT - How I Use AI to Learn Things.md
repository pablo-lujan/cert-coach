
Search in video
Intro
How could we use AI to learn better? I
mean, there's got to be some way to
optimize learning with AI. I think it's
the perfect tool for it. Uh it's just
not entirely clear yet how. So, yeah. Uh
this video will be me sharing my own
current approach to this. First, uh I'll
go through the reasoning behind the
approach and the design and then we'll
do a live demo. All right. So, this is
How we're used to learning
the standard way of learning that we're
used to. each outlet uh so a teacher, a
book, a course whatever uh they all are
designed to teach many students and also
each students learns from many outlets.
So there's a many to many relation
between the learners and the outlets and
both directions of it produce their own
kind of inefficiency. First, one outlet
One teaches many
teaches many. An outlet that's designed
for many people cannot be optimal for
any one of them. That's because optimal
quote unquote optimal teaching. Uh that
would clearly depend entirely on the
learner's current understanding. And
this includes both the whole teaching
arc from their current understanding to
their goal understanding as well as each
explanation along the way. An optimal
teaching path then uh would be one that
minimizes teaching stuff that the
learner already holds and also stuff
that they can't yet understand. So it
would work exactly at the edge of their
understanding. So ideally a teacher
would have exactly one student. All
One learns from many
right. So second direction uh one
student learns from many outlets. This
means many teaching styles to get used
to, many notations, many levels of
reliability, many interfaces, and the
switching between them uh costs mental
effort that's not gone into learning the
material. But I think there's a much
deeper cost in this, which is trust.
with an unfamiliar outlet, the brain I I
think the brain kind of hedges. So, it
won't fully commit to accepting a fact
until the outlet has proven itself and
is familiar enough. I think a good way
to illustrate this with is with the
following example. Let's say we want to
understand the hairy ball theorem and we
have two identical explanations, but the
other one is in a three blue one brown
video and the other is on X posted by
some random guy. Now, even though the
explanations are identical, I think it
is clear that we're going to learn
better from the familiar source, the
brain is going to have a much easier
time internalizing the information when
it trusts the outlet even though the
explanation is identical. All right? So,
ideally a student would have exactly one
teacher. Now we've established that the
One-to-one
ideal scenario is one to one in both
directions. But there's an obvious
objection to this which is that having
only one teacher means getting only one
perspective. But I think that the
objection conflates a source with an
interface. So a teacher doesn't reduce
the number of sources perspectives.
uh instead it aggregates all of them and
delivers them through one interface so
we don't lose many perspectives. Now
with AI being the teacher, trust isn't
really built over time. Rather, it's
engineered into the system. The reason
we have to have reliable verification
and factchecking is one, correct
information. Obviously, we absolutely
don't want the AI to hallucinate false
information, but also two cuz it makes
learning easier when we know that the
system is reliable. So one interface
fitted to one mind over all sources. Now
The approach
the two inefficiencies that we went over
they give us the two principles that the
system runs on. First optimized teaching
the answer to the first inefficiency and
two optimized allocation of mental
resources answer to the second one. And
this does not mean removing difficulty.
Instead it's about concentrating all
cognitive work into the material itself.
We want to maximize struggle. We want to
learn difficult things. So struggling is
very important but it has to be in the
material itself and not in logistics.
Planning, finding resources, verifying
facts, figuring out what to learn and in
what order. All of that is for the
system to absorb. Next the actual
The process
process. Uh how this is implemented.
First uh optimized teaching to teach
optimally whatever this might be very
different from person to person. But in
order to do that the system obviously
needs to know the person's exact current
understanding. So it has to measure and
it does this with a quiz tool which lets
it ask graded multiplechoice questions.
It starts off with very broad questions
and then basically binary search is the
edge on every possible strand that the
lesson will depend on. So it's going to
get a very detailed map of the learner's
understanding. So that's phase one uh
probe. Second phase two is plan.
Basically just reasons everything out.
How do I teach this mind this specific
thing? And here's also where it fires
off its first verification and
factchecking sub agents. And then it
presents the plan as a mermaid graph and
a diagram. And okay, basically two
reasons for why why he has to show a
graph. one, it gives the learner a
better sense of what's to come. And also
two, the actual reason I implemented it
is to actually force the AI to reason
everything out. That's the real reason.
So it cannot just cheat and wing it. And
then finally, the teaching itself. And
this phase is is going to be very
different cuz it's going to depend on
entirely how you want to learn. You want
to install the system with your own
learning philosophy and how you learn
best. But one detail that I think is
going to be important regardless of the
exact way of learning is feedback. So
the AI is going to quiz you periodically
to check whether you actually understood
the thing. And this is important for
three reasons. One, it's very easy to
sort of gaslight yourself into thinking
that you understood something,
especially when learning with AI. So,
actually testing your understanding is
important feedback for yourself. Two,
the system needs continuous feedback to
stay calibrated. And three, uh, applying
the material, doing practice problems,
using the stuff that you learned also
just helps you learn better. It's it's a
part of how the new information and the
new understanding locks in. So yeah, uh,
Demo
that's the that's the general idea. And
now let's let's see it in action. All
right, we're in the PI agent harness now
in my learning directory. And yeah, this
is where I've got everything set up. So,
in the py folder, I've got the teach
skill, some visualization stuff, uh the
quiz extension, the MD log extension,
which I'll show you in a bit, and two
sub agents to make visuals. Hopefully,
we'll see those also. So, yeah, I think
the only way to demo a system like this
is actually to try to learn something.
And to really go full circle, uh, in my
previous learning related video, I
mentioned the Maxwell's equations and
how they can be expressed in just two
equations using differential forms. And
as you can see, uh, I don't really know
anything about differential forms. So I
think this is what we're going to learn
today. Now, obviously, I don't we're not
going to get to this level, but I I
think this is a very good example to
showcase the system with a an actual
learning process. So, yeah. Uh let's
begin. Let me pull up Obsidian here cuz
this is what I use as sort of like the
UI for everything learning differential
forms. This is what the MD log extension
is for. It lets me link a markdown file
to the session and then everything is
going to get printed right here. Just a
nicer way to see things and also get the
latte rendering. So yeah, that's my
solution. And yeah, it's also nice to
have like persistence artifacts from
each learning session. So yeah, uh let's
begin teach. I want to get like a solid
introduction to differential forms and
we're using Kim K3 on Mac because I've
really found that the intelligence of
the model really matters in teaching the
teaching instructions are quite
they're quite specific. Anyway, [snorts]
um let's see how this goes. We're going
Probe
to get questions now. A force field acts
on a particle as it moves along a curve
C. What does the line integral compute?
Uh let me also I've got this note here
where I can just yap into basically just
to give you more context and sort of
talk through my reasoning. Uh it's not
going to be number one. I mean number
one does hold for conservative fields
but for any force field f uh it's going
to be number three. the network done by
the field on the particle.
All right, next one. The divergence of a
vector field at a point measures the net
outward flux per unit volume at that
point.
All right. Now, the Stokes theorem. Yes.
And I would give Faraday's law of
induction. I mean you can always just
give it more context at the beginning uh
about what stuff you already understand
very thoroughly. Uh in this case I gave
you very little context. So we're going
to get a long probing phase.
Oh We're going to have to go into
relativity. In special relativity when
you change to a moving reference frame
what happens to the electric and
magnetic fields? Okay let's let's read
through these. Both are invariant. All
observers measure the same E and B at
each event. They mix. A purely electric
field in one frame has both electric and
magnetic parts in another. Hold on. Only
E changes. B stays fixed. No, obviously
not three. Each transforms
independently.
And I'll I'll go ahead and answer. I
don't know. And it was two. They mix.
All right. It's stopped with questions.
Plan
Um, so yeah, uh, finally done with the
probing phase. Uh, it did ask a lot of
questions, but now it's got a very
detailed image of my understanding. And
it's also just a nice warm-up as well,
and I don't really got to worry about
anything. Just answer the questions, and
it handles all the logistics. Now, we've
got a researcher still going on
factchecking stuff, although usually
math isn't really something you would
need to factcheck, but well, it's it's
good practice anyway. Then after this,
it's going to fully plan everything out.
All right, finally, we're getting the
plan.
Now, it did start rendering the mermaid
in the tui, but don't know what happened
because pi in the most recent release, I
believe, added
mermaids. But anyway, we get it in the
Teach
obsidian. This is the plan. Let's go.
And while the things I'm going to be
reading, reading the plan. All right.
So, that's cool. We're going to get to
generalized stokes well before the
actual goal. Okay, perfect. It's it's
using the visualization skill. So, we're
going to get some visuals soon, right?
It's making an SVG. And the reason that
these are done in sub agents is to
obviously preserve context, but also
the sub agents will look at the image to
verify whether it actually looks
correct. It wrote an SVG and now it's
going to view it. It's going to edit it
a bit, look at it again.
Yes. So, we're going to get that in the
next message. But now, the first
node. So, it's going to it's going to
start walking down the path one
reasoning step at a time. Because what
usually happens if you're like talking
to chat GPT or something trying to get
it to explain or teach you anything, it
it usually just it's way too excited and
it rushes through the whole thing. So I
like to keep this very slow, one
reasoning step at a time. So now we're
introducing co- vectors. Let me read
through this. All right. So now it's
introduced co- vectors and also given a
new perspective on dx. Um this is really
cool. Uh yeah, it's going to quiz me on
this reasoning step to confirm that
everything is actually understood.
Confirm my understanding. Now uh yeah
it's going to incorporate the visual uh
which will be all rendered into obsidian
and automatically here as an embed
embedded file. Let alpha be 3dx minus
2dy and v this what is alpha of v which
is going to be -4.
Okay, this makes perfect sense. The
picture helped. Oh, yeah. The PI also
got like built-in latte rendering, which
is kind of cool. Yeah, it does the job,
but it's definitely not the same as
this, but yeah, cool feature still. All
right, so now we're extending
the co vectors to a cove vector field.
All right, so we get a new perspective
on what the line integral actually is.
Yeah. Um, one thing I don't like about
this is it's I haven't really configured
its style of speaking.
So, we get a lot of it sounds very AI,
which I don't really mind cuz I don't
want to cram it with too many
instructions to worry about. So, I'm
fine with these LLM isms. It's not X,
it's Y.
Wow. Insane. The quality of the teaching
is what matters. But yeah, it's
basically walking down the dependency
tree. Seems like we're still here. Soon
we're gonna get I think this is the
wedge product. But yeah, I like that it
moves one reasoning step at a time. So
if at any point I have questions, I can
always ask and it doesn't rush forwards.
the each step is very easy to digest and
it's going to give me everything that I
can accept at face value like this. All
integration over a one-dimensional thing
is the integration of a one form. Now I
assume that this continues. Yeah. A k
form will be the kind of thing a
kdimensional surface can eat. Sure.
All right. We're getting a new new SVG.
Seems like our
uh SVG maker died. Agent error
overloaded. Bro, not now. Trying to
learn differential forms. Oh, now we
getting Now we're getting the wedge
products. That's cool. Machines that are
bilinear and anti-ymmetric. Yeah. Where
do we get them? Sure. This is not
anti-ymmetric. The minimal fix is the
oldest trick in the book. Uh-huh. Yeah,
that that gives something anti-ymmetric.
So, is that just what it is? Sure. Okay,
fine. But yeah, anyway, this is we're
obviously not going to go through the
whole dependency graph here. Um, this is
going to be this one, I believe. Yeah.
But yeah, anyway, where did we get to in
the DAG here? Yeah, I think we got here.
Yeah, we're approaching generalized
Stokes now. Yeah, that's cool. Um, but
yeah, I think this is enough for a demo.
Close
So, this has been sort of a second part
or continuation of where we left off
last time in my previous learning
related video. So, what this video has
been really about is how to take a
learning philosophy or way of teaching
and implement that as an AI system. I
think the main reason for why this has
worked so well for me is none of the
stuff I talked here about rather just
the style of teaching I covered in the
previous video which affects exactly two
things the learning arc the path that
we're going to take from our current
understanding to our goal understanding
and to the individual steps and
explanations along the way.
Yes. Anyway, just some ideas for you for
you to think about. I'd like to hear
your your thoughts on this. How could
the system be improved? How do you use
AI and learning? I'd like to know. I'm
very invested into refining this
further. So, yeah. Uh, that's it.