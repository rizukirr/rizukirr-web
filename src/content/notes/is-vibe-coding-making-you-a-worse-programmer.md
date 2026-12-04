---
title: "Is vibe coding making you a worse programmer?"
date: 2026-12-04
tag: ["ai", "vibeCoding", "no-vibe"]
summary: "The hidden cost of outsourcing our thinking, the science of skill formation, and why I built no-vibe"
draft: false
---

We are living in one of the most exciting periods in software engineering, where we can build applications in hours instead of weeks, explore unfamiliar languages, and implement complex features by describing what we want in natural language. As a software engineer, I find this fascinating: AI has changed the way I build software, and I have no intention of going back to a world without it.

Somewhere along the way, though, I started asking myself a harder question: **am I becoming a better programmer, or am I becoming better at getting AI to program for me?** Those are two fundamentally different things, yet it is becoming increasingly difficult to tell them apart.

You might be shipping more applications, adding more features, and exploring more technologies than ever before, with a GitHub contribution graph that looks healthier than it has in years. What happens when you take AI away: can you still solve the same problems, debug an unfamiliar system, and implement something from scratch using only documentation and your own understanding? If those questions make you uncomfortable, there is something worth investigating.

<img width="1774" height="887" alt="Vibe coding dilemma for a programmer" src="/images/notes/is-vibe-coding-making-you-a-worse-programmer/banner.png" />

## 1. What exactly is vibe coding?

In February 2025, Andrej Karpathy introduced the term *vibe coding* to describe a style of programming where you forget that the code even exists: you describe what you want, let the AI generate the implementation, run the application, and feed errors back into the AI until everything works, turning the code into an implementation detail you no longer need to understand.

For prototyping, experimentation, and disposable projects, this approach makes sense because spending hours on something an AI agent can finish in minutes rarely pays off. Problems begin to emerge when vibe coding becomes our default way of interacting with software development, blurring three distinct approaches:

| Approach | Primary objective |
|---|---|
| Vibe coding | Produce working software |
| AI-assisted engineering | Improve engineering productivity |
| AI-assisted learning | Develop human competence |

All three approaches can be useful, and the problem is treating them as interchangeable when building software and learning how to build software are not the same activity.

## 2. Productivity is not competence

Imagine two programmers learning a new programming language. The first asks an AI agent to implement a project and gets a working application within a few hours, understanding its general architecture and what it does, while the second spends several days reading documentation, writing code, hitting compiler errors, and debugging unexpected behavior until the language starts to click. By the end of the week, both programmers have built the same application, yet have they acquired the same knowledge?

Educational psychology draws a sharp line between **learning and performance**. In their 2015 paper *Learning Versus Performance: An Integrative Review*, Nicholas Soderstrom and Robert Bjork explain that observable performance during practice is not a reliable indicator of long-term learning, because an intervention can boost immediate output without improving your ability to retain and apply knowledge later.

AI makes this distinction impossible to ignore, since a working application shows that a problem has been solved rather than that the person operating the AI can solve it independently. We need to stop measuring our growth as programmers exclusively through the software we ship, because the application is an output while understanding is a capability.

## 3. What does the research actually say?

This is not only a philosophical concern, as researchers have started measuring how AI-assisted work affects human skill formation.

### AI and programming skill formation

In January 2026, Judy Hanwen Shen and Alex Tamkin published *How AI Impacts Skill Formation*, a randomized controlled experiment with 52 software engineers learning Trio, a Python library for asynchronous programming. Participants worked either with AI assistance or without it, and after completing the programming tasks they were tested on the concepts they had encountered.

The AI-assisted group scored roughly 17% lower on the assessment with no statistically significant overall productivity gain, and the drop stood out most in debugging, code reading, and conceptual understanding. What mattered most was not AI itself but **how participants interacted with it**: those who delegated implementation to AI showed weaker understanding, while those who used AI to ask conceptual questions and stay actively engaged showed stronger learning outcomes.

### What happens when AI is taken away?

A 2025 study by Hamsa Bastani and colleagues, *Generative AI Without Guardrails Can Harm Learning*, tested nearly 1,000 high school mathematics students split into three groups: a control group using traditional resources, a group using unrestricted GPT assistance, and a group using an AI tutor built with educational guardrails.

During practice, unrestricted AI lifted performance by 48% and the constrained AI tutor lifted it by 127% relative to the control group, which looked like a decisive win for AI-assisted study. Once AI access was removed, however, students who had used unrestricted AI scored 17% worse than the control group, whereas the negative effect was largely mitigated for students who had used the constrained AI tutor.

Although that experiment focused on mathematics rather than programming, the takeaway carries directly into software engineering: a tool that helps you finish a task is not automatically helping you build the skill to finish it alone, and the gap between an assistant that hands out answers and a tutor that guides your thinking is huge.

<img width="960" height="440" alt="Research outcomes comparing Shen and Tamkin 2026 programming skill study and Bastani et al. 2025 AI guardrails study" src="/images/notes/is-vibe-coding-making-you-a-worse-programmer/research-skill-formation.svg" loading="lazy" decoding="async" />

## 4. Cognitive offloading: outsourcing our thinking

Cognitive science calls this pattern *cognitive offloading*, which Evan Risko and Sam Gilbert (2016) describe as using external actions or tools to reduce the cognitive demands of a task. We do it constantly when we reach for a calculator instead of doing mental arithmetic, follow GPS instead of memorizing routes, or check documentation instead of memorizing every API in a language.

Offloading is not inherently bad and is one of the main reasons humans can handle complex work. Programmers have relied on it for decades through compilers generating machine code, operating systems managing hardware, and libraries abstracting hard algorithms, because nobody can realistically hold every layer of every system in their head.

Generative AI introduces a different kind of offloading, though, because we are no longer outsourcing repetitive calculation or mechanical translation: we can now outsource the reasoning process itself. Consider what happens when you hit a bug and debug it traditionally:

1. Read the error message
2. Investigate the relevant code
3. Form a hypothesis about what went wrong
4. Test your hypothesis
5. Discover the underlying cause
6. Implement and verify a solution

Every step exercises a distinct cognitive skill: code comprehension, logical reasoning, hypothesis formation, debugging, and decision-making. Now compare that with a typical vibe coding loop:

1. Copy the error message
2. Send it to an AI agent
3. Accept the generated fix
4. Run the application again

<img width="960" height="440" alt="Comparing the six-step traditional debugging loop that trains cognitive skills against the four-step vibe coding loop that offloads reasoning" src="/images/notes/is-vibe-coding-making-you-a-worse-programmer/debugging-vs-vibe-loop.svg" loading="lazy" decoding="async" />

The bug might disappear, yet what did you practice? When we repeatedly outsource the entire reasoning loop, we shrink our opportunities to exercise those abilities, raising a legitimate concern about skill maintenance even though long-term skill deterioration among professional programmers still needs more study.

## 5. The importance of struggling

As engineers, we are trained to eliminate inefficiency by automating repetitive work, optimizing algorithms, removing unnecessary complexity, and tightening our workflows. Learning does not follow the same rules as engineering productivity, because what looks like friction is often what makes knowledge stick.

Educational psychology refers to this as *desirable difficulties*, a framework associated with Robert Bjork showing that specific challenges during practice improve long-term retention and transfer to unfamiliar situations. Two mechanisms are especially relevant to programming: the generation effect and retrieval practice.

### The generation effect

In 1978, Norman Slamecka and Peter Graf published *The Generation Effect: Delineation of a Phenomenon*, demonstrating that people remember information better when they generate it themselves rather than passively reading it. Compare reading a hash table implementation with writing one from scratch: reading lets you follow hashing, collision resolution, and resizing at a glance, whereas building it yourself forces you to confront key collisions, memory allocation, resize thresholds, and deletion, constructing a real mental model instead of observing someone else's answer.

### Retrieval practice

In 2006, Henry Roediger and Jeffrey Karpicke showed that actively pulling information out of memory strengthens long-term retention, which is why trying to implement something from memory beats re-reading documentation by exposing what you actually know versus what you only recognize.

AI can quietly remove both mechanisms whenever we ask for an answer at the first sign of uncertainty, skipping recall, hypothesis building, and alternative exploration. The process feels smoother, yet smoother does not mean more effective, and while spending three hours hunting a typo teaches little, the goal is preserving meaningful cognitive challenge while cutting pointless frustration.

## 6. The illusion of understanding

One of the riskiest qualities of AI-generated code is how clear it can look: you ask for an algorithm, the model produces a clean implementation with comments explaining every line, and everything makes sense as you read it, leaving you convinced you understand it. Understanding, however, operates across five distinct levels:

| Level | What you can do |
|---|---|
| Recognition | Recognize the concept when you see it |
| Comprehension | Follow an explanation of how it works |
| Reproduction | Implement the concept independently |
| Debugging | Identify and fix broken behavior in it |
| Transfer | Apply the concept to a different problem |

<img width="960" height="430" alt="Five levels of understanding ladder showing Recognition and Comprehension in the passive reading zone versus Reproduction, Debugging, and Transfer in the active mastery zone" src="/images/notes/is-vibe-coding-making-you-a-worse-programmer/understanding-ladder.svg" loading="lazy" decoding="async" />

Recognizing a solution is very different from producing one, a gap that stands out sharply in low-level systems work. Reading an explanation of memory allocation, terminal escape sequences, or GPU execution models can make them feel straightforward, while implementing them yourself exposes a completely different layer of complexity.

The compiler does not care whether an explanation made sense to you, because your code either behaves correctly or it fails. That strict feedback is valuable precisely because it reveals cracks in your mental model, and when AI handles both implementation and debugging, those cracks stay hidden.

## 7. Cognitive debt: the hidden cost of vibe coding

Software engineers know technical debt well, taking shortcuts to ship faster while accepting higher maintenance costs later. A useful parallel here is *cognitive debt*: the gaps in understanding that pile up when we repeatedly trade deep comprehension for immediate results.

| Technical debt | Cognitive debt |
|---|---|
| Accumulates in the codebase | Accumulates in our understanding |
| Implementation shortcuts | Learning shortcuts |
| Hidden by working software | Hidden by apparent productivity |
| Makes maintenance harder | Makes independent reasoning harder |
| Repaid through refactoring | Repaid through learning and practice |

Imagine building an entire backend with AI without understanding authentication, database transactions, concurrency, or memory management. Everything may run smoothly under normal traffic, yet the moment something unexpected breaks, you cannot reason about the system without asking AI to investigate it, because you have built a system whose complexity exceeds your independent understanding.

Relying on abstractions is normal since no engineer understands everything, and cognitive debt only becomes dangerous when the outsourced knowledge is the exact skill you are trying to build or need for professional judgment. Unlike technical debt, it rarely shows up in a code review: both your codebase and productivity metrics can look spotless while your independent reasoning stands still.

## 8. AI is not the enemy

Stopping AI use altogether is not the answer, as that would give up one of the strongest tools engineers have today. AI can clarify unfamiliar topics, help navigate dense documentation, generate repetitive code, suggest architectures, critique implementations, and widen access to mentorship for learners without senior engineers nearby.

The real question is not whether to use AI, but **what we are optimizing for when we use it**. When shipping a product, delegating repetitive work I already understand optimizes for productivity, whereas when learning a new concept, I am optimizing for acquisition, retention, and independent problem-solving, so letting AI write everything undermines the whole point.

Instead of asking:

> Implement a hash table in C for me.

I can ask:

> Explain how a hash table works, help me understand collision resolution, and give me an exercise to implement it myself without giving me the complete solution.

Instead of asking:

> Fix this memory corruption bug.

I can ask:

> Help me investigate this memory corruption bug and guide me through debugging it without giving me the fix directly.

The exact same AI model can serve two opposite goals: replacing your reasoning or helping you build it.

## 9. Why I built no-vibe

That distinction is why I built no-vibe, an open-source plugin that turns AI coding agents into programming tutors. Instead of optimizing the agent to ship working code as fast as possible, no-vibe optimizes the session for learning so **the AI helps you become capable of solving the problem rather than solving it for you**.

When you start learning a topic, no-vibe helps the agent gauge what you already know, spot gaps, build a personalized roadmap, adapt explanations to your style, introduce concepts step by step, assign practical exercises, and enforce boundaries that keep it from handing over full implementations:

1. Assess your existing knowledge
2. Introduce a new concept
3. Explain the underlying mechanisms
4. Give you a practical exercise
5. Let you implement the solution yourself
6. Provide feedback and debugging guidance
7. Reinforce the knowledge through repetition
8. Introduce more challenging problems

<img width="960" height="440" alt="Eight-step no-vibe tutor workflow loop keeping implementation in the learner's hands while the AI coding agent guides and reinforces" src="/images/notes/is-vibe-coding-making-you-a-worse-programmer/no-vibe-tutor-loop.svg" loading="lazy" decoding="async" />

Those steps draw on cognitive scaffolding, retrieval practice, active learning, and the generation effect, though I want to be upfront that no-vibe has not undergone a controlled educational study and is instead my practical attempt to bring established learning principles into modern coding agents.

Best of all, it requires no separate subscription: no-vibe works inside existing coding agents like Claude Code, Codex, Antigravity, OpenCode, and Pi, changing how you interact with your agent whenever your goal is learning rather than replacing the tool itself.

## 10. Becoming a student again

Even after years in software engineering, I regularly become a beginner again whenever I dive into low-level systems programming, build a terminal UI library in C, learn Rust, or explore GPU inference optimization. AI makes entering those domains much easier, yet I do not want to merely generate a working CUDA kernel or terminal UI library: I want to understand how GPU threads execute, how memory access patterns shape performance, how terminals parse byte streams and escape sequences, and how rendering can be optimized.

The implementation is not the only goal because the understanding earned while building it matters just as much. Separating our roles as software producers and software learners lets us choose deliberately: sometimes I want AI to help me ship, and sometimes I want AI to help me become someone capable of building it myself.

## 11. Try this experiment

Before closing this article, try a short experiment: pick a feature or project you recently built with AI assistance, close your coding agent, open an empty editor, and attempt to reproduce the core logic using only your own knowledge and standard documentation, asking yourself:

- Can I explain why the implementation works?
- Can I reproduce the core logic independently?
- Can I debug it when something goes wrong?
- Can I explain the architectural decisions?
- Can I identify its limitations and edge cases?
- Can I apply the same concept to a different problem?

Programming has never been about memorizing syntax or recalling every API verbatim, so the point is simply testing whether you hold the mental models needed to reason independently and treating any gaps you uncover as clear targets for learning.

## Conclusion

Is vibe coding making you a worse programmer? Research has not yet delivered a definitive verdict on long-term skill decline among professional engineers, yet growing evidence shows that unrestricted AI assistance can weaken skill acquisition, conceptual understanding, and independent problem-solving while well-designed AI tutoring can mitigate much of that harm, putting the difference squarely in how we use the tool.

The future of software engineering belongs not just to people who can generate software with AI, but to people who pair AI capabilities with deep technical understanding, critical thinking, and sound judgment. AI can write code faster than we can type, yet generating code is not understanding a system, and shipping more software is not automatically becoming a better engineer: **use AI to accelerate your work, but don't let it replace your learning.**

---

## References

1. Shen, J. H., & Tamkin, A. (2026). *How AI Impacts Skill Formation.* arXiv:2601.20245. https://arxiv.org/abs/2601.20245
2. Bastani, H., et al. (2025). *Generative AI Without Guardrails Can Harm Learning.* Proceedings of the National Academy of Sciences. https://doi.org/10.1073/pnas.2422633122
3. Soderstrom, N. C., & Bjork, R. A. (2015). *Learning Versus Performance: An Integrative Review.* Perspectives on Psychological Science. https://doi.org/10.1177/1745691615569000
4. Risko, E. F., & Gilbert, S. J. (2016). *Cognitive Offloading.* Trends in Cognitive Sciences. https://doi.org/10.1016/j.tics.2016.07.002
5. Slamecka, N. J., & Graf, P. (1978). *The Generation Effect: Delineation of a Phenomenon.* Journal of Experimental Psychology: Human Learning and Memory. https://doi.org/10.1037/0278-7393.4.6.592
6. Roediger, H. L., & Karpicke, J. D. (2006). *Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention.* Psychological Science. https://doi.org/10.1111/j.1467-9280.2006.01693.x
7. Lee, H. P., et al. (2025). *The Impact of Generative AI on Critical Thinking: Self-Reported Reductions in Cognitive Effort and Confidence Effects From a Survey of Knowledge Workers.* ACM CHI. https://doi.org/10.1145/3706598.3713778
8. Karpathy, A. (2025). Original introduction of vibe coding. https://x.com/karpathy/status/1886192184808149383
