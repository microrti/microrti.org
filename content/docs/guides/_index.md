---
title: "Guides"
weight: 40
description: "Task guides for the MicroRTI HLA 4 RTI: configuration, TLS and passwords, watching a federation with microrti-cli, and an RTI inside your own process."
---

# Guides

Each guide takes one job on the MicroRTI HLA 4 RTI or its federates and walks through it with commands
that were run against MicroRTI 0.5.0 (or an earlier version, where nothing has changed since), with their
real output. They assume you have the RTI installed
([install and run the RTI](/docs/start/install/)) and know what a federate and a federation execution
are ([HLA in plain words](/docs/learn/)).

| Guide | What you do there |
| --- | --- |
| [Configure the RTI](/docs/guides/configure/) | write a RID file, check it with `microrti check-config`, choose listeners, timeouts, logging, where federation saves go and which FOM files federates may name |
| [TLS and authorisation](/docs/guides/security/) | give the RTI a certificate, require a password, and connect tools and federates to it |
| [Watch and operate a federation](/docs/guides/operate/) | list federation executions and members, follow and send traffic with `microrti-cli`, read the server log |
| [Operate MicroRTI with an AI agent](/docs/guides/agents/) | use `microrti-cli` and JSON Lines to check an RTI, list federates, and observe traffic within a time limit |
| [An RTI inside your process](/docs/guides/embedded/) | run the RTI and its federates in one Rust or Python program, for tests, notebooks and demos |
| [Speed and footprint](/docs/guides/performance/) | see how much memory the RTI takes and how fast it delivers interactions and advances logical time, measured on MicroRTI 0.5.0, with the conditions of the tests |
| [Questions and answers](/docs/guides/faq/) | short answers about certification, HLA versions, platforms, speed, other languages and licences |
