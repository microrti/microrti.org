---
aliases: ["/docs/guides/"]
title: "RTI server"
seoTitle: "HLA RTI server: run, secure and watch MicroRTI"
weight: 40
description: "The microrti server of the MicroRTI HLA 4 RTI: what it is, its transports and ports, and the pages on configuration, security, saves, logs and microrti-cli."
---

# The RTI server

This section is for whoever runs the RTI. `microrti` is the server of MicroRTI: one program that hosts one
HLA 4 Run-Time Infrastructure (IEEE 1516.1-2025) and serves federates over the standard Federate Protocol.
It reads its settings from a TOML file, the RID, and from its command line, and writes a log on the
standard error. With its administration API turned on, it also answers `microrti-cli` and a page for your
browser. [Install and run the RTI](/docs/start/install/) gets it on your machine.

## Two ways to run the RTI

* **A server of its own.** `microrti` runs as a separate process, on your machine or on a shared one.
  Federates in any language and on any machine that reaches it connect over the network. This section is
  about that server.
* **Inside your process.** `EmbeddedRti` runs the same RTI inside a Rust, Python, Java or C++ program, for
  tests, scripts and notebooks. Only the federates of that process can reach it. See
  [an RTI inside your process](/docs/clients/embedded/).

## Transports and ports

The server listens on any of the four transports of the Federate Protocol. Without settings, it opens one
TCP listener on `0.0.0.0:15164`.

| Transport | Address federates use | Port when you give none |
| --- | --- | --- |
| TCP | `tcp://host:port` | 15164 |
| TLS 1.3 | `tls://host:port` | 15165 |
| WebSocket | `ws://host:port` | 80 |
| Secure WebSocket | `wss://host:port` | 443 |

With a certificate and no listener in the settings, the server listens on TCP port 15164 and TLS port
15165. The administration API is off until you turn it on; its port is 15170 when you give none.
[Configure the RTI](/docs/server/configure/#listeners) explains the listeners.

## Pages of this section

| Page | What you do there |
| --- | --- |
| [Configure the RTI](/docs/server/configure/) | write a RID file, check it with `microrti check-config`, choose listeners, timeouts, logging and the administration API |
| [FOM modules named by URL](/docs/server/fom-urls/) | decide which FOM modules federates may have the RTI read: every URL, none, or one directory |
| [Federation saves](/docs/server/federation-saves/) | keep federation saves in files that outlive the RTI, and see why a restore is refused |
| [TLS and authorisation](/docs/server/security/) | give the RTI a certificate, require a password, protect the administration API, and connect tools and federates to it |
| [The administration page](/docs/server/admin-page/) | open the page of the RTI in a browser, see which federate is slow, lost or holds the others back, and trace the calls of a federate |
| [Watch and operate a federation](/docs/server/operate/) | list federation executions and federates, watch the traffic decoded, read the event log, resign a federate or destroy a federation execution with `microrti-cli` |
| [Operate MicroRTI with an AI agent](/docs/server/agents/) | let an agent use `microrti-cli` and its JSON output to check an RTI, list federates and observe traffic |
| [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/) | read the server's log, choose its level, and find out why a federate cannot connect or a FOM module is refused |

The HTTP administration API itself, operation by operation, is in the reference:
[administration API](/docs/reference/admin-api/).
