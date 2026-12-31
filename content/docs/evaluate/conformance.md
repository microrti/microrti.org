---
title: "Conformance claims and choices"
seoTitle: "HLA 4 conformance: claims, limits and choices | MicroRTI"
weight: 15
description: "What MicroRTI and its Java and C++ clients claim against IEEE 1516-2025, the limits they declare, their choices where the standard is silent, and their known deviations."
---

# Conformance claims and choices

MicroRTI is not certified. No authority certifies an RTI for HLA 4 today, and IEEE 1516.1 (clause 13)
keeps the label "HLA Conforming" for results that a recognised authority has certified. In its place, the
project writes down what it claims against IEEE 1516-2025, the limits it declares and the choices it made
where the standards leave room, each choice with the test that proves it. Three pages do this. They live in
the repositories, next to the code they describe: one for the RTI and the Rust crates, one for the Java
client and one for the C++ client.

## The RTI and the Rust client

[`docs/CONFORMANCE.md`](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md) of the
main repository, as it stands at release 0.8.4:

| Section | What it holds |
| --- | --- |
| [What MicroRTI claims](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#what-microrti-claims) | what it implements of 1516.1, 1516.2 and 1516, and where the proof of each claim is: the [compliance matrix](/docs/reference/compliance/), the tests of the FOM and encoding crates, a test or a reason for each rule of 1516 that binds an RTI |
| [Declared limits](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#declared-limits) | 9 rows: logical time, transports, TLS connections per address, message size, FOM modules named by URL, authorisation, encoding, saved federations and platforms |
| [Choices where the standards leave room](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#choices-where-the-standards-leave-room) | 103 rows, by clause, from federation management to the encoding of data: the question, the answer, the reason and a test |
| [Exceptions and states that cannot occur](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#exceptions-and-states-that-cannot-occur) | 4 rows: exceptions and states of the official APIs that MicroRTI never raises or shows, and why |
| [Known deviations](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#known-deviations) | 3 rows, listed below |
| [Inconsistencies noticed in the standards](https://github.com/microrti/microrti/blob/v0.8.4/docs/CONFORMANCE.md#inconsistencies-noticed-in-the-standards) | 12 editorial points, such as the official Java API placing Federation Not Restored in 4.29 where the text has 4.32 |

The three known deviations of 0.8.4:

* `HLAfederateHost` (clause 11, Table 19) holds by default the IP address of the federate's peer, not the
  host name of its computer, since every federate can read it. The setting
  [`federate_host_names`](/docs/server/configure/#names-of-the-federates-computers) shows names instead; a program
  that embeds the server can also use a source of its own
  ([when other processes must reach it](/docs/clients/embedded/#when-other-processes-must-reach-it)), and
  an RTI inside your process gives the host name of its computer.
* A FOM module named by a URL with credentials, such as `https://user:password@host/fom.xml`, is shown as
  `https://***@host/fom.xml` wherever the RTI shows its designator (4.1.4.2): in the MOM, in exceptions,
  in the log and in the administration API. The module is still read with the URL as given.
* Over `tls://` and `wss://`, without trust anchors in effect, Connect fails on the federate side when a
  line of the additional settings may be the trust anchors written wrong, where 4.2 lets settings that
  cannot be used pass
  ([connection settings](/docs/clients/rust/#connection-settings)).

A few of the choices, to show what a row settles:

* The 14 services that read a switch (10.34 and the others) answer during a save, as their subclauses
  say, while the official Java and C++ APIs declare `SaveInProgress` for them.
* `HLAreportServiceFile` is Conditional, as in the MIM document, where Table 8 of clause 11 says Static:
  the document is what federates load.
* A byte order mark in an `HLAunicodeString` is an ordinary character, U+FEFF, and does not change the
  byte order of what follows (1516.2 4.14.4).

A test of the repository, `conformance.rs`, reads the page: it fails when the page cites a test that no
longer exists, or when a row of the tables of choices, exceptions and deviations cites none.

## The Java client

[`docs/CONFORMANCE.md`](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md) of the
[Java client](/docs/clients/java/), at release 0.1.5, is about what happens inside the library: the
standard Java API, the conversion of arguments and callbacks, logical times, the encoding helpers, threads
and the life of an ambassador. What a service does is for the RTI to decide; with MicroRTI, the page above
says it.

| Section | What it holds |
| --- | --- |
| [What the library claims](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#what-the-library-claims) | the package `hla.rti1516_2025` as the standard publishes it, every method of `RTIambassador` and every callback with exactly the exceptions of its signature, `RtiFactoryFactory` under the name `MicroRTI`, the two standard time types, the encoding helpers, the threads of 12.8, and the Federate Protocol through the Rust client |
| [Declared limits](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#declared-limits) | among them Java 11 and the eight platforms of the jar, Evoke Callback and `Thread.interrupt()`, and services without a time limit of their own |
| [What the library adds to the standard API](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#what-the-library-adds-to-the-standard-api) | `MicroRtiAmbassador`, `EmbeddedRti` and the address `embedded:`, `FomUrlPolicy` and the system properties, all in `org.microrti` |
| [Choices where the standard leaves room](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#choices-where-the-standard-leaves-room) | by subject: services and their arguments, FOM module designators, callbacks and threads, the life of an ambassador, collections, logical times, encoding helpers |
| [Exceptions that cannot occur](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#exceptions-that-cannot-occur) | exceptions the library never raises itself, such as `InvalidOrderType`, which a Java enumeration cannot produce |
| [Known deviations](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#known-deviations) | for example: a FOM module file that the library cannot read is reported before exceptions that only the RTI can know, since the file has to be read to be sent; and the library registers no `HLAauthorizer`, since authorisation is the RTI's |
| [Inconsistencies noticed in the standard](https://github.com/microrti/microrti-java/blob/v0.1.5/docs/CONFORMANCE.md#inconsistencies-noticed-in-the-standard) | editorial points of the Java API and of its clause, 12.11 |

`ConformancePageTest`, in the Java repository, checks that page the same way, and also that its other
links lead somewhere.

## The C++ client

[`docs/CONFORMANCE.md`](https://github.com/microrti/microrti-cpp/blob/v0.2.0/docs/CONFORMANCE.md) of the
[C++ client](/docs/clients/cpp/), at release 0.2.0, does the same for the standard C++ API: what the library
claims, its limits, what it adds in the namespace `microrti`, its choices (services and their arguments, FOM
module designators, callbacks and threads, the life of an ambassador, logical times, encoding helpers), its
known deviations, and the inconsistencies of the C++ API. A script of that repository,
`tools/check_conformance.py`, run with its tests, fails when the page cites a test that does not exist.

## What these pages are not

They are what the project says of itself, checked by its own tests. No conformance test of clause 13 has
been run, and the runs with clients of other origins cover part of the services only
([certification and testing](/docs/evaluate/status-and-limits/#certification-and-testing)). The
[compliance matrix](/docs/reference/compliance/) is the mechanical view: every service of 1516.1 with the
tests that name it.

## Next steps

* [Status and limits](/docs/evaluate/status-and-limits/): the version, what is and is not implemented, and
  how MicroRTI is tested.
* [Compliance matrix](/docs/reference/compliance/): every service, with its status.
* [Questions and answers](/docs/evaluate/faq/): short answers before you commit.
