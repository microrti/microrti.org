---
aliases: ["/docs/guides/"]
title: "Server"
seoTitle: "HLA RTI how-to guides: configure, secure, watch | MicroRTI"
weight: 40
description: "Task guides for the MicroRTI HLA 4 RTI: configuration, TLS and passwords, watching a federation through the administration API, and an RTI inside your process."
---

# Guides

Each guide takes one job on the MicroRTI HLA 4 RTI or its federates and walks through it with commands
that were run against MicroRTI 0.7.0 (or an earlier version, where nothing has changed since), with their
real output. They assume you have the RTI installed
([install and run the RTI](/docs/start/install/)) and know what a federate and a federation execution
are ([HLA in plain words](/docs/learn/)).

| Guide | What you do there |
| --- | --- |
| [Configure the RTI](/docs/server/configure/) | write a RID file, check it with `microrti check-config`, choose listeners, timeouts, logging, the administration API, where federation saves go and which FOM files federates may name |
| [TLS and authorisation](/docs/server/security/) | give the RTI a certificate, require a password, protect the administration API, and connect tools and federates to it |
| [Watch and operate a federation](/docs/server/operate/) | turn on the administration API, list federation executions and federates, watch the traffic decoded, read the event log and the server log, resign a federate or destroy a federation execution with `microrti-cli` |
| [The administration page](/docs/server/admin-page/) | open the page of the RTI in a browser, see which federate is slow, lost or holds the others back, and trace the calls of a federate you are debugging |
| [Operate MicroRTI with an AI agent](/docs/server/agents/) | let an agent use `microrti-cli` and its JSON output to check an RTI, list federates, and observe traffic within a time limit |
| [An RTI inside your process](/docs/clients/embedded/) | run the RTI and its federates in one Rust or Python program, for tests, notebooks and demos |
| [Speed and footprint](/docs/evaluate/performance/) | see how much memory the RTI takes and how fast it delivers interactions and advances logical time, measured on MicroRTI 0.5.0, with the conditions of the tests |
| [Questions and answers](/docs/evaluate/faq/) | short answers about certification, HLA versions, platforms, speed, other languages and licences |
