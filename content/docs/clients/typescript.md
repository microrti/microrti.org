---
title: "TypeScript and WebAssembly"
weight: 50
description: "A TypeScript client for MicroRTI, compiled to WebAssembly, is planned but not available yet. Today the HLA 4 RTI has WebSocket listeners a browser can reach."
---

# TypeScript and WebAssembly

A TypeScript client for MicroRTI, compiled to WebAssembly, is planned. Nothing else about it is decided
yet: there is no code, no API, no package name and no date. This page will say more when there is
something to try. Until then, it shows what the RTI side already has: WebSocket listeners that speak the
HLA 4 Federate Protocol.

## What the RTI already has

A web page cannot open a plain TCP or TLS connection. Of the four transports of the Federate Protocol
(IEEE 1516.1-2025, 12.13.5), it can only use WebSocket and secure WebSocket, and `microrti` serves both
today. On the command line:

```sh
microrti --listen tcp://127.0.0.1:0 --listen ws://127.0.0.1:0
```

```text
listening on tcp://127.0.0.1:64424
listening on ws://127.0.0.1:64425
```

Or in the RTI initialization data (RID), next to a TCP listener for native federates:

```toml
# microrti.toml: TCP for native federates, WebSocket for the others
[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[[listener]]
transport = "ws"
address = "0.0.0.0:8080"
```

`microrti check-config microrti.toml` accepts it and prints the effective settings, the two listeners
among them. [Configure the RTI](/docs/guides/configure/) has every key.

The WebSocket listener accepts any request path: `ws://127.0.0.1:64425/` and `ws://127.0.0.1:64425/hla`
reach the same RTI. A probe written against the WebSocket API that browsers have (run in Node.js 22,
which has the same API built in) opened a Federate Protocol session on it. A page served over HTTPS may
only open `wss://` connections, and the browser must trust the RTI's certificate: start `microrti` with
`--tls-cert` and `--tls-key` (see [TLS and authorisation](/docs/guides/security/)). The certificate that
`--tls-self-signed` makes will not do.

You can check a WebSocket listener today with a native federate, for instance the `chat` example from a
clone of the repository (`cargo build -p microrti -p microrti-examples --bins`):

```sh
target/debug/chat --rti ws://127.0.0.1:64425/hla --name alice
```

```text
* alice joined Chat at ws://127.0.0.1:64425/hla; type a line to say it, end the input (Ctrl-D) to leave
```

## Follow the work

Watch the [releases](https://github.com/microrti/microrti/releases) of the repository and its
[`CHANGELOG.md`](https://github.com/microrti/microrti/blob/main/CHANGELOG.md), which says what each
release adds. Questions and requests go to the [issues](https://github.com/microrti/microrti/issues).
Until there is a TypeScript client, the [Rust](/docs/clients/rust/) and [Python](/docs/clients/python/)
clients both connect over WebSocket.

## Next steps

* [Clients](/docs/clients/): the clients you can use today.
* [Configure the RTI](/docs/guides/configure/): listeners, transports and timeouts.
* [TLS and authorisation](/docs/guides/security/): certificates for `tls` and `wss` listeners.
