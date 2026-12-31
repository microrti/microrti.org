---
title: An open-source HLA 4 Run-Time Infrastructure
linkTitle: Home
seoTitle: "MicroRTI: open-source HLA 4 RTI for distributed simulation"
layout: landing
description: "An open-source HLA 4 RTI (IEEE 1516-2025) for distributed simulation: one server for macOS, Windows and Linux, federates in Rust, Python, Java or C++."
---

<div class="mrti-hero">
  <img src="microrti.svg" alt="" width="72" height="72">
  <div>
    <h1>MicroRTI</h1>
    <p>An open-source HLA 4 Run-Time Infrastructure for distributed simulation.</p>
  </div>
</div>

{{< film >}}

{{< button href="/docs/start/" >}}Get started{{< /button >}}
{{< button href="/docs/evaluate/" >}}Evaluate{{< /button >}}
{{< button href="https://github.com/microrti/microrti" >}}Source code{{< /button >}}

[High Level Architecture (HLA)](/docs/learn/) lets simulators work together. The **Run-Time
Infrastructure (RTI)** sends data to the simulators that need it and coordinates simulation time.

MicroRTI implements HLA 4 (IEEE Std 1516-2025, 1516.1-2025 and 1516.2-2025). The `microrti` server runs on
macOS, Windows and Linux. Your simulation programs, called **federates**, can use Rust, Python, Java or C++.
They connect over TCP, TLS or WebSocket using the [standard HLA 4 Federate Protocol](/docs/learn/federate-protocol/)
(12.13 of 1516.1-2025).

## Why MicroRTI {anchor=false}

- **The services of HLA 4.** Every service of the HLA 4 interface specification, and the **Management
  Object Model**, through which federates watch and steer the federation, with a few
  [documented deviations](/docs/evaluate/status-and-limits/#deviations-and-choices). The
  [compliance matrix](/docs/reference/compliance/) lists each service with its tests, and
  [conformance claims and choices](/docs/evaluate/conformance/) gives each choice made where the standard
  is silent, with its test.
- **The data model and resilience too.** **FOM modules**, the XML files that declare what federates
  exchange, and their merging; federation save and restore; and **session resume**, by which a federate
  whose connection breaks carries on where it was.
- **Four languages, one protocol.** MicroRTI has its own [Rust](/docs/clients/rust/),
  [Python](/docs/clients/python/), [Java](/docs/clients/java/) and [C++](/docs/clients/cpp/) clients. In
  Java and C++, your code stays on the standard HLA 4 APIs.
- **Your DIS simulators too.** The [DIS gateway](/docs/gateways/dis/) brings simulators that speak DIS
  (IEEE 1278.1) into an HLA 4 federation through the RPR FOM 2.0, both ways, without changing them.
- **No server for tests.** In Rust, Python, Java and C++, the RTI can run inside your process, as [an embedded HLA RTI](/docs/clients/embedded/):
  unit tests and [Monte-Carlo runs](/docs/learn/monte-carlo/) need no network.
- **See inside a federation without joining it.** A [page in your browser](/docs/server/admin-page/) and
  [`microrti-cli`](/docs/server/operate/) show federates, logical time, objects and traffic.
  `--json` and distinct exit codes make the CLI usable by scripts and [AI agents](/docs/server/agents/).
- **Ready for a shared lab.** TLS for federates, a password for the RTI and, if you want, one more for
  each federation execution, and tokens for the administration API
  ([HLA RTI security (TLS)](/docs/server/security/)).
- **Free to use.** [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0), with no licence
  server and no registration.

{{< screenshot name="held-back" alt="The administration page shows the federation execution Harbour, held back by the federate Cranes. A chart puts the time-managed federates on one axis of logical time, with their GALT and LITS, any time asked for, and the lowest GALT." >}}

## Two federates in one Python script {anchor=false}

After `pip install microrti==0.7.4` (Python 3.11 or later), with `greetings.xml` from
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
| Install the RTI and see a federation run | [Install the HLA 4 RTI](/docs/start/install/), then take [the tour](/docs/start/tour/) |
| Write a first federate | [In Rust](/docs/start/first-federate-rust/) or [in Python](/docs/start/first-federate-python/) |
| Understand HLA before writing code | [HLA in plain words](/docs/learn/) |
| Run a shared RTI for a team | [RTI server](/docs/server/), then [logs and troubleshooting](/docs/server/logs-and-troubleshooting/) |

## How it is tested {anchor=false}

- More than 2 300 automated tests in the main repository, run on every change to `main` and every
  pull request.
- Campaigns of [hostile input](/docs/reference/architecture/#hostile-input) in the normal test suite:
  generated byte streams, service calls, FOM modules and encoded values.
- Scripted scenarios run against a server built from `main`: by an open-source third-party client, in
  Java over the four transports and in C++ over TCP, and by MicroRTI's own Java client, its latest release
  on Maven Central, over the four transports and with the certificate of the server checked. The
  [runs of this interoperability workflow](https://github.com/microrti/microrti/actions/workflows/interop.yml)
  are public.

> [!NOTE]
> These tests are what exists in place of a certificate: MicroRTI has not been through a formal HLA
> conformance test and is not certified. Logical time comes in the two representations the standard
> defines; a federation cannot supply its own. See [status and limits](/docs/evaluate/status-and-limits/).

## Get it {anchor=false}

| What | Where |
| --- | --- |
| The RTI and `microrti-cli`, as binaries | [Installers and archives for macOS, Windows and Linux](/docs/start/install/) |
| The RTI, from source | `cargo install microrti` |
| Rust client | [`microrti-client`](https://crates.io/crates/microrti-client) on crates.io, documented on [docs.rs](https://docs.rs/microrti-client); see [Rust client](/docs/clients/rust/) |
| Python client | [`microrti` on PyPI](https://pypi.org/project/microrti/), source in [microrti/microrti-python](https://github.com/microrti/microrti-python); see [HLA client for Python (pip install microrti)](/docs/clients/python/#installation) |
| Java client | [`org.microrti:microrti` on Maven Central](https://central.sonatype.com/artifact/org.microrti/microrti), source in [microrti/microrti-java](https://github.com/microrti/microrti-java); see [Java client](/docs/clients/java/) |
| C++ client | [Archives for Linux, macOS and Windows](https://github.com/microrti/microrti-cpp/releases), source in [microrti/microrti-cpp](https://github.com/microrti/microrti-cpp); see [C++ client](/docs/clients/cpp/) |
| Source code | [microrti/microrti](https://github.com/microrti/microrti), in the [microrti](https://github.com/microrti) organisation on GitHub |

## Project status {anchor=false}

The current release is **0.8.4**, of 2026-12-30; the Python client 0.7.4,
the Java client 0.1.5 and the C++ client 0.2.0 are built on it. Each release has [release notes](https://github.com/microrti/microrti/releases), and the
[changelog](https://github.com/microrti/microrti/blob/main/CHANGELOG.md) lists every change. Versions
follow Semantic Versioning: while the major number is 0, a breaking change raises the minor number. The
changelog marks it **Breaking**, and **Incompatible** in the entries of 0.5.0 and earlier. Questions and bug reports go to the
[issue tracker](https://github.com/microrti/microrti/issues).

## Licence {anchor=false}

MicroRTI is free software under the [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0).
It includes protobuf and object model files that are IEEE material, reprinted with permission from
IEEE 1516.1-2025 and IEEE 1516.2-2025 under the licence stated in each file.
