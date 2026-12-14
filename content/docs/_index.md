---
title: Documentation
seoTitle: "MicroRTI documentation: HLA 4 RTI and federate clients"
description: "The MicroRTI documentation: install the HLA 4 RTI, write a first federate in Rust or Python, learn HLA, pick a client, then configure and operate the server."
---

# Documentation

This is the documentation of MicroRTI, an open-source HLA 4 Run-Time Infrastructure (RTI) for
IEEE 1516-2025, and of its federate clients. It assumes no previous experience of HLA. The pages are
grouped by what you are trying to do.

| Section | What you will find |
| --- | --- |
| [Getting started](/docs/start/) | Install the RTI, then write and run a first federate in [Rust](/docs/start/first-federate-rust/) or [Python](/docs/start/first-federate-python/). |
| [HLA in plain words](/docs/learn/) | The [concepts of HLA](/docs/learn/concepts/) for newcomers, [what HLA 4 changes](/docs/learn/why-hla-4/), [logical time](/docs/learn/time/), and a [glossary](/docs/learn/glossary/). |
| [Clients](/docs/clients/) | The libraries a federate can use with MicroRTI: [Rust](/docs/clients/rust/), [Python](/docs/clients/python/), [Java](/docs/clients/java/) and [C++](/docs/clients/cpp/). |
| [Guides](/docs/server/) | [Configuring the server](/docs/server/configure/), [TLS and passwords](/docs/server/security/), watching a running federation [in a browser](/docs/server/admin-page/) or [from a terminal](/docs/server/operate/), an [RTI inside your own process](/docs/clients/embedded/), and [questions and answers](/docs/evaluate/faq/). |
| [Reference](/docs/reference/) | Pages taken from the source repository: the README, the [architecture](/docs/reference/architecture/), the [administration API](/docs/reference/admin-api/), the [compliance matrix](/docs/reference/compliance/), the rules for contributors. |

The Rust API is documented on docs.rs: [`microrti-client`](https://docs.rs/microrti-client) for
federates, and the other `microrti-*` crates.
