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
language it is written in. [The HLA Federate Protocol](/docs/learn/federate-protocol/) explains how it works. That is why there are several clients: two that belong to MicroRTI, for Rust
and Python, and a third-party one for the standard Java and C++ APIs.

## The clients

| Language | Client | How to get it today | Transports | Status | Page |
| --- | --- | --- | --- | --- | --- |
| Rust | `microrti-client` 0.7, part of MicroRTI | [crates.io](https://crates.io/crates/microrti-client) | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process (cargo feature `embedded`) | Developed and tested with the RTI, in the same repository | [Rust client](/docs/clients/rust/) |
| Python | `microrti` 0.5, part of MicroRTI, built on the Rust client | [PyPI](https://pypi.org/project/microrti/), with wheels for Linux, macOS and Windows and a source distribution, for CPython 3.11 or later | TCP, TLS, WebSocket, secure WebSocket; an RTI inside your process | Separate repository ([microrti-python](https://github.com/microrti/microrti-python)), built on the published Rust crates | [Python client](/docs/clients/python/) |
| Java | Pitch FedProClient (open source, Apache-2.0), standard HLA 4 Java API `hla.rti1516_2025` | Maven Central (`se.pitch.oss.fedpro:fedpro-client:2.1.0`), or tag v2.1.1 built from GitHub | TCP, TLS, WebSocket, secure WebSocket | Third party; v2.1.1 passes the repository's interoperability scenarios on all four transports | [Java client](/docs/clients/java/) |
| C++ | Pitch FedProClient, standard HLA 4 C++ API `rti1516_2025` | Tag v2.1.1 built from GitHub with CMake and protobuf 3.21 | TCP only | Third party; v2.1.1 passes the repository's interoperability scenarios over TCP, by hand on macOS and in a GitHub workflow on Ubuntu 24.04 | [C++ client](/docs/clients/cpp/) |

[An RTI inside your process](/docs/clients/embedded/) is not a client of its own: it is the feature of
the Rust and Python clients that runs the RTI in the federate's process, with no server. Its page shows
both.

The interoperability scenarios are in the repository:
[`interop/pitch-fedpro`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro/README.md)
for Java and
[`interop/pitch-fedpro-cpp`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/README.md)
for C++. Their READMEs list what each run covers and what it leaves out. A GitHub workflow of the
repository, `interop.yml`, runs both on Ubuntu 24.04 against a server built from the same commit: Java on
the four transports, C++ over TCP, each with one federate and then with two.
[Its runs](https://github.com/microrti/microrti/actions/workflows/interop.yml) show when it last ran and
with what result.

## Several languages in one federation

The RTI only sees Federate Protocol sessions and cannot tell which language a federate is written in,
so federates written in different languages can share one federation execution. In this run, three
federates sat in the same chat room on one `microrti`. They were the `chat` example of the repository (Rust,
named `rust`), the federate of the [Java client](/docs/clients/java/) page (named `java`) and the
federate of the [C++ client](/docs/clients/cpp/) page (named `cpp`). The Java and C++ federates say hello when they join;
`hello from Rust` was typed into the `chat` example after both had spoken.

What the Rust federate printed:

```text
* rust joined Chat at tcp://127.0.0.1:63673; type a line to say it, end the input (Ctrl-D) to leave
<java> hello from Java
<cpp> hello from C++
* left Chat; the room is closed
```

What the Java federate printed:

```text
joined Chat as java
<cpp> hello from C++
<rust> hello from Rust
left; others are still in the room
```

What the C++ federate printed:

```text
joined Chat as cpp
<rust> hello from Rust
left; others are still in the room
```

Each federate hears the lines said after it subscribed, and nobody hears their own. The repository has a
script for a stricter version of this check:
[`interop/pitch-fedpro-cpp/tools/with_chat.sh`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/tools/with_chat.sh)
puts the C++ client and the `chat` example in one federation execution, each side creating it in turn,
and checks that each side sees the other join and hears its line.
[`NOTES.md`](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/NOTES.md) in the
same directory records both orders passing, and two copies of the chat sample shipped with FedProClient
talking with the `chat` example.

## Which one to use

For a new federate, start with Rust or Python. Both are maintained with the RTI, reach it over all four
transports, and can run an RTI inside your process for tests and notebooks (see
[An RTI inside your process](/docs/clients/embedded/)). Their APIs follow the services of
IEEE 1516.1-2025 one for one, but they are not the standard Java or C++ APIs.

If you have Java or C++ code written against the standard HLA 4 APIs, or have to write against them, use
FedProClient. Your code stays on the standard API: the only part specific to MicroRTI is the RTI address
you give to Connect. In C++, plan for plain TCP. For federates written against the HLA Evolved APIs,
see [Coming from HLA Evolved](/docs/start/from-hla-evolved/).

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
