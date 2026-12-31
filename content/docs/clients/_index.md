---
title: "Federate clients"
seoTitle: "HLA 4 client libraries: Rust, Python, Java, C++ | MicroRTI"
weight: 30
description: "Which client to use for an HLA 4 federate on MicroRTI: Rust, Python, Java or C++ over the standard Federate Protocol, and how to get each of them today."
---

# Federate clients

An HLA federate needs a client to talk to the RTI. Up to HLA Evolved, the client came with the RTI and
spoke whatever protocol its makers chose. [HLA 4 adds a standard one](/docs/learn/why-hla-4/), the
Federate Protocol of IEEE 1516.1-2025 (clause 12.13), carried over TCP, TLS, WebSocket or secure WebSocket. The `microrti`
server speaks it, so any client that implements it can join a federation on MicroRTI, whatever
language it is written in. [The HLA Federate Protocol](/docs/learn/federate-protocol/) explains how it works.
MicroRTI has a client for each of four languages: Rust, Python, Java and C++.

## The clients

| Language | Client | How to get it today | Transports | Status | Page |
| --- | --- | --- | --- | --- | --- |
| Rust | `microrti-client` 0.8, part of MicroRTI | [crates.io](https://crates.io/crates/microrti-client) | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process (cargo feature `embedded`) | Developed and tested with the RTI, in the same repository | [Rust client](/docs/clients/rust/) |
| Python | `microrti` 0.7, part of MicroRTI, built on the Rust client | [PyPI](https://pypi.org/project/microrti/), with wheels for Linux, macOS and Windows and a source distribution, for CPython 3.11 or later | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process | Separate repository ([microrti-python](https://github.com/microrti/microrti-python)), built on the published Rust crates | [Python client](/docs/clients/python/) |
| Java | `org.microrti:microrti` 0.1, part of MicroRTI, the standard HLA 4 Java API `hla.rti1516_2025` on the Rust client | [Maven Central](https://central.sonatype.com/artifact/org.microrti/microrti), one jar for Linux, macOS and Windows, for Java 11 or later | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process | Separate repository ([microrti-java](https://github.com/microrti/microrti-java)), built on the published Rust crates; passes the repository's Java interoperability scenarios on the four transports | [Java client](/docs/clients/java/) |
| C++ | `microrti-cpp` 0.2, part of MicroRTI, the standard HLA 4 C++ API `rti1516_2025` on the Rust client | [GitHub releases](https://github.com/microrti/microrti-cpp/releases), one archive for each of eight platforms of Linux, macOS and Windows, or from source with CMake; for C++14 or later | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process | Separate repository ([microrti-cpp](https://github.com/microrti/microrti-cpp)), built on the published Rust crates; passes the repository's C++ interoperability scenarios on the four transports | [C++ client](/docs/clients/cpp/) |

[An RTI inside your process](/docs/clients/embedded/) is not a client of its own: it is the feature of
the four clients that runs the RTI in the federate's process, with no server. Its page shows them all; the
[Java client](/docs/clients/java/#an-rti-inside-your-process) and
[C++ client](/docs/clients/cpp/#an-rti-inside-your-process) pages have more on theirs.

Clients of another origin can join too. The interoperability scenarios of a third-party one, the open-source
Pitch FedProClient, are in the repository:
[`interop/pitch-fedpro`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro/README.md)
for its Java variant and
[`interop/pitch-fedpro-cpp`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/README.md)
for C++. Their READMEs list what each run covers and what it leaves out. A GitHub workflow of the
repository, `interop.yml`, runs both on Ubuntu 24.04 against a server built from the same commit: Java on
the four transports, C++ over TCP, each with one federate and then with two. It also runs the Java
scenario with the [Java client](/docs/clients/java/) of MicroRTI, its latest release on Maven Central, on
the four transports and once more over TLS with the certificate of the server checked.
[Its runs](https://github.com/microrti/microrti/actions/workflows/interop.yml) show when it last ran and
with what result.

## Several languages in one federation

The RTI only sees Federate Protocol sessions and cannot tell which language a federate is written in,
so federates written in different languages can share one federation execution. In this run, four
federates sat in the same chat room on one `microrti` 0.7.2: the `chat` example of the repository
(Rust, named `rust`, over WebSocket), `examples/chat.py` of the Python client (`python`, over TCP),
`examples/chat/Chat.java` of the Java client (`java`, over WebSocket) and the federate of the
[C++ client](/docs/clients/cpp/) page (`cpp`, over TCP). The Python federate ran on version 0.6.1 of
its package and the Java one on the 0.1.1 jar of Maven Central. The C++ federate says hello when it
joins; the three others typed one line each, in the order Python, Java, Rust, then left in the same order.

What the Rust federate printed:

```text
* rust joined Chat at ws://127.0.0.1:53005; type a line to say it, end the input (Ctrl-D) to leave
* python joined
* java joined
<cpp> hello from C++
<python> hello from Python
<java> hello from Java
* python left
* java left
* left Chat; the room is closed
```

The Python federate:

```text
* python joined Chat at tcp://127.0.0.1:53004; type a line to say it, end the input (Ctrl-D) to leave
* rust joined
* java joined
<cpp> hello from C++
<java> hello from Java
<rust> hello from Rust
* left Chat
```

The Java federate:

```text
* java joined Chat at ws://127.0.0.1:53005; type a line to say it, end the input to leave
* rust joined
* python joined
<cpp> hello from C++
<python> hello from Python
<rust> hello from Rust
* python left
* left Chat
```

The C++ federate:

```text
joined Chat as cpp
<python> hello from Python
<java> hello from Java
<rust> hello from Rust
left; others are still in the room
```

The C++ federate registers no object instance, so the others do not announce it. Each federate hears the
lines said after it subscribed, and nobody hears their own. The repository has a script for a stricter
version of this check with the C++ client:
[`interop/pitch-fedpro-cpp/tools/with_chat.sh`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/tools/with_chat.sh)
puts the C++ client and the `chat` example in one federation execution, each side creating it in turn,
and checks that each side sees the other join and hears its line.
[`NOTES.md`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/NOTES.md) in the
same directory records both orders passing, and two copies of the chat sample shipped with FedProClient
talking with the `chat` example.

## Which one to use

Take the client of your language. All four are maintained with the RTI, reach it over all four transports,
and can run an RTI inside your process for tests and notebooks (see
[An RTI inside your process](/docs/clients/embedded/)). The Rust and Python APIs follow the services of
IEEE 1516.1-2025 one for one, but they are not the standard APIs. The Java and C++ clients are the standard
HLA 4 APIs, so code written against them needs no change: the only part specific to MicroRTI is the RTI
address you give to Connect. For federates written against the HLA Evolved APIs, see [Coming from HLA Evolved](/docs/start/from-hla-evolved/).

For a web page there is no client yet. The `microrti` server already listens on WebSocket and secure
WebSocket, the transports a browser can open ([listeners](/docs/server/configure/#listeners)).

## Next steps

* [Your first federate in Rust](/docs/start/first-federate-rust/) or
  [in Python](/docs/start/first-federate-python/): a first working federate, step by step.
* [Rust client](/docs/clients/rust/), [Python client](/docs/clients/python/),
  [Java client](/docs/clients/java/) and [C++ client](/docs/clients/cpp/): the page of your language.
* [An RTI inside your process](/docs/clients/embedded/): tests, notebooks and single-process simulations.
* [Coming from HLA Evolved](/docs/start/from-hla-evolved/): federates written against the 2010 APIs.
* [Install and run the RTI](/docs/start/install/): the server your federates connect to.
