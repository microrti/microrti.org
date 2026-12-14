---
title: Reference
seoTitle: "MicroRTI reference: API, architecture, compliance"
weight: 90
description: "Reference pages of MicroRTI, the HLA 4 RTI: README, architecture, administration API, IEEE 1516.1-2025 compliance matrix and rules for contributors."
---

# Reference

These pages are documents of the main repository of MicroRTI, the HLA 4 RTI,
[microrti/microrti](https://github.com/microrti/microrti), as they stand at the latest release; each page
says which file it comes from. They give the exact details: the compliance matrix and the administration
API are for anyone who evaluates or operates MicroRTI, the architecture and the rules for contributors for
people who work on its code. To choose an RTI, start with [Evaluate](/docs/evaluate/).

| Page | What it holds |
| --- | --- |
| [Overview](/docs/reference/overview/) | The README: the crates, a quick start from a clone, the RTI configuration file, a federate in thirty lines, and the state of the implementation. |
| [Compliance matrix](/docs/reference/compliance/) | Every service of IEEE 1516.1-2025 with its status and the tests that name it. |
| [Administration API](/docs/reference/admin-api/) | The HTTP API of the server that `microrti-cli` and the administration page read: conventions, security, errors, every resource, stream and action, with its [OpenAPI document](https://microrti.org/docs/reference/admin-api/openapi.json). |
| [Architecture](/docs/reference/architecture/) | How the crates fit together, with diagrams of the whole system and of the RTI embedded in a process, and how hostile input is tested. |
| [Contributing](/docs/reference/contributing/) | The rules of the repository, for code and tests. |
