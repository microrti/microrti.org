---
aliases: ["/docs/guides/faq/"]
title: "Questions and answers"
seoTitle: "MicroRTI FAQ: HLA 4 RTI versions, licence, platforms"
weight: 30
description: "Short answers for choosing an HLA 4 RTI: certification, HLA versions, 2010 FOM modules, platforms, speed, other languages and RTIs, licence, MOM, security."
---

# Questions and answers

Short answers to common questions about MicroRTI, the open-source HLA 4 Run-Time Infrastructure (RTI)
written in Rust, and its federate clients. If yours is not here,
[open an issue](https://github.com/microrti/microrti/issues).

## Is MicroRTI certified?

No. No formal conformance test has been run, and the "HLA Conforming" label needs test results certified
by a recognised authority (IEEE 1516.1-2025, 13.2). [Status and limits](/docs/evaluate/status-and-limits/#certification-and-testing)
lists what exists instead: the tests, the campaigns of hostile input and the interoperability runs
with a third-party client. What MicroRTI and its Java client claim, the limits they declare and the
choices they made where the standard is silent are written down, each choice with a test:
[conformance claims and choices](/docs/evaluate/conformance/).

## Which version of HLA does it implement?

HLA 4 only: IEEE 1516-2025, IEEE 1516.1-2025 and IEEE 1516.2-2025. Every service of clauses 4 to 10 of
1516.1 has an implementation, and so does the Management Object Model of clause 11, with a few
[documented deviations](/docs/evaluate/status-and-limits/#deviations-and-choices).
[Conformance claims and choices](/docs/evaluate/conformance/) lists every deviation, and every choice made
where the standard is silent. The [state of the implementation](/docs/reference/overview/#state-of-the-implementation) lists what is
established and what is not.
[Why HLA 4](/docs/learn/why-hla-4/) explains what this edition changes and why MicroRTI implements no
earlier one.

## Can I use a federate written for HLA Evolved (1516-2010) or older?

It depends on the library the federate is linked to. MicroRTI speaks only the HLA 4 Federate Protocol
and provides no library for the older APIs. An HLA Evolved federate can join through a library that
implements its API over that protocol, such as the HLA Evolved variant of Pitch FedProClient, or be ported
to an HLA 4 client. Federates written for IEEE 1516-2000 or HLA 1.3 have to be ported. See
[coming from HLA Evolved](/docs/start/from-hla-evolved/).

## Can I use FOM modules in the 2010 format?

Yes. MicroRTI reads FOM modules in the 2025 namespace and in the 2010 namespace, which it maps onto the
2025 model. The repository has the same module in both formats,
[`Interop.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Interop.xml)
and
[`Interop-2010.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Interop-2010.xml),
and the 24 steps of its interoperability scenario pass with either. FED files of HLA 1.3 and object
models of IEEE 1516-2000 are refused. See [coming from HLA Evolved](/docs/start/from-hla-evolved/).

## Which operating systems are supported?

macOS, Windows and Linux, each on x86-64 and ARM64. Every release since 0.5.1 has binaries of `microrti`
and `microrti-cli` for them, the Python client has wheels for the same systems, and the jar of the Java
client holds a native library for each of them.
[Status and limits](/docs/evaluate/status-and-limits/#platforms-and-downloads) lists the archives and what
continuous integration runs on each system.

## How fast is it?

[Speed and footprint](/docs/evaluate/performance/) gives measured figures for MicroRTI 0.5.0, with the
conditions of the tests. They come from one Apple M1 computer with 8 cores and 16 GB of memory, over
loopback. A round trip between two federates through the RTI takes about 160 µs over TCP. The RTI
delivers up to about 150 000 interactions per second. Eight time-managed federates that each send one
timestamped interaction per step make about 900 steps per second. A fresh server takes 8.6 MB of memory.
The engine runs behind one lock, so service calls are processed one at a time. Figures from another
machine or another load can differ a lot: measure your own federation before you size it.

## Can federates written in different languages share a federation?

Yes. They all speak the Federate Protocol, and the RTI does not know in which language a federate is
written. MicroRTI has clients in Rust, Python and Java (the Python and Java clients are layers over the
Rust one), and the C++ client is the open-source Pitch FedProClient. A mixed federation has been checked:
a C++ federate built on Pitch FedProClient took part in the chat room of the Rust `chat` federate,
whichever started first.
[Several languages in one federation](/docs/clients/#several-languages-in-one-federation) shows a run
with a Rust, a Python, a Java and a C++ federate in one room.

The federates must load compatible FOM modules and encode values as the FOM's data types say (IEEE
1516.2-2025, 4.14); each of these clients has encoding helpers. [Clients](/docs/clients/) compares the
options.

## Can MicroRTI federates join another RTI?

If that RTI serves the HLA 4 Federate Protocol, yes in principle. The Rust, Python and Java clients speak
only that protocol to a server. They connect to any `tcp://`, `tls://`, `ws://` or `wss://` address where such
an RTI listens.
[`interop/other-rti`](https://github.com/microrti/microrti/blob/main/interop/other-rti/README.md)
describes a self-checking scenario of 24 steps for that case. It comes with a 2010-format copy of its FOM
module, for an RTI that does not read the 2025 format.

Little has been checked so far. The scenario passes against Pitch pRTI Free 5.5.10 through its Federate
Protocol server, with the 2010-format FOM (pRTI is a trademark of Pitch Technologies; MicroRTI is not
affiliated with Pitch). Session resume, TLS, WebSocket, authorisation and more than two federates have
not been tried against another RTI. An RTI without the Federate Protocol cannot be reached at all.

Another RTI may also run a federation execution with a logical time implementation of the federation's
own, which MicroRTI does not create. The Rust client joins it with
[`join_raw`](/docs/clients/rust/#other-logical-time-implementations), the federate encoding the times
itself, and so does the [Python client](/docs/clients/python/#limits) since its version 0.7.0. The Java
client joins it with a [time factory of the federate](/docs/clients/java/#logical-times) on its class path.
None of them has been tried this way against an RTI of another origin: their tests play the RTI.

## What is the licence? Can I use MicroRTI commercially?

MicroRTI is under the [Apache License 2.0](https://github.com/microrti/microrti/blob/main/LICENSE), which
allows commercial use, modification and redistribution on the conditions it sets, chiefly that the
licence and the notices go with what you distribute.

Some files are IEEE material under a licence of their own: the protobuf files in `proto/`, and the MIM,
schemas and sample FOM modules in `fom/`, reprinted with permission from IEEE 1516.1-2025 and IEEE
1516.2-2025. The licence at the top of each of these files is royalty-free and allows copying,
distribution and derivative works for any purpose, as long as the IEEE attribution line comes with them.
The Rust API is derived from the APIs of IEEE 1516.1-2025 under the same permission. The
[`NOTICE`](https://github.com/microrti/microrti/blob/main/NOTICE) file lists all of this; read it and the
files themselves if your use depends on it. The text of the standard is not part of MicroRTI, and
MicroRTI is not affiliated with or endorsed by the IEEE.

## Does MicroRTI support save and restore?

Yes: every service of 4.19 to 4.35, with saves taken at once or at a logical time. A save covers the
whole state of the federation execution in the RTI, the Management Object Model included, and each
federate saves its own state when the RTI tells it to. By default the `microrti` server keeps saves in
memory, and they are lost when it stops. Set `save_directory` in the RID (or `--save-directory`) and each
save becomes a file that a restore can read after a restart of the RTI; see
[federation saves](/docs/server/federation-saves/). Since version 0.5.0 that file ends with a
checksum, and a damaged file is refused. The format of the file has not changed since 0.5.0, so a save
written by 0.5 restores in 0.8; a file written by a 0.4 server cannot be restored by 0.5 or later. The
interoperability scenarios save and restore two federates. See
[save and restore](/docs/learn/concepts/#save-and-restore).

## Does it implement the Management Object Model?

Yes, clause 11: the `HLAfederation` and `HLAfederate` objects with their attributes, the request,
report, adjust and service interactions, and service reporting, sent to subscribers or written to one file
per federate in the directory `service_report_directory` of the RID. The Java interoperability harness
checks a large part of it, with a third-party client and with MicroRTI's own Java client. A few points
depart from clause 11, and where it leaves room for choice, or contradicts itself, MicroRTI made choices:
[deviations and choices](/docs/evaluate/status-and-limits/#deviations-and-choices) sums them up,
[conformance claims and choices](/docs/evaluate/conformance/) lists them with a test each, and the
[engine README at 0.8.1](https://github.com/microrti/microrti/blob/v0.8.1/crates/microrti-engine/README.md#mom-what-the-standard-leaves-open-and-what-is-not-verified)
gives the details. See
[the Management Object Model](/docs/learn/concepts/#the-management-object-model).

## Does it implement data distribution management?

Yes: 9.2 to 9.13 and the dimension and region services of clause 10 (10.21 to 10.28). The Java harness
and the `interop/other-rti` scenario both include it. Ranges are always compared exactly, whatever the
Allow Relaxed DDM switch says. See [data distribution management](/docs/learn/concepts/#data-distribution-management).

## What does MicroRTI not do?

Its RTI has no logical time types of your own: logical time comes in the two representations the
standard defines (see [HLA time management](/docs/learn/time/#the-two-time-representations)). The Rust,
Python and Java clients can join a federation execution of another RTI that has one. MicroRTI has no user
accounts or roles for federates, and no library for the APIs of earlier HLA editions. [Status and limits](/docs/evaluate/status-and-limits/#what-is-not-implemented) has
the full list, with links to the points where the standard is unclear.

## Do I need the server, or can everything run in one process?

Both work. `EmbeddedRti` runs the RTI inside your process, for tests, scripts and notebooks, in Rust,
Python and Java. The federates of that process share it as they would share a server, but federates in other
processes cannot reach it. See
[an RTI inside your process](/docs/clients/embedded/).

## Can I protect the RTI with TLS and a password?

Yes. The server listens on TLS (TLS 1.3) and secure WebSocket with your certificate or a self-signed one.
Through the predefined authorizer `HLAauthorizer` (12.6), it can require a global password. It can also
require a password of its own for each federation execution you choose, an extension of 12.6. The administration API, and the
[administration page](/docs/server/admin-page/) it serves to browsers, ask for a token. See [HLA RTI security (TLS)](/docs/server/security/) for the setup.

## Is there a Python client?

Yes. The [`microrti` package on PyPI](https://pypi.org/project/microrti/) supports CPython 3.11 or later.
It has wheels for Linux, macOS and Windows, which include both the network client and `EmbeddedRti`
and need no Rust. On other systems, pip builds the native extension from the source distribution with
Rust 1.88 or later. See [Python client installation](/docs/clients/python/#installation).

## Is there a Java client?

Yes. [`org.microrti:microrti` on Maven Central](https://central.sonatype.com/artifact/org.microrti/microrti)
is the standard HLA 4 Java API, `hla.rti1516_2025`, on top of the Rust client, for Java 11 or later. One
jar runs on Linux, macOS and Windows, on x86-64 and ARM64, with nothing to compile, and includes
`EmbeddedRti`. See [Java client installation](/docs/clients/java/#installation).

## Troubleshooting

Logs, error messages and common problems are in [logs and troubleshooting](/docs/server/logs-and-troubleshooting/).

## How do I report a bug or ask a question?

Open an issue in the [issue tracker on GitHub](https://github.com/microrti/microrti/issues), for questions
too: the repository has no discussion board. [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/#report-a-problem)
says what to put in it. A bug in the Python or Java client goes to the tracker of its repository
([microrti-python](https://github.com/microrti/microrti-python/issues),
[microrti-java](https://github.com/microrti/microrti-java/issues)), and one in Pitch FedProClient to its
own repository. To change the code
yourself, read [the rules for contributors](/docs/reference/contributing/).

