---
title: An open-source HLA 4 Run-Time Infrastructure
linkTitle: Home
seoTitle: "MicroRTI: open-source HLA 4 RTI for distributed simulation"
layout: landing
description: "MicroRTI is an open-source HLA 4 RTI (IEEE 1516-2025) for distributed simulation: one server for macOS, Windows and Linux, federates in Rust, Python, Java or C++."
---

<div class="mrti-hero">
  <img src="microrti.svg" alt="" width="72" height="72">
  <div>
    <h1>MicroRTI</h1>
    <p>Run an HLA 4 federation on your own machine: one RTI for macOS, Windows and Linux, federates in Rust, Python, Java or C++.</p>
  </div>
</div>

MicroRTI implements HLA 4, the 2025 edition of the High Level Architecture for distributed simulation
(IEEE Std 1516-2025, 1516.1-2025 and 1516.2-2025). It has a Run-Time Infrastructure (RTI), the server
`microrti`, which links the programs of a simulation, called **federates**. Federates reach it over
the **Federate Protocol**, the standard network protocol of HLA 4 (12.13 of 1516.1-2025), on TCP, TLS or
WebSocket.

{{< button href="/docs/start/" >}}Get started{{< /button >}}
{{< button href="/docs/evaluate/" >}}Evaluate{{< /button >}}
{{< button href="https://github.com/microrti/microrti" >}}Source code{{< /button >}}

## Why MicroRTI {anchor=false}

- **All of HLA 4 for an RTI.** Every service of clauses 4 to 10 of IEEE 1516.1-2025, and the
  **Management Object Model** (MOM, clause 11), through which federates watch and steer the federation.
  The [compliance matrix](/docs/reference/compliance/) lists each service with its tests.
- **The data model and resilience too.** **FOM modules**, the XML files that declare what federates
  exchange, and their merging (1516.2-2025); the **MIM**, the predefined part of every FOM (Annex G of
  1516.1-2025); federation save and restore; and **session resume**, by which a federate whose connection
  breaks carries on where it was (12.13.4.4).
- **Four languages, one protocol.** MicroRTI's own [Rust](/docs/clients/rust/) and
  [Python](/docs/clients/python/) clients, and for [Java](/docs/clients/java/) and [C++](/docs/clients/cpp/)
  an open-source third-party library: your code stays on the standard HLA 4 APIs.
- **No server for tests.** In Rust and Python, the RTI can run [inside your process](/docs/clients/embedded/):
  unit tests and [Monte-Carlo runs](/docs/learn/monte-carlo/) need no network.
- **See inside a federation without joining it.** A [page in your browser](/docs/server/admin-page/) and
  [`microrti-cli`](/docs/server/operate/) show federates, logical time, objects and traffic.
  `--json` and distinct exit codes make the CLI usable by scripts and [AI agents](/docs/server/agents/).
- **Ready to share.** TLS for federates, a password for the whole RTI or one per federation execution,
  and tokens for the administration API ([TLS and authorisation](/docs/server/security/)).
- **Free to use.** [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0), with no licence
  server and no registration.

{{< screenshot name="held-back" alt="The screen of the federation execution Harbour says: held back by Cranes, for 42 s. A chart puts the six federates on one axis of logical time, with the time each one asked for and the lowest GALT." >}}

## Two federates in one Python script {anchor=false}

After `pip install microrti==0.5.0`, with `greetings.xml` from
[the Python tutorial](/docs/start/first-federate-python/), which explains every line and the clean way
out (resign, destroy, disconnect):

```python
from microrti import CallbackModel, EmbeddedRti, FederateAmbassador
from microrti.encoding import decode, encode

class Inbox(FederateAmbassador):
    def receive_interaction(self, interaction_class, values, *rest):
        print("bob received:", decode("HLAunicodeString", values[text]))

rti = EmbeddedRti()  # the RTI, inside this Python process: no server to start
alice, bob = rti.ambassador(), rti.ambassador()
alice.connect(None, CallbackModel.EVOKED)
bob.connect(Inbox(), CallbackModel.EVOKED)
alice.create_federation_execution("Greetings", "greetings.xml")
alice.join_federation_execution_with_name("alice", "greeter", "Greetings")
bob.join_federation_execution_with_name("bob", "greeter", "Greetings")
greeting = alice.get_interaction_class_handle("Greeting")
text = alice.get_parameter_handle(greeting, "Text")
alice.publish_interaction_class(greeting)
bob.subscribe_interaction_class(greeting)
alice.send_interaction(greeting, {text: encode("HLAunicodeString", "Hello, bob")})
bob.evoke_multiple_callbacks(0.01, 0.1)
```

```text
bob received: Hello, bob
```

## Start here {anchor=false}

| If you want to | Read |
| --- | --- |
| Decide whether MicroRTI fits your programme | [Evaluate](/docs/evaluate/) |
| Move federates from HLA Evolved (1516-2010) | [Coming from HLA Evolved](/docs/start/from-hla-evolved/) |
| Install the RTI and see a federation run | [Install](/docs/start/install/), then [the tour](/docs/start/tour/) |
| Write a first federate | [In Rust](/docs/start/first-federate-rust/) or [in Python](/docs/start/first-federate-python/) |
| Understand HLA before writing code | [HLA in plain words](/docs/learn/) |
| Run a shared RTI for a team | [RTI server](/docs/server/), then [logs and troubleshooting](/docs/server/logs-and-troubleshooting/) |

## How it is tested {anchor=false}

- More than 2 200 automated tests in the main repository, run on every change to `main` and every
  pull request.
- Campaigns of [hostile input](/docs/reference/architecture/#hostile-input) in the normal test suite:
  generated byte streams, service calls, FOM modules and encoded values.
- A [weekly interoperability run](https://github.com/microrti/microrti/blob/main/.github/workflows/interop.yml)
  against the open-source third-party Java and C++ clients, over each transport they support.

> [!NOTE]
> MicroRTI has not been through a formal HLA conformance test and is not certified. Logical time comes in
> the two representations the standard defines; a federation cannot supply its own. See
> [status and limits](/docs/evaluate/status-and-limits/).

## Get it {anchor=false}

| What | Where |
| --- | --- |
| The RTI and `microrti-cli`, as binaries | [Installers and archives for macOS, Windows and Linux](/docs/start/install/) |
| The RTI, from source | `cargo install microrti` |
| Rust client | [`microrti-client`](https://crates.io/crates/microrti-client) on crates.io, documented on [docs.rs](https://docs.rs/microrti-client); see [Rust client](/docs/clients/rust/) |
| Python client | [`microrti` on PyPI](https://pypi.org/project/microrti/), source in [microrti/microrti-python](https://github.com/microrti/microrti-python); see [Python client](/docs/clients/python/#installation) |
| Java client | Your code stays on the standard HLA 4 Java API, with the open-source Pitch FedProClient library; see [Java client](/docs/clients/java/) |
| C++ client | Your code stays on the standard HLA 4 C++ API, with the C++ half of the same library; see [C++ client](/docs/clients/cpp/) |
| Source code | [microrti/microrti](https://github.com/microrti/microrti), in the [microrti](https://github.com/microrti) organisation on GitHub |

## Project status {anchor=false}

The current release is **0.7.0**, of 2026-12-11; the Python client 0.5.0 is built on it. Each release has
[release notes](https://github.com/microrti/microrti/releases), and the
[changelog](https://github.com/microrti/microrti/blob/main/CHANGELOG.md) lists every change. Versions
follow Semantic Versioning: while the major number is 0, a breaking change raises the minor number, and
the changelog marks it **Breaking**. Questions and bug reports go to the
[issue tracker](https://github.com/microrti/microrti/issues).

## Licence {anchor=false}

MicroRTI is free software under the [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0).
It includes protobuf and object model files that are IEEE material, reprinted with permission from
IEEE 1516.1-2025 and IEEE 1516.2-2025 under the licence stated in each file.
