---
title: "Getting started"
seoTitle: "HLA RTI tutorial: run your first federation | MicroRTI"
weight: 10
description: "A first HLA 4 federation on your own machine: start the open-source MicroRTI server, join it with two chat federates and watch their traffic."
---

# Getting started

MicroRTI is an open-source implementation of HLA 4, the High Level Architecture for distributed
simulation (IEEE Std 1516-2025, 1516.1-2025 and 1516.2-2025), written in Rust. This section takes you
from nothing to a running federation. It assumes no previous HLA experience. If you come from HLA
Evolved, [Why HLA 4](/docs/learn/why-hla-4/) says what the 2025 edition changes.

## HLA in brief

In HLA, a simulation is split into separate programs called **federates**: a vehicle model, a sensor, a
scenario controller, a data logger. Federates do not talk to each other directly. Each one connects to
the **Run-Time Infrastructure** (RTI) and joins a **federation execution**, one named run of the
simulation. It then declares what it publishes and what it wants to receive. The RTI routes the data
and, when the federates ask for it, keeps their [logical clocks](/docs/learn/time/) in step.

The kinds of data the federates exchange are described in a **FOM** (Federation Object Model), an XML
file shared by the federation; a FOM can be split into several files, the FOM modules.
[The concepts of HLA, one by one](/docs/learn/concepts/) explains each of these ideas, and the
[glossary](/docs/learn/glossary/) has short definitions.

## What MicroRTI gives you

MicroRTI has these parts:

| Part | What it is |
| --- | --- |
| `microrti` | The RTI server, one binary. |
| [Rust client](/docs/clients/rust/) | The crate `microrti-client` on crates.io. |
| [Python client](/docs/clients/python/) | [`microrti` on PyPI](https://pypi.org/project/microrti/), with wheels for Linux, macOS and Windows. |
| [Java client](/docs/clients/java/) | The open-source Pitch FedProClient library, which works with MicroRTI. |
| [C++ client](/docs/clients/cpp/) | The C++ half of the same library. |
| `microrti-cli` | An operator tool for people and AI agents, a client of the server's administration API: list federation executions and their federates, watch the traffic decoded, read the event log, ping the RTI. |

The server and the clients speak the standard HLA Federate Protocol (IEEE 1516.1, clause 12.13), which
the server accepts over TCP, TLS, WebSocket and secure WebSocket. A federate written in Python can
therefore join the same federation execution as one written in Rust or Java.

MicroRTI implements every service of clauses 4 to 10 of IEEE 1516.1-2025 and the Management Object
Model of clause 11. It has not been through a formal conformance test and is not certified; the
[compliance matrix](/docs/reference/compliance/) lists every service and the tests that cover it.

## What you need

* To run the RTI, use a prebuilt binary for macOS, Windows or Linux on x86-64 or ARM64, or build it
  with Rust 1.88 or later.
* To write a federate in Rust: Rust 1.88 or later.
* To write a federate in Python, use CPython 3.11 or later. A source build of the package requires
  Rust 1.88 or later.
* For the five-minute tour below: Git and Rust 1.88 or later.

## The path

1. [Install and run the RTI](/docs/start/install/) with an installer, a release archive or Cargo.
2. Write a first federate, [in Rust](/docs/start/first-federate-rust/) or
   [in Python](/docs/start/first-federate-python/).
3. Read [HLA in plain words](/docs/learn/) for the ideas behind what you ran: federation executions,
   object classes and interactions, ownership, logical time.
4. [Pick a client](/docs/clients/) for your own project.

## See it work in five minutes

Two chat federates, alice and bob, talk through the RTI while `microrti-cli` watches what goes past.
Everything comes from a clone of the repository:

```sh
git clone https://github.com/microrti/microrti
cd microrti
cargo build -p microrti -p microrti-cli -p microrti-examples --bins
```

The build compiles about 185 crates into `target/debug`. On the eight-core laptop used for this page it
took 30 seconds, once Cargo had downloaded the dependencies.

Open four terminals in the `microrti` directory and start the programs in this order.

### Terminal 1: the RTI

```sh
./target/debug/microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170
```

The RTI prints `listening on tcp://127.0.0.1:15164` and `listening on http://127.0.0.1:15170`, then logs
every connection, join and resign. Listening on `127.0.0.1` keeps it reachable from your machine only.
Port 15164 is the standard Federate Protocol port for TCP. It is also where every federate of the
repository looks for the RTI when you give it no `--rti` option: the default RTI address is
`tcp://localhost:15164`. The second listener is the administration API, which `microrti-cli` reads; it
stays off unless you ask for it, and `http://127.0.0.1:15170` is where `microrti-cli` looks by default.

### Terminals 2 and 3: alice and bob

```sh
./target/debug/chat --name alice
```

```sh
./target/debug/chat --name bob
```

The first `chat` creates the federation execution `Chat`; the second joins it. Each one announces the
other with `* bob joined` or `* alice joined`.

### Terminal 4: microrti-cli

Ask the RTI who is in the room, then watch what goes past:

```sh
./target/debug/microrti-cli federates list Chat
./target/debug/microrti-cli federation watch Chat
```

```text
HANDLE  NAME   TYPE  HOST       SESSION           REGULATING  CONSTRAINED  JOINED_AT
1       alice  chat  127.0.0.1  f28fd421441bb8e9  false       false        2026-12-09T23:39:28.089Z
2       bob    chat  127.0.0.1  3f63e7c0fe5c0fbb  false       false        2026-12-09T23:39:29.256Z
```

`federation watch` keeps running and prints what the federates send. It is not a federate: it reads the
RTI through its administration API, so it never joins `Chat` and does not appear in the list above.

To look at the room in a browser instead, `./target/debug/microrti-cli page` opens the
[administration page](/docs/server/admin-page/) of the RTI.

### Talk

Type a line in alice's terminal and press Enter, then answer from bob's. After a short exchange, alice's
terminal looks like this (the lines without a prefix are the ones alice typed):

```text
* alice joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* bob joined
hi bob
<bob> hello alice, lunch at noon?
yes, see you there
```

Bob's:

```text
* bob joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* alice joined
<alice> hi bob
hello alice, lunch at noon?
<alice> yes, see you there
```

And `federation watch`, where `federate=1` is alice and `federate=2` is bob, the handles of the list
above:

```text
interaction class=HLAinteractionRoot.Communication federate=1 Message="hi bob" Sender="alice"
interaction class=HLAinteractionRoot.Communication federate=2 Message="hello alice, lunch at noon?" Sender="bob"
interaction class=HLAinteractionRoot.Communication federate=1 Message="yes, see you there" Sender="alice"
```

### What you just saw, in HLA terms

* `Chat` is a [federation execution](/docs/learn/concepts/#federation-execution). The first `chat`
  created it with the FOM module compiled into the program, the same file as
  `crates/microrti-examples/fom/Chat.xml`.
* Each `chat` is a federate. It registers one
  [object instance](/docs/learn/concepts/#object-classes-and-interaction-classes) of the class
  `Participant`, named after the participant: `alice`, `bob`. `* bob joined` is alice's federate
  discovering bob's instance: the RTI tells it through the
  [callback](/docs/learn/concepts/#ambassadors-and-callbacks) Discover Object Instance (see 6.9). Both
  registrations happened before `federation watch` started, so it does not show them: it prints what is
  sent from the moment it starts. The instances themselves stay on the RTI, and
  `microrti-cli federation objects Chat` lists them.
* Each line you type is sent as an interaction of the class `Communication`, a message that is sent
  once and not kept. It has two parameters, `Sender` and `Message`, both of the data type
  `HLAunicodeString`.
* The RTI delivers parameter and attribute values as bytes and never decodes them. `microrti-cli` can
  print them as text because the server decodes them for the administration API, with the data types of
  the FOM of `Chat`.

### Stop everything

Press Ctrl-D in bob's terminal: bob resigns, alice sees `* bob left` and `federation watch` prints a
`delete` line for bob's object instance. Then press Ctrl-D in alice's terminal. Alice is now the last
federate, so she destroys the federation execution on her way out:

```text
* bob left
* left Chat; the room is closed
```

`federation watch` prints a last `delete` line, for alice's instance, and goes on waiting: press Ctrl-C
in its terminal. Last, press Ctrl-C in the RTI's terminal. The end of its log:

```text
2026-12-09T23:39:39.936265Z  INFO microrti::service: federate resigned session=f28fd421441bb8e9 federation=Chat federate=alice federate_type=chat
2026-12-09T23:39:39.936833Z  INFO microrti::service: federation execution destroyed session=f28fd421441bb8e9 federation=Chat
2026-12-09T23:39:39.937038Z  INFO microrti::service: federate disconnected session=f28fd421441bb8e9
2026-12-09T23:39:39.937226Z  INFO microrti_fedpro::server: session ended session=f28fd421441bb8e9 reason=terminated by the federate
2026-12-09T23:39:39.937288Z  INFO microrti::service: session closed by the federate session=f28fd421441bb8e9
2026-12-09T23:39:42.267902Z  INFO microrti: shutdown requested signal="SIGINT"
2026-12-09T23:39:42.268484Z  INFO microrti::server: RTI stopped
2026-12-09T23:39:42.268529Z  INFO microrti: microrti stopped sessions=2 calls=41 callbacks=9
```

Two sessions, one per `chat`: `microrti-cli` opened none. If a federate is still joined when the last
`chat` leaves, `Chat` stays on the RTI. `./target/debug/microrti-cli federations list` shows it, and
`./target/debug/microrti-cli federation destroy Chat --yes` removes it once nobody is joined.

> [!TIP]
> Stop the federates before the RTI. When the RTI disappears, `chat` tries to resume its session for up
> to 600 seconds (the client setting `FED_TIMEOUT_RECONNECT`). Ctrl-C still stops it: if the RTI cannot
> be reached two seconds after the signal, `chat` quits without resigning, with exit status 1.

### One more: the Restaurant sample

The `restaurant` program runs the Restaurant sample FOM of IEEE 1516.2-2025 with a waiter and a guest
federate. Its `demo` command needs no server: it starts an RTI inside its own process and checks that
the guest received exactly what the waiter sent.

```sh
./target/debug/restaurant demo
```

```text
demo: 3 s on an RTI inside this process, one round every 100 ms
[Guest] joined federation execution Restaurant and subscribed
[Waiter] joined federation execution Restaurant
[Waiter] ready: 4 object instances registered
[Waiter] left after 31 rounds: 124 updates and 124 interactions sent
[Guest] left: 4 object instances discovered, 4 removed, 124 reflects, 124 interactions
demo: the waiter did 31 rounds: 4 object instances, 124 updates, 124 interactions
demo: the guest saw 4 object instances discovered, 4 removed, 124 reflects, 124 interactions
demo: PASS: the guest saw everything the waiter sent, once, with the values sent
```

The number of rounds changes a little from one run to the next. The last line gives the result of the
check.

## Next steps

* [Install and run the RTI](/docs/start/install/) on a server or on your own machine.
* Write [your first federate in Rust](/docs/start/first-federate-rust/) or
  [in Python](/docs/start/first-federate-python/).
* [Watch and operate a federation](/docs/server/operate/) with `microrti-cli` and the administration
  API.
* [An RTI inside your process](/docs/clients/embedded/): how the restaurant demo runs without a server.
* [Questions and answers](/docs/evaluate/faq/): HLA versions, platforms, speed, licence.
