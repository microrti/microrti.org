---
title: "A five-minute tour"
seoTitle: "HLA RTI tutorial: a federation in five minutes | MicroRTI"
weight: 15
description: "A runnable HLA RTI tutorial: start the MicroRTI server, join two chat federates, watch their interactions with microrti-cli, then run the Restaurant demo."
---

# A five-minute tour

This tour shows an HLA 4 federation at work before you write any code. Two chat federates, alice and
bob, talk through the RTI while `microrti-cli` watches what goes past. It ends with a demo that runs the
RTI inside its own process.

## Install the programs

You need four programs: the server `microrti`, the operator tool `microrti-cli`, and the example
federates `chat` and `restaurant`. Install the first two with the installers or archives of
[Install and run the RTI](/docs/start/install/), or with Cargo. The two example federates come from
Cargo only, with Rust 1.88 or later:

```sh
cargo install --locked microrti microrti-cli microrti-examples
```

This one command installs all four programs in the `bin` directory under `CARGO_HOME` (`~/.cargo/bin`
by default). Leave out `microrti microrti-cli` if the installers already put them there. Without Rust,
see [Without Rust](#without-rust): the same chat runs in Python.

> [!NOTE]
> macOS has a program of its own named `chat`, in `/usr/sbin`. If `which chat` does not name the Cargo
> directory, put that directory first in your `PATH`, or run `~/.cargo/bin/chat`.

Open four terminals and start the programs in this order.

## Terminal 1: the RTI

```sh
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170
```

```text
listening on tcp://127.0.0.1:15164
listening on http://127.0.0.1:15170
```

The log follows on the standard error: every connection, join and resign. Listening on `127.0.0.1`
keeps the RTI reachable from your machine only. Port 15164 is the standard Federate Protocol port for
TCP. It is also where `chat` looks for the RTI when you give it no `--rti` option: its default RTI
address is `tcp://localhost:15164`. The second listener is the administration API, which `microrti-cli`
reads. It stays off unless you ask for it, and `http://127.0.0.1:15170` is where `microrti-cli` looks by
default.

## Terminals 2 and 3: alice and bob

```sh
chat --name alice
```

```sh
chat --name bob
```

The first `chat` creates the federation execution `Chat`; the second joins it. Each one announces the
other with `* bob joined` or `* alice joined`.

## Terminal 4: microrti-cli

Ask the RTI who is in the room, then watch what goes past:

```sh
microrti-cli federates list Chat
microrti-cli federation watch Chat
```

```text
HANDLE  NAME   TYPE  HOST       SESSION           REGULATING  CONSTRAINED  JOINED_AT
1       alice  chat  127.0.0.1  d82d9ef0749a9f67  false       false        2026-12-14T17:09:51.086Z
2       bob    chat  127.0.0.1  0639eff7c00343ee  false       false        2026-12-14T17:09:52.109Z
```

`federation watch` keeps running and prints what the federates send. It is not a federate: it reads the
RTI through its administration API, so it never joins `Chat` and does not appear in the list above.

To look at the room in a browser instead, `microrti-cli page` opens the
[administration page](/docs/server/admin-page/) of the RTI.

## Talk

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

## What you just saw, in HLA terms

* `Chat` is a [federation execution](/docs/learn/concepts/#federation-execution). The first `chat`
  created it with the FOM module built into the program, the same file as
  [`crates/microrti-examples/fom/Chat.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Chat.xml)
  in the repository.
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

## Stop everything

Press Ctrl-D in bob's terminal. Bob resigns and prints `* left Chat`, alice sees `* bob left`, and
`federation watch` prints a `delete` line for bob's object instance. Then press Ctrl-D in alice's
terminal. Alice is now the last federate, so she destroys the federation execution on her way out:

```text
* bob left
* left Chat; the room is closed
```

`federation watch` prints a last `delete` line, for alice's instance, and goes on waiting:

```text
delete      object=2 federate=2
delete      object=1 federate=1
```

Press Ctrl-C in its terminal. Last, press Ctrl-C in the RTI's terminal. The end of its log:

```text
2026-12-14T17:09:57.783674Z  INFO microrti::service: federate resigned session=d82d9ef0749a9f67 federation=Chat federate=alice federate_type=chat
2026-12-14T17:09:57.784070Z  INFO microrti::service: federation execution destroyed session=d82d9ef0749a9f67 federation=Chat
2026-12-14T17:09:57.784242Z  INFO microrti::service: federate disconnected session=d82d9ef0749a9f67
2026-12-14T17:09:57.784370Z  INFO microrti_fedpro::server: session ended session=d82d9ef0749a9f67 reason=terminated by the federate
2026-12-14T17:09:57.784401Z  INFO microrti::service: session closed by the federate session=d82d9ef0749a9f67
2026-12-14T17:09:58.843272Z  INFO microrti: shutdown requested signal="SIGINT"
2026-12-14T17:09:58.844103Z  INFO microrti::server: RTI stopped
2026-12-14T17:09:58.844134Z  INFO microrti: microrti stopped sessions=2 calls=41 callbacks=9
```

Two sessions, one per `chat`: `microrti-cli` opened none. If another federate (not a chat) is still
joined when the last chat leaves, `Chat` stays on the RTI. `microrti-cli federations list` shows it, and
`microrti-cli federation destroy Chat --yes` removes it once nobody is joined.

> [!TIP]
> Stop the federates before the RTI. When the RTI disappears, `chat` tries to resume its session for up
> to 600 seconds (the client setting `FED_TIMEOUT_RECONNECT`). Ctrl-C still stops it: if the RTI cannot
> be reached two seconds after the signal, `chat` quits without resigning, with exit status 1.

## Without Rust

The tour needs no Rust if the chat is in Python. The server and `microrti-cli` come from the installers
of [Install and run the RTI](/docs/start/install/), which need no Rust either. The Python client has its
own chat example, `examples/chat.py`, with the same FOM module and conventions as the Rust `chat`, so
the two can sit in the same room. The example is in the
[repository of the Python client](https://github.com/microrti/microrti-python/tree/v0.7.1/examples) and
in its source archive on PyPI, not in the package that pip installs. With CPython 3.11 or later:

```sh
mkdir py-chat
cd py-chat
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install microrti==0.7.1
mkdir fom
curl -fsSLO https://raw.githubusercontent.com/microrti/microrti-python/v0.7.1/examples/chat.py
curl -fsSL -o fom/Chat.xml https://raw.githubusercontent.com/microrti/microrti-python/v0.7.1/examples/fom/Chat.xml
```

On Windows, create and activate the environment as
[Your first federate in Python](/docs/start/first-federate-python/#install-the-package) shows. Start
the RTI as in terminal 1 above. In terminals 2 and 3, from `py-chat`, activate the environment with
`. .venv/bin/activate`, then:

```sh
python chat.py --name alice
```

```sh
python chat.py --name bob
```

Like `chat`, `chat.py` looks for the RTI at `tcp://localhost:15164` and joins the federation execution
`Chat`; `--rti` and `--federation` change them. `microrti-cli` in terminal 4 works as above. In this run,
a script typed alice's and bob's lines, so the lines they typed do not appear. Alice's terminal:

```text
* alice joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* bob joined
<bob> hello alice, lunch at noon?
* bob left
* left Chat; the room is closed
```

Bob's:

```text
* bob joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* alice joined
<alice> hi bob
<alice> yes, see you there
* left Chat
```

And `federation watch`, until both had left:

```text
interaction class=HLAinteractionRoot.Communication federate=1 Message="hi bob" Sender="alice"
interaction class=HLAinteractionRoot.Communication federate=2 Message="hello alice, lunch at noon?" Sender="bob"
interaction class=HLAinteractionRoot.Communication federate=1 Message="yes, see you there" Sender="alice"
delete      object=2 federate=2
delete      object=1 federate=1
```

Ctrl-D leaves, as with `chat`. A Rust `chat` and a Python `chat.py` can share the room: each sees the
other join and hears its lines. The restaurant demo below exists in Rust only.

## One more: the Restaurant sample

The `restaurant` program runs the Restaurant sample FOM of IEEE 1516.2-2025 with a waiter and a guest
federate. Its `demo` command needs no server: it starts an RTI inside its own process and checks that
the guest received exactly what the waiter sent.

```sh
restaurant demo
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

* Write [your first federate in Rust](/docs/start/first-federate-rust/) or
  [in Python](/docs/start/first-federate-python/).
* [The concepts of HLA, one by one](/docs/learn/concepts/): the ideas behind what you just ran.
* [Watch and operate a federation](/docs/server/operate/) with `microrti-cli` and the administration
  API.
* [An RTI inside your process](/docs/clients/embedded/): how the restaurant demo runs without a server.
* [Questions and answers](/docs/evaluate/faq/): HLA versions, platforms, speed, licence.
