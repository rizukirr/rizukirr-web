---
title: "One neuron from scratch in Mojo"
date: 2026-12-29T16:10:22Z
tag: [autograd, ml, mojo, math]
summary: "Start building an autograd engine from scratch using only math and Mojo. Build a single neuron step by step, derive the sigmoid from plain arithmetic, and see why learning needs a smooth activation."
part: 1
draft: false
---

Modern machine learning frameworks make training a neural network look like magic. You call `.backward()` and every weight updates on its own. I wanted to understand what actually happens underneath, so I started a learning journey to build an autograd engine from scratch using only math and a programming language, with no ML libraries.

I am writing the code in Mojo (1.3.0, using only its standard library), and I am documenting the journey one small step at a time. You do not need any machine learning background to follow along. If you know variables, lists, functions, and basic arithmetic, you have everything you need.

<img width="1344" height="756" alt="Cozy Autograd Night Study" src="/images/notes/autograd/cozy-autograd-night-study.jpg" />

## Where this series is going

Every part in this series builds directly on the one before it:

| Stage | What we build |
|---|---|
| Part 1: The network makes a guess | One neuron, then layers of neurons running forward propagation on XOR |
| Part 2: The network learns by hand | Loss, derivatives, gradient descent, the chain rule, and hand-worked backpropagation |
| Part 3: The code does the math | A scalar autograd engine, then a matrix autograd engine training a real 2D classifier |

In this first post, we build the smallest piece of the whole system: a single neuron function that takes any number of inputs and returns a probability-like score between `0` and `1`. Open a shell in your project folder once with `pixi shell`. After that, you can run every file in this series directly with `mojo <name>.mojo`.

## One input, one weight

Imagine a tiny classifier that predicts whether a student will pass an exam (`1` for pass, `0` for fail), starting from a single feature: hours studied.

Two rules govern this tiny neuron:

1. The weight decides how strongly the feature counts.
2. The bias shifts the score no matter what the feature value is.

Say a student studied `3.0` hours (`x = 3.0`). We give each hour studied a weight of `2.0` (`w = 2.0`), so every hour adds 2 points to the score. We also add a bias of `-1.0` (`b = -1.0`), meaning a student who did not study starts slightly below the pass line.

As a formula, this is `score = w * x + b`. In math, this shape (`multiply, then shift`, just like `y = m * x + c` from algebra) is called a **linear function** (or **affine transformation**). Once we add more inputs in the next section, the multiply-and-add part (`w · x`) becomes the **dot product**, and adding `b` gives the **weighted sum**. Read the calculation from left to right. Each arrow passes a number into the next step:

```text
score = w * x + b
      = 2.0 * 3.0 + (-1.0)
      = 5.0

x = 3.0  -->  [ * w (2.0) ]  -->  6.0  -->  [ + b (-1.0) ]  -->  5.0 = score
```

The picture to keep in your head is multiply, then shift.

Create a file called `ch1_neuron.mojo` and start with the bare arithmetic:

```mojo
def main():
    # input times weight, then add the bias: multiply, then shift
    print(3.0 * 2.0 + (-1.0))
```

Inside your `pixi shell`, run `mojo ch1_neuron.mojo`, and it prints `5.0`. Mojo runs `*` before `+` just like ordinary math, so the bias is added only after the weight scales the input.

That one line works, yet nothing in it tells you which number is the weight. Later, learning will mean changing `w` and `b` while `x` stays put. Give each number a name:

```mojo
def main():
    # one input feature: hours studied
    var x = 3.0
    # weight: how much each hour studied counts, learning will change it
    var w = 2.0
    # bias: shifts the score even when x is 0, learning will change it too
    var b = -1.0

    # multiply first, then shift
    print(w * x + b)
```

Notice what happens if `x = 0.0`: the multiply gives `0.0`, and only the bias remains, printing `-1.0`. The weight has no effect when the input is zero, while the bias always does.

## Several inputs and the weighted sum

Real neural networks rarely look at a single feature. Hours studied alone misses other signals, and the XOR problem we want to solve later needs two inputs.

When a neuron takes multiple inputs, two rules hold:

1. Every input has its own weight.
2. The whole neuron still has only one bias.

Let us add a second feature, missed classes (`x2 = 4.0`), with a negative weight (`w2 = -0.5`) so missing classes pulls the score down:

```mojo
def main():
    # feature 1: hours studied, a positive weight raises the score
    var x1 = 3.0
    var w1 = 2.0
    # feature 2: missed classes, a negative weight lowers the score
    var x2 = 4.0
    var w2 = -0.5
    # one bias for the whole neuron, not one per input
    var b = -1.0

    # each input meets only its own weight, then everything is added
    print(w1 * x1 + w2 * x2 + b)
```

Run `mojo ch1_neuron.mojo` and you get `3.0`. Each feature travels along its own row until everything meets at the sum:

```text
study   3.0 --> *  2.0 -->  6.0 --+
                                  |--> add --> 3.0
missed  4.0 --> * -0.5 --> -2.0 --+
                                  |
bias                       -1.0 --+
```

This combined number (`6.0 + (-2.0) + (-1.0) = 3.0`) is called the **weighted sum**.

<img width="960" height="440" alt="3Blue1Brown style diagram of a single neuron computing the weighted sum and sigmoid activation" src="/images/notes/autograd/neuron-weighted-sum.svg" loading="lazy" decoding="async" />

Writing separate variables like `x1`, `x2`, `w1`, and `w2` does not scale. Ten features would need twenty variables. Instead, put the inputs in one list and the weights in another, matched by position:

```text
position      0        1
            study    missed
x         [  3.0  ,   4.0 ]
              *        *
w         [  2.0  ,  -0.5 ]
              |        |
             6.0  +  -2.0  +  b (-1.0)  =  3.0
```

Once the pairs live in lists, a `for` loop can walk through any number of inputs and accumulate a running total:

```mojo
def main():
    # all input features in one list: hours studied, then missed classes
    var x = [3.0, 4.0]
    # weights in the same order, so w[0] belongs to x[0]
    var w = [2.0, -0.5]
    # one bias for the whole neuron
    var b = -1.0

    # start at 0.0 because no pair has been added yet
    var total = 0.0
    # len(x) sets the number of rounds, so more inputs need no new code
    for i in range(len(x)):
        # the same i in both lists keeps each input with its own weight
        total += w[i] * x[i]
        print("after input", i, "total =", total)

    # outside the loop, so the bias is added once and not once per input
    total += b
    print(total)
```

Running this shows the total growing one pair at a time:

| Step | What gets added | Running total |
|---|---|---:|
| start | nothing yet | `0.0` |
| `i = 0` | `2.0 * 3.0 = 6.0` | `6.0` |
| `i = 1` | `-0.5 * 4.0 = -2.0` | `4.0` |
| bias | `-1.0` | `3.0` |

Notice the indentation on `total += b`. If that line sat inside the loop, the bias would be added once per input instead of once per neuron, giving `2.0` instead of `3.0`.

You can test the "any number of inputs" claim by adding a third feature, say practice tests completed (`1.0`) with weight `1.5`, by changing only the two lists to `[3.0, 4.0, 1.0]` and `[2.0, -0.5, 1.5]`. The loop runs one extra round (`+ 1.5`), and the final total becomes `4.5` without touching a single line of logic.

## Activation, and why a step function blocks learning

Our weighted sum works for any number of inputs, yet it can produce any number at all, like `3.0` or `-250.0`. If we want a clean prediction between `0` (fail) and `1` (pass), we pass the weighted sum through an **activation function**.

The simplest activation is a **step function**: output `1.0` if `total > 0.0`, otherwise `0.0`.

```mojo
def main():
    var x = [3.0, 4.0]
    var w = [2.0, -0.5]
    var b = -1.0

    var total = 0.0
    for i in range(len(x)):
        total += w[i] * x[i]
    total += b

    # start from "fail", and switch to "pass" only for a positive total
    var output = 0.0
    if total > 0.0:
        output = 1.0

    print("total =", total)
    print("output =", output)
```

This prints `total = 3.0` and `output = 1.0`.

Now try a small experiment: change the study weight from `2.0` to `2.5` (`var w = [2.5, -0.5]`) and run `mojo ch1_neuron.mojo` again.

```text
total = 4.5
output = 1.0
```

Look closely at what moved and what stayed still. When I first tried this, I mixed up `total` and `output` in my head. Think of a real exam with a pass mark of `50`:

```text
score 70  -->  above 50?  -->  PASS
score 90  -->  above 50?  -->  PASS
```

A neuron works in the same two stages: `total` is the raw score, and `output` is the final prediction. Raising the study weight from `2.0` to `2.5` raised the raw score (`total`) from `3.0` to `4.5`. The step activation only asks whether the score is above `0`, so the prediction (`output`) stayed `1.0`. It behaves like a light switch: once it is on, pressing harder does not make the room brighter.

```text
output
  1 |            +---o---o----
    |            |  3.0 4.5
  0 | -----------+
    +------------+-----------> total
                 0
```

This flat line is a huge problem for learning. Later, our network will nudge a weight slightly and check whether the output moved closer to the right answer. With a step function, the output barely ever moves, so the network gets no feedback at all.

<img width="960" height="460" alt="3Blue1Brown style comparison of step activation versus sigmoid activation when nudging a weight" src="/images/notes/autograd/step-vs-sigmoid.svg" loading="lazy" decoding="async" />

## Deriving the sigmoid from first principles

To fix that, we replace the step with a **sigmoid**:

```text
output = 1 / (1 + exp(-total))
```

When you see that formula for the first time, it looks pulled out of thin air. During my session, I asked to build it from plain arithmetic instead. It turns out to be three simple ideas: **evidence, votes, share**.

1. The weighted sum collects evidence. In our exam classifier, `total = 3.0` leans pass, while `-3.0` leans fail.
2. We need an answer between `0` and `1`. A share of votes always lands between `0` and `1`, as long as both vote counts are positive: `share of yes = yes / (yes + no)`. For example, 3 votes for yes and 1 for no gives `3 / 4 = 0.75`.
3. Our `total` can be negative, so it cannot be a vote count directly. Repeated multiplication fixes that. Start at `1`, multiply by `2` for each step up, and divide by `2` for each step down:

| `total` | `-2` | `-1` | `0` | `1` | `2` | `3` |
|---|---:|---:|---:|---:|---:|---:|
| votes | `0.25` | `0.5` | `1` | `2` | `4` | `8` |

The votes stay strictly positive and grow smoothly as `total` grows. The function `exp(total)` does the exact same thing, except it multiplies by `e` (about `2.718`) instead of `2`. Multiplying by `2` would also give a valid curve, and we use `e` because its slope turns out to be remarkably clean when we reach derivatives in Chapter 4.

Now give "yes" `exp(total)` votes and give "no" `1` vote:

```text
output = exp(total) / (exp(total) + 1)
```

Divide the top and bottom by `exp(total)`. A fraction does not change when you divide top and bottom by the same number, and `1 / exp(total)` is the same as `exp(-total)`:

```text
output = 1 / (1 + exp(-total))
```

<img width="960" height="420" alt="3Blue1Brown style visual derivation of the sigmoid function from evidence to positive votes to share of yes" src="/images/notes/autograd/sigmoid-from-votes.svg" loading="lazy" decoding="async" />

Here is what that ramp looks like across different totals:

| `total` | `exp(-total)` | `1 + exp(-total)` | `output` | Meaning |
|---:|---:|---:|---:|---|
| `-3.0` | `20.09` | `21.09` | `0.05` | close to no |
| `0.0` | `1.00` | `2.00` | `0.50` | undecided tie |
| `3.0` | `0.05` | `1.05` | `0.95` | close to yes |
| `4.5` | `0.01` | `1.01` | `0.99` | closer to yes |

Swap the step lines in `ch1_neuron.mojo` for `exp` from `std.math`:

```mojo
from std.math import exp


def main():
    var x = [3.0, 4.0]
    var w = [2.0, -0.5]
    var b = -1.0

    var total = 0.0
    for i in range(len(x)):
        total += w[i] * x[i]
    total += b

    # sigmoid: yes's share of the votes, always between 0 and 1
    var output = 1.0 / (1.0 + exp(-total))

    print("total =", total)
    print("output =", output)
```

Now repeat the study weight test (`w = [2.5, -0.5]`):

```text
total = 4.5
output = 0.9890130573694068
```

This time both numbers moved. As `total` climbed from `3.0` to `4.5`, `output` climbed from `0.953` to `0.989`. Now a learning algorithm can tell that increasing the weight nudged the answer closer to `1`.

## Putting the neuron in reusable functions

Right now our neuron lives inside `main`, so we can only score one student at a time. To build a network in the next part, we need two clean functions: `sigmoid` and `neuron`.

The weighted sum part (multiplying matching positions and adding them up) has a standard math name: the **dot product**, written `w · x`. So the whole neuron is one compact formula:

```text
output = sigmoid(w · x + b)
```

One Mojo 1.3.0 detail came up here: writing `var x = [3.0, 4.0]` creates a fixed-size `Array`, while a function that accepts `List[Float64]` wants a `List`. Adding the type annotation `var x: List[Float64] = [3.0, 4.0]` lets `neuron` accept a list of any length.

Here is the complete `ch1_neuron.mojo`:

```mojo
# exp(z) means e to the power z, with e about 2.718
from std.math import exp


# its own function, because every neuron in a network will need it
def sigmoid(total: Float64) -> Float64:
    # yes's share of the votes, always between 0 and 1
    return 1.0 / (1.0 + exp(-total))


# x and w are Lists, so the same code works for any number of inputs
def neuron(x: List[Float64], w: List[Float64], b: Float64) -> Float64:
    # collect the evidence, one input-weight pair per round
    var total = 0.0
    for i in range(len(x)):
        total += w[i] * x[i]
    # outside the loop, so the bias is added only once
    total += b
    # hand back the share, because the caller needs an answer, not a sum
    return sigmoid(total)


def main():
    # one neuron: its weights and bias stay the same for every example
    var w: List[Float64] = [2.0, -0.5]
    var b = -1.0

    # two students, each with [hours studied, missed classes]
    var prepared: List[Float64] = [3.0, 4.0]
    var unprepared: List[Float64] = [0.0, 6.0]

    # same neuron, different inputs, so only the first argument changes
    print("prepared =", neuron(prepared, w, b))
    print("unprepared =", neuron(unprepared, w, b))
```

Run `mojo ch1_neuron.mojo` and you should see:

```text
prepared = 0.9525741268224334
unprepared = 0.01798620996209156
```

A real bug I hit while typing this taught me a handy sanity check. I accidentally wrote a minus sign inside `sigmoid`: `1.0 / (1.0 - exp(-total))`. My program printed `1.0112337927024855`, which looks close enough to `0.989` to miss if you glance quickly. Because a sigmoid represents a share of votes, it can never exceed `1.0` or drop below `0.0`. Checking `sigmoid(0.0)` catches that sign mistake right away: the right formula returns `0.5`, while the minus version divides by zero.

## What comes next

You now have the full pipeline of a single neuron in Mojo:

```text
inputs --> w · x + b --> total --> sigmoid --> output (between 0 and 1)
```

In Part 2, we connect several of these neurons into layers so that the output of one becomes the input of another, and we run forward propagation on the four XOR inputs.

---

Thanks for reading. If you found this useful, share it with someone who wants to learn how neural networks work under the hood. Questions, corrections, or feedback are always welcome: reach me by [email](mailto:rizkirakasiwi09@gmail.com), on [GitHub](https://github.com/rizukirr), or on [LinkedIn](https://www.linkedin.com/in/rizki-rakasiwi-87029118a).
