---
title: An open-source HLA 4 Run-Time Infrastructure
linkTitle: Home
seoTitle: "MicroRTI: open-source HLA 4 RTI for distributed simulation"
layout: landing
description: "MicroRTI is an open-source HLA 4 RTI (IEEE 1516-2025) for distributed simulation: a server written in Rust, and federates in Rust, Python, Java or C++."
---

<div class="mrti-hero">
  <img src="microrti.svg" alt="" width="72" height="72">
  <div>
    <h1>MicroRTI</h1>
    <p>An open-source HLA 4 Run-Time Infrastructure (RTI) for distributed simulation, and federate clients.</p>
  </div>
</div>

MicroRTI is an implementation in Rust of HLA 4, the 2025 edition of the High Level Architecture for
distributed simulation: IEEE Std 1516-2025 (Framework and Rules), IEEE Std 1516.1-2025 (Federate
Interface Specification) and IEEE Std 1516.2-2025 (Object Model Template). It has a Run-Time
Infrastructure, the server `microrti`, and federate client libraries. The two sides talk the standard
HLA Federate Protocol over TCP, TLS, WebSocket and secure WebSocket, so in principle either side can be
paired with any other HLA 4 product that speaks the protocol.

{{< button href="/docs/start/" >}}Get started{{< /button >}}
{{< button href="/docs/" >}}Documentation{{< /button >}}
{{< button href="https://github.com/microrti/microrti" >}}Source code{{< /button >}}

## Start here {anchor=false}

| If you want to | Read |
| --- | --- |
| Run the RTI on your machine | [Install and run the RTI](/docs/start/install/) |
| Write a federate in a few minutes | [Your first federate in Rust](/docs/start/first-federate-rust/) or [in Python](/docs/start/first-federate-python/) |
| Understand HLA before writing code | [HLA in plain words](/docs/learn/) |
| Know what HLA 4 changes, and why MicroRTI implements it only | [Why HLA 4](/docs/learn/why-hla-4/) |
| Run federates in one program, without a server | [An RTI inside your process](/docs/clients/embedded/) |
| See what goes on in a running federation | [In your browser](/docs/server/admin-page/), or [from a terminal](/docs/server/operate/) |
| Run a federation many times, for Monte-Carlo or a design of experiments | [Monte-Carlo runs and designs of experiments](/docs/learn/monte-carlo/) |
| Use Java, C++ or another language | [Clients](/docs/clients/) |
| Run a shared RTI for a team | [Configure the RTI](/docs/server/configure/) and [TLS and authorisation](/docs/server/security/) |

## What it covers {anchor=false}

- Every service of clauses 4 to 10 of IEEE 1516.1-2025: federation, declaration, object, ownership, time
  and data distribution management, and the support services. The
  [compliance matrix](/docs/reference/compliance/) lists them one by one.
- The Management Object Model of clause 11 of IEEE 1516.1-2025.
- FOM modules, their merging, the MIM and the data encoding of IEEE 1516.2-2025, audited against its text.
- The rules of IEEE 1516-2025 that apply to a Run-Time Infrastructure.
- Federation save and restore, session resume, and an RTI that can run inside the federate's own process
  for tests and single-process simulations.

> [!NOTE]
> MicroRTI is tested against third-party Federate Protocol clients and by more than 2 000 tests of its own.
> It has not been through a formal HLA conformance test and is not certified. For logical time it has
> the two representations the standard requires (integer and floating point); a federation cannot supply
> its own.

## Agent-first design {anchor=false}

`microrti-cli` is designed for AI agents, scripts and people. It reads the server's administration API
and never joins a federation, so it cannot slow one down. With `--json`, it prints the JSON of the API
unchanged on standard output, with exact 64-bit integers and the attribute and parameter values decoded
by the FOM, and sends errors to standard error. Exit codes tell success, failure, bad usage, not found,
refused, unreachable and conflict apart, and `describe` prints every command as JSON. Agents can check
that an RTI responds, list federation executions and their federates, read object instances and the
event log, and follow the traffic with a time or record limit.
[Try the example prompts](/docs/server/agents/).

## Get it {anchor=false}

| What | Where |
| --- | --- |
| The RTI and operator tool, as binaries | [Installers and archives for macOS, Windows and Linux](/docs/start/install/). |
| The RTI, from source | `cargo install microrti` |
| Rust client | The crate [`microrti-client`](https://crates.io/crates/microrti-client), documented on [docs.rs](https://docs.rs/microrti-client). See [Rust client](/docs/clients/rust/). |
| Python client | [`microrti` on PyPI](https://pypi.org/project/microrti/). See [Python client](/docs/clients/python/#installation). |
| Java client | The open-source Pitch FedProClient library, for the standard HLA 4 Java API. See [Java client](/docs/clients/java/). |
| C++ client | The open-source Pitch FedProClient library, for the standard HLA 4 C++ API. See [C++ client](/docs/clients/cpp/). |

Once it is installed, this starts an RTI for the federates of your own machine:

```sh
microrti --listen tcp://127.0.0.1:15164
```

## Where the project lives {anchor=false}

| What | Where |
| --- | --- |
| Source code | [github.com/microrti](https://github.com/microrti), the GitHub organisation of the project. The main repository is [microrti/microrti](https://github.com/microrti/microrti); the Python client is in [microrti/microrti-python](https://github.com/microrti/microrti-python). |
| Rust crates | [crates.io/crates/microrti](https://crates.io/crates/microrti) and the `microrti-*` crates. |
| Python package | [`microrti` on PyPI](https://pypi.org/project/microrti/). |
| Questions and bugs | The [issue tracker](https://github.com/microrti/microrti/issues) of the main repository. |

## Licence {anchor=false}

MicroRTI is free software under the [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0).
It includes protobuf files and object model files that are IEEE material, reprinted with permission from
IEEE 1516.1-2025 and IEEE 1516.2-2025 under the licence stated in each file. HLA is defined by the
IEEE 1516 series of standards.
