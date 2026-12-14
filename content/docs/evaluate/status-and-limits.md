---
title: "Status and limits"
seoTitle: "MicroRTI status: version, platforms, limits, licence"
weight: 10
description: "Where MicroRTI stands: the current version and its versioning rules, platforms and binaries, what is and is not implemented, how it is tested, and its licence."
---

# Status and limits

This page is for deciding whether MicroRTI fits a programme. It gives the current version and how
versions change, the platforms with published binaries, what is implemented and what is not, how it is
checked in place of a certification, and where to get help.

## Current version

MicroRTI 0.7.0 was released on 11 December 2026. The Python client that goes with it is version 0.5.0,
built on the 0.7.0 crates. The [changelog](https://github.com/microrti/microrti/blob/main/CHANGELOG.md)
lists every change.

The project follows Semantic Versioning. Every crate of the repository has the same version, and a client
and a server of the same version always work together. Before 1.0, an incompatible change raises the minor
number (0.6 to 0.7) and a compatible one the patch number. These count as incompatible:

* the public Rust API of any crate;
* the command line options of `microrti` and `microrti-cli`, and the keys of the RID file;
* the format of the files of [federation saves](/docs/server/federation-saves/): a save written by one
  format is not read by another, and there is no migration.

The changelog marks each incompatible change as **Breaking**. 0.7.0 has several, most of them in the
administration API. The Federate Protocol is fixed by the standard and does not change between versions.
The crates need Rust 1.88 or later. A later release may raise that to a Rust version at least six months
old, and the changelog says so.

## Platforms and downloads

Release 0.7.0 on GitHub has binaries of `microrti` and `microrti-cli`, in separate archives, for:

| System | Processors |
| --- | --- |
| macOS | Intel (x86-64), Apple Silicon (ARM64) |
| Windows | x86-64, ARM64 |
| Linux, glibc | x86-64, ARM64 |
| Linux, statically linked with musl | x86-64, ARM64 |

Shell and PowerShell installers, SHA-256 sums and the source archive come with them. The crates are on
[crates.io](https://crates.io/crates/microrti). The [Python package](https://pypi.org/project/microrti/)
has wheels for CPython 3.11 or later on the same eight system and processor pairs, and a source
distribution. [Install and run the RTI](/docs/start/install/) gives the commands.

Continuous integration runs the full tests of the Rust workspace on Ubuntu 24.04, and checks that the
workspace still compiles with Rust 1.88. On macOS (Intel and ARM), Windows (x86-64 and ARM64) and ARM64
Linux, it starts the server and checks that `microrti-cli` reaches it.

## What is implemented

The RTI implements every service of clauses 4 to 10 of IEEE 1516.1-2025: federation, declaration, object,
ownership, time and data distribution management, and the support services. It also implements the
Management Object Model of clause 11, save and restore of the whole federation execution, and the four
transports of the Federate Protocol with session resume. It reads, checks and merges FOM modules as IEEE
1516.2-2025 describes, in the 2025 format and in the 2010 one.

The [compliance matrix](/docs/reference/compliance/) lists every service with its status and the tests
that name it. It is a text search over the source tree, not a certificate. The
[overview](/docs/reference/overview/) says what is established and what is not.

Around the RTI, the server has an HTTP [administration API](/docs/reference/admin-api/), the operator tool
`microrti-cli` and an [administration page](/docs/server/admin-page/) for browsers. The project has
clients in Rust and Python; for Java and C++, federates use the open-source Pitch FedProClient library
([clients](/docs/clients/)).

## What is not implemented

* Logical time of your own. Only the two standard time types, `HLAinteger64Time` and `HLAfloat64Time`,
  are available, although 4.1.5 allows a federation to bring its own.
* Accounts and roles for federates. Authorisation is a global password, plus a password per federation
  execution if you want one ([TLS and authorisation](/docs/server/security/#a-password-per-federation-execution)).
  There are no user accounts, no roles and no client certificates. The administration API has two roles,
  reader and admin, each with its token.
* Earlier HLA editions. MicroRTI speaks only the HLA 4 Federate Protocol and provides no library for the
  APIs of HLA 1.3, IEEE 1516-2000 or HLA Evolved
  ([coming from HLA Evolved](/docs/start/from-hla-evolved/)).
* Saves that survive a restart by default. Without `save_directory`, federation saves are kept in memory and
  lost when the RTI stops.
* Parallel processing of service calls. The engine runs behind one lock and handles one call at a time
  ([speed and footprint](/docs/evaluate/performance/)).

The [state of the implementation](https://github.com/microrti/microrti/blob/main/README.md#state-of-the-implementation)
in the README of the repository, and the
[engine README](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/README.md), list the
remaining points, down to those where the standard is unclear.

## Certification and testing

MicroRTI is not certified. No formal conformance test has been run, and the "HLA Conforming" label needs
test results certified by a recognised authority (IEEE 1516.1-2025, 13.2). This is what exists instead:

* More than 2 200 tests in the Rust workspace. They drive the engine through its public API and the server
  over its four transports. The Python package has tests of its own.
* Campaigns of generated hostile input: broken Federate Protocol streams, service requests built from the
  protobuf schema, damaged FOM modules, encoded values and save files. None of them may make MicroRTI panic
  or wait without end.
* An audit of each clause against the standard, with tests that were checked by breaking the engine on
  purpose.
* Scripted scenarios that a third-party client, Pitch FedProClient, passes in Java on all four transports
  and in C++ over TCP. A GitHub workflow runs them every Monday against a server built from the main
  branch.
* A scenario of 24 steps that the Rust client passed against MicroRTI and against one other RTI that
  serves the Federate Protocol ([`interop/other-rti`](https://github.com/microrti/microrti/blob/main/interop/other-rti/README.md)).

The third-party scenarios use two federates at most, and leave some services out; the README of the
repository lists which.

## Support

Questions and bug reports go to the
[issue tracker on GitHub](https://github.com/microrti/microrti/issues); the repository has no discussion
board. [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/#report-a-problem) says what to put
in a report.

## Licence

MicroRTI is under the [Apache License 2.0](https://github.com/microrti/microrti/blob/main/LICENSE), which
allows commercial use. Some files are IEEE material under a royalty-free licence of their own; the
[`NOTICE`](https://github.com/microrti/microrti/blob/main/NOTICE) file lists them, and
[questions and answers](/docs/evaluate/faq/#what-is-the-licence-can-i-use-microrti-commercially) has the
details.

## Next steps

* [Speed and footprint](/docs/evaluate/performance/): measured figures, with the conditions of the tests.
* [Questions and answers](/docs/evaluate/faq/): short answers before you commit.
* [Compliance matrix](/docs/reference/compliance/): every service, with its status.
* [Install and run the RTI](/docs/start/install/): try it.
