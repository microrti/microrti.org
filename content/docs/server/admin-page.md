---
aliases: ["/docs/guides/admin-page/"]
title: "The administration page"
seoTitle: "HLA federation monitor in your browser | MicroRTI"
weight: 30
description: "Open the administration page of the MicroRTI HLA 4 RTI in a browser: see who holds logical time back, which federate is slow or lost, and trace its calls."
---

# The administration page

The `microrti` server has a page for your browser. It shows the HLA federation executions that run on the
RTI, says which federate holds the others back, is slow or has crashed, and traces the calls of a federate
you are debugging. It is part of the server: there is nothing to install.

## Open it

Start the RTI with its administration API:

```sh
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170
```

In another terminal, open the page:

```sh
microrti-cli page
```

Your browser opens it, already signed in. You stay signed in until you close the tab, until the RTI stops
or for 12 hours, whichever comes first; then run the command again.

Like `microrti-cli`, the page is a client of the administration API and not a federate, so it cannot slow a
federation down.

## Run a federation

The menu at the top has the federation executions. The screen of each one starts with a sentence that says
how it is doing. Here `Cranes` has stopped asking for time, in a harbour simulation of six federates:

{{< screenshot name="held-back" alt="The screen of the federation execution Harbour says: held back by Cranes, for 42 s. A chart puts the six federates on one axis of logical time, with the time each one asked for and the lowest GALT." >}}

The chart has one line for each federate. The disc is its logical time and the ring is the time it asked
for. The grey area starts at the lowest [GALT](/docs/learn/time/#galt-and-lits-in-plain-words) and is out of
reach until `Cranes` moves.

| Question | Where to look |
| --- | --- |
| Who holds the others back, and since when? | The sentence at the top, and the chart. |
| What is everyone waiting for? | The sentence at the top: it names the federates that have not achieved a [synchronization point](/docs/learn/concepts/#synchronization-points), or have not finished a save or a restore. |
| Which federate is slow? | Load, below the chart: calls and callbacks per second, callbacks waiting, and the time each federate takes to answer one. |
| Which one crashed? | The sentence at the top, with the cause. The whole list is under "Details of the federation execution". |
| Why can a federate not join? | "A federate cannot join?", on the Overview. |

You do not have to watch. In the menu at the top right, under your role, turn on "Notify me of trouble".
While the tab is in the background, the browser then tells you that a federate is lost, that a save or a
restore failed, or that logical time has been held back for more than 30 seconds.

An administrator can also act from the page: resign a federate, end its session, destroy a federation
execution, stop the RTI. The page says who is affected and asks before it does anything.

## Debug a federate

Click the name of a federate. Its screen has the exceptions that its calls raised, most of them with advice
and a link to what explains them:

{{< screenshot name="federate" alt="The screen of the federate Vessels: its logical time, four exceptions with their cause and advice, and its load in calls and callbacks per second." >}}

The other tabs show what it publishes and subscribes, the object instances it knows, and its trace. The
trace lists every call the federate makes and every callback it receives, with the values decoded by the
FOM:

{{< screenshot name="trace" alt="The trace of the federate Vessels: calls and callbacks, newest first, with the time of each, the object instance, the decoded values and how long the RTI took." >}}

"Start the trace" begins with the next call. That is too late for a federate that fails as it starts.
The button next to it, "Trace Vessels each time it joins", has the RTI trace the federate from its Join
Federation Execution on, whenever you start it again. For a federate that has never joined, use "Trace
federates as they join", under "Details of the federation execution", or
[`microrti-cli trace-rules`](/docs/server/operate/#trace-a-federate-from-its-first-call-trace-rules).

In the screen of the federation execution, "Objects and values" has the last value of each attribute and
who owns it, "Traffic" what the federates send as they send it, and "FOM" the merged FOM.

## From another machine

With `--print`, `microrti-cli` writes the address of the page instead of opening it. Over SSH, log in to the
machine of the RTI, as the user who runs it, with the port 15170 forwarded, and run the command there:

```sh
ssh -L 15170:127.0.0.1:15170 rti.example.org
# then, on rti.example.org:
microrti-cli page --print
```

Paste the address in the browser of your own machine. It works once, and for one minute. Keep the SSH
session open: the page goes through it.

Without SSH, the API has to be open to other machines, with HTTPS and
[tokens of your own](/docs/server/security/#tokens-of-your-own). Then run the command on your machine, with
one of the tokens:

```sh
microrti-cli --rti https://rti.example.org:15170 --token-file reader.token page
```

Your browser must trust the certificate of the RTI. With an
[authority of your own](/docs/server/security/#make-a-certificate), add its `ca.pem` to the trust store of
your machine. `microrti-cli` uses that store too, unless you give it `--tls-trust-anchors ca.pem`.

## Administrator or reader

The page may do what the token of `microrti-cli` may do. The token the RTI generates for you is an admin
token. With a reader token, the page shows everything and the buttons that act are disabled. The top right
corner says which one you are, and lets you sign out.

## Turn it off

The page comes with the administration API. To keep the API without the page, add `page = false` to the RID:

```toml
[admin]
listen = "127.0.0.1:15170"
page = false
```

## Next steps

* [Watch and operate a federation](/docs/server/operate/): the same from a terminal, with `microrti-cli`.
* [Protect the administration API](/docs/server/security/#protect-the-administration-api): tokens and HTTPS.
* [Logical time, explained](/docs/learn/time/): lookahead, GALT, and why one federate can hold the others.
