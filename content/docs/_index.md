---
title: Documentation
seoTitle: "MicroRTI documentation: HLA 4 RTI and federate clients"
description: "The MicroRTI documentation: install the HLA 4 RTI, write a first federate, evaluate the project, learn HLA, pick a client, then configure and run the server."
---

# Documentation

This documentation assumes no previous experience of HLA. The pages are grouped by what you are trying
to do.

| Section | What you will find |
| --- | --- |
| [Getting started](/docs/start/) | [Install the RTI](/docs/start/install/), a [tour](/docs/start/tour/) of a running federation, a first federate in [Rust](/docs/start/first-federate-rust/) or [Python](/docs/start/first-federate-python/), and [notes for users of HLA Evolved](/docs/start/from-hla-evolved/). |
| [Evaluate](/docs/evaluate/) | [What works and what does not yet](/docs/evaluate/status-and-limits/), [conformance claims and choices](/docs/evaluate/conformance/), [speed and footprint](/docs/evaluate/performance/), and [questions and answers](/docs/evaluate/faq/) on certification, platforms and licence. |
| [HLA in plain words](/docs/learn/) | The [concepts of HLA](/docs/learn/concepts/) for newcomers, [what HLA 4 changes](/docs/learn/why-hla-4/), [logical time](/docs/learn/time/), [Monte-Carlo runs](/docs/learn/monte-carlo/) and a [glossary](/docs/learn/glossary/). |
| [Federate clients](/docs/clients/) | The clients a federate uses: [Rust](/docs/clients/rust/), [Python](/docs/clients/python/), [Java](/docs/clients/java/) and [C++](/docs/clients/cpp/), and [an RTI inside your process](/docs/clients/embedded/) for tests and single-program simulations. |
| [Gateways](/docs/gateways/) | Bring simulators that speak [DIS](/docs/gateways/dis/) (IEEE 1278.1) into an HLA 4 federation through the RPR FOM 2.0, without changing them. |
| [RTI server](/docs/server/) | [Configuring](/docs/server/configure/) and [securing](/docs/server/security/) the RTI, [federation saves](/docs/server/federation-saves/), watching a federation [in a browser](/docs/server/admin-page/) or [from a terminal](/docs/server/operate/), and [logs and troubleshooting](/docs/server/logs-and-troubleshooting/). |
| [Reference](/docs/reference/) | Documents of the source repository: the [administration API](/docs/reference/admin-api/), the [compliance matrix](/docs/reference/compliance/), the [architecture](/docs/reference/architecture/) and the rules for contributors. |

The Rust API is documented on docs.rs: [`microrti-client`](https://docs.rs/microrti-client) for
federates, and the other `microrti-*` crates.
