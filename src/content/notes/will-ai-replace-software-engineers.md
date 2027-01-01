---
title: "Will AI replace software engineers? What the 2026 data says"
date: 2027-01-01
tag: ["ai", "agents", "career"]
summary: "AI agents changed how software gets built in 2026. Here is what the data says about productivity, hiring, junior developers, and where the job is heading."
draft: false
---

In 2026, AI agents went from something developers tried to something many of them use every day. That makes an old worry feel urgent: does the world still need software engineers, or is the job on its way out?

The short answer from the data: **the world still needs software engineers, but the job is changing, and it has become harder to enter.** This post walks through the evidence, including the parts that are weaker than the headlines suggest.

<img width="1774" height="887" alt="Will AI replace software engineers? 59% of tech workers surveyed now use AI agents, US developer jobs are forecast to grow 10% from 2025 to 2035, and 14.1% of US developer job ads are open to people with two years of experience or less" src="/images/notes/will-ai-replace-software-engineers/banner.png" />

## Agents became normal, but supervised

An AI agent does more than suggest the next line. You give it a goal, and it reads the code, edits files, runs the tests and tries again when something fails.

Stack Overflow asked 1,100 developers and other professionals about agents in 2026. The share using them [rose from 31% to 59% in a year](https://stackoverflow.blog/2026/05/27/agents-on-a-leash-agentic-ai-remains-mostly-monitored-at-work).

<img width="760" height="324" alt="Bar chart: AI agent use rose from 31% in 2025 to 59% in 2026, and daily use rose from 14% to 37%" src="/images/notes/will-ai-replace-software-engineers/agent-adoption.svg" loading="lazy" decoding="async" />

Using an agent is not the same as trusting it. In the same survey, 63% said they rarely or never let agents run entirely on their own, and 60% block them from making system changes without approval.

## Agents got much better at long tasks

METR, a research group that tests AI models, measures how long a task can be before an agent starts to fail. It times tasks by how long they take a human. If a model has a 50% horizon of two hours, it is expected to finish a two-hour human task about half the time.

<img width="760" height="498" alt="Line chart: the METR task horizon of record-setting models grew from 1 hour in February 2025 to 17.4 hours in April 2026 at 50% success, and from 0.2 to 3.1 hours at 80% success" src="/images/notes/will-ai-replace-software-engineers/task-length.svg" loading="lazy" decoding="async" />

The blue line is the one that makes headlines. The orange line matters more at work, because few teams would accept a tool that fails half the time. When the bar moves to 80% success, [17.4 hours drops to 3.1](https://metr.org/assets/benchmark_results_1_1.yaml).

These numbers come with warnings. METR says measurements above 16 hours are unreliable with this set of tasks, and that an 8-hour horizon [does not mean an AI can do 8 hours of a professional's work](https://metr.org/time-horizons/). The direction is still clear. In November, using a newer and harder set of tasks, METR estimated that horizons are [doubling roughly every 3.6 months](https://metr.org/blog/2026-11-20-q4-2026-capability-update/).

## Writing code got faster, checking it did not

If agents are this capable, teams should be shipping far more. The evidence is messier than that.

METR ran a careful experiment in early 2025 and found that experienced developers took 19% longer with AI. Its later data [points to a speedup](https://metr.org/blog/2026-02-24-uplift-update/): about 18% for developers who returned from the first study and 4% for new recruits. Both ranges include zero, and METR calls the result unreliable, partly because many developers no longer want to work without AI.

Faros AI, which sells engineering analytics, looked at [more than 10,000 developers](https://www.faros.ai/blog/ai-software-engineering) and compared each team's lowest and highest periods of AI use.

<img width="760" height="346" alt="Bar chart: at high AI adoption, tasks completed rose 21%, pull requests merged rose 98%, review time rose 91% and pull request size rose 154%" src="/images/notes/will-ai-replace-software-engineers/review-bottleneck.svg" loading="lazy" decoding="async" />

Teams merged almost twice as many pull requests, but completed only 21% more tasks. Meanwhile pull requests got bigger and reviews took longer. The slow part moved from writing code to checking it.

That checking matters. Google's DORA research says AI improves throughput, [often at the cost of stability](https://dora.dev/insights/dora-2025-year-in-review/) when a team's foundation is weak. A workshop paper that examined 4,022 pull requests written by agents found [a security smell in 38.9% of them](https://arxiv.org/html/2607.12428v1). It looked only at high-risk files and did not report a matching rate for humans, so read it as a reason to review, not as proof that agents write worse code.

## What happened to jobs

If AI were replacing developers outright, job ads should be collapsing. In the US they are recovering. Software development postings on Indeed are [up nearly 15% since February 2025](https://www.cnbc.com/2026/10/11/ai-software-developer-jobs.html), while postings overall fell 7%. They were still about 27.5% below pre-pandemic levels in October, so this is a recovery, not a boom.

The recovery is uneven. Senior roles made up 71% of the increase between May 2025 and May 2026.

### Juniors have the hardest time

The Burning Glass Institute and Girls Who Code looked at [how much experience job ads ask for](https://fortune.com/2026/12/08/young-workers-ai-entry-level-software-jobs-bar-going-up-burning-glass-girls-who-code/).

<img width="760" height="424" alt="Line chart: US developer postings asking for two years of experience or less fell from 19.3% in early 2022 to 14.1% in early 2026, while postings asking for ten years or more rose from 10.7% to 15.9%" src="/images/notes/will-ai-replace-software-engineers/experience-shift.svg" loading="lazy" decoding="async" />

Ads asking for ten or more years of experience now outnumber ads asking for two or less. Payroll data shows the same pressure: a Stanford team found that employment of developers aged 22 to 25 fell [nearly 20% from its late 2022 peak to July 2025](https://bharatchandar.substack.com/p/a-primer-on-canaries-in-the-coal), with no noticeable change for older groups.

AI is probably part of the cause, but not all of it. One of the study's own authors writes that the trend for software developers "is probably not fully explained by AI". Companies also hired too many people in 2021 and 2022, and spent the following years correcting that.

### Layoffs blamed on AI

US employers cited AI for [142,393 job cuts from January to November 2026](https://www.challengergray.com/wp-content/uploads/2026/12/Challenger-Report-November-2026.pdf). That is about 21% of all announced cuts, up 160% from the same period in 2025. The figure covers every kind of job, not only developers, and it records the reason an employer gave. It does not show that AI took over the work.

### Outside the US

India shows the pressure on outsourcing. TCS, the country's largest IT services exporter, [shed more than 23,400 jobs](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/04/17/the-end-of-easy-it-jobs-indias-tech-workforce-faces-ai-challenges) in the year to March 2026. The government think tank NITI Aayog has warned that automation could displace up to two million Indian tech services jobs by 2031. It also says that with the right training, the sector could add around four million.

## Where this is heading

The US Bureau of Labor Statistics expects software developer jobs to [grow 10% from 2025 to 2035](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm), against [3.5% for all jobs](https://www.bls.gov/opub/ted/2026/total-employment-projected-to-grow-3-5-percent-between-2025-and-2035.htm).

<img width="760" height="346" alt="Bar chart of projected US employment change from 2025 to 2035: software developers up 10%, computer and math jobs up 7.3%, QA analysts and testers up 6%, all jobs up 3.5%, office and administrative support down 4%" src="/images/notes/will-ai-replace-software-engineers/job-projections.svg" loading="lazy" decoding="async" />

A ten-year forecast can miss a sudden change in technology, so treat it as a baseline. What decides the outcome is a race between two things: how much more each developer can produce, and how much more software the world wants once it gets cheaper to build. If each developer produces ten times more and demand grows five times, we need half as many developers. If demand grows faster than output, we need more.

Here is how I see the next few years. These are opinions, not findings.

| Scenario | How likely | What it looks like |
|---|---|---|
| The job changes shape | Most likely | Smaller teams that each own more. More time on design, review and operations, less on typing |
| The job shrinks | Plausible | Fewer roles overall, with routine coding and outsourcing hit first |
| The job disappears | Unlikely by 2030 | Agents would have to work reliably without supervision, and someone still has to answer for failures |

There is also a slower risk. Senior engineers start as juniors. If companies stop hiring juniors today, they will have trouble finding seniors later.

## What to do about it

The work most exposed is turning a clear ticket into standard code. The work that holds up better is the part around it: deciding what to build, designing systems, debugging production, handling security, and knowing the business well enough to notice when a correct answer solves the wrong problem.

1. Use agents regularly, so you know what they do well and where they fail.
2. Keep your fundamentals strong enough to catch their mistakes. I wrote about that risk in [Is vibe coding making you a worse programmer?](/blog/is-vibe-coding-making-you-a-worse-programmer/)
3. Get good at reviewing code, because that is where the work is piling up.
4. If you are a junior, build something real, keep it running, and be ready to explain every decision in it.

So, will AI replace software engineers? It is already replacing some of the tasks. The engineer who decides what should exist, and answers for it when it breaks, is still needed.

## What this data cannot tell you

Most of the job numbers are from the US, and I did not find solid data for Indonesia, the rest of Southeast Asia or Europe. Several sources are surveys or come from companies that sell developer tools. The Faros data ends in June 2025, before the strongest agents arrived.

## References

1. Stack Overflow, [Agents on a leash: agentic AI remains mostly monitored at work](https://stackoverflow.blog/2026/05/27/agents-on-a-leash-agentic-ai-remains-mostly-monitored-at-work), 2026.
2. METR, [Time horizons](https://metr.org/time-horizons/) and its [raw data for Time Horizon 1.1](https://metr.org/assets/benchmark_results_1_1.yaml), 2026.
3. METR, [Q4 2026 capability update](https://metr.org/blog/2026-11-20-q4-2026-capability-update/), November 2026.
4. METR, [Uplift update](https://metr.org/blog/2026-02-24-uplift-update/), February 2026.
5. Faros AI, [AI software engineering report](https://www.faros.ai/blog/ai-software-engineering), 2025.
6. DORA, [DORA 2025: Year in review](https://dora.dev/insights/dora-2025-year-in-review/), January 2026.
7. [Trust but Verify? Uncovering the Security Debt of Autonomous Coding Agents](https://arxiv.org/html/2607.12428v1), arXiv, 2026.
8. CNBC, [AI is automating coding. So why are software developer job postings on the rise?](https://www.cnbc.com/2026/10/11/ai-software-developer-jobs.html), October 2026.
9. Fortune, [on the Burning Glass Institute and Girls Who Code study of entry-level software jobs](https://fortune.com/2026/12/08/young-workers-ai-entry-level-software-jobs-bar-going-up-burning-glass-girls-who-code/), December 2026.
10. Bharat Chandar, [A primer on "Canaries in the Coal Mine?"](https://bharatchandar.substack.com/p/a-primer-on-canaries-in-the-coal), August 2025.
11. Challenger, Gray & Christmas, [Job cut announcement report, November 2026](https://www.challengergray.com/wp-content/uploads/2026/12/Challenger-Report-November-2026.pdf) (PDF), December 2026.
12. The Star, [The end of 'easy' IT jobs? India's tech workforce faces AI challenges](https://www.thestar.com.my/aseanplus/aseanplus-news/2026/04/17/the-end-of-easy-it-jobs-indias-tech-workforce-faces-ai-challenges), April 2026.
13. US Bureau of Labor Statistics, [Software developers, quality assurance analysts, and testers](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm), November 2026.
14. US Bureau of Labor Statistics, [Total employment projected to grow 3.5 percent between 2025 and 2035](https://www.bls.gov/opub/ted/2026/total-employment-projected-to-grow-3-5-percent-between-2025-and-2035.htm), September 2026.
