---
title: "Status and limits"
seoTitle: "MicroRTI HLA 4 RTI: status, limits, platforms, licence"
weight: 10
description: "Where MicroRTI stands: its version and age, platforms, what is and is not implemented, deviations from the standard, how it is tested, support and licence."
---

# Status and limits

This page is for deciding whether MicroRTI fits a programme. It gives the current version and how
versions change, and the platforms with published binaries. It says what is implemented and what is not,
where it departs from the standard, how it is checked in place of a certification, and where to get help.

## Current version

MicroRTI 0.8.1 was released on 24 December 2026. The clients that go with it, built on the 0.8.1
crates, are the Python client 0.7.1 and the Java client 0.1.3. Each client has version numbers of its
own, and its release notes name the crates it is built on. The [changelog](https://github.com/microrti/microrti/blob/main/CHANGELOG.md)
lists every change.

The project is recent. Its first public release, 0.1.0, was published on GitHub on 30 November 2026, and
0.8.1 is the eighteenth. Releases come often, and until 1.0 a minor release may break APIs.

The project follows Semantic Versioning. Every crate of the repository has the same version, and a client
and a server of the same version always work together. Before 1.0, an incompatible change raises the minor
number (0.6 to 0.7) and a compatible one the patch number. These count as incompatible:

* the public Rust API of any crate;
* the command line options of `microrti` and `microrti-cli`, and the keys of the RID file;
* the format of the files of [federation saves](/docs/server/federation-saves/): a save written by one
  format is not read by another, and there is no migration.

The changelog marks each incompatible change as **Breaking** (**Incompatible** in the entries of 0.5.0
and earlier). 0.7.0 had several, most of them in the administration API; 0.7.1 to 0.7.3 have none.
0.8.0 has one, for Rust programs that host the server: `Rid`, `ServerSettings` and `ServerConfig` have new
public fields, so code that names every field of one must add them or end with `..Default::default()`. RID
files and command lines need no change. 0.8.1 has none.

The Federate Protocol is fixed by the standard and does not change between versions. The crates need
Rust 1.88 or later. A later release may raise that to a Rust version at least six months old, and the
changelog says so.

## Platforms and downloads

Release 0.8.1 on GitHub has binaries of `microrti` and `microrti-cli`, in separate archives, for:

| System | Processors |
| --- | --- |
| macOS | Intel (x86-64), Apple Silicon (ARM64) |
| Windows | x86-64, ARM64 |
| Linux, glibc | x86-64, ARM64 |
| Linux, statically linked with musl | x86-64, ARM64 |

Shell and PowerShell installers, SHA-256 sums and the source archive come with them. The crates are on
[crates.io](https://crates.io/crates/microrti). The [Python package](https://pypi.org/project/microrti/)
has wheels for CPython 3.11 or later on the same eight system and processor pairs, and a source
distribution. The [Java client](/docs/clients/java/#installation) is one jar on Maven Central with a native
library for each of these pairs. [Install and run the RTI](/docs/start/install/) gives the commands.

Continuous integration runs the full tests of the Rust workspace on Ubuntu 24.04 and on Windows x86-64 (there
without those that send signals), and checks that the workspace still compiles with Rust 1.88. On macOS
(Intel and ARM), Windows (x86-64 and ARM64) and ARM64 Linux, it starts the server and checks that `microrti-cli` reaches it.

## What is implemented

The RTI implements every service of clauses 4 to 10 of IEEE 1516.1-2025: federation, declaration, object,
ownership, time and data distribution management, and the support services. It also implements the
Management Object Model of clause 11, save and restore of the whole federation execution, and the four
transports of the Federate Protocol with session resume. It reads, checks and merges FOM modules as IEEE
1516.2-2025 describes, in the 2025 format and in the 2010 one.

The [compliance matrix](/docs/reference/compliance/) lists every service with its status and the tests
that name it. It is a text search over the source tree, not a certificate. The
[state of the implementation](/docs/reference/overview/#state-of-the-implementation) says what is
established and what is not. A few points depart from the standard or settle what it leaves open:
[deviations and choices](#deviations-and-choices) gives the main ones, and
[conformance claims and choices](/docs/evaluate/conformance/) all of them, with a test for each.

Around the RTI, the server has an HTTP [administration API](/docs/reference/admin-api/), the operator tool
`microrti-cli` and an [administration page](/docs/server/admin-page/) for browsers. The project has
clients in Rust, Python and Java, the Java one on the standard HLA 4 Java API; for C++, federates use
Pitch FedProClient, an open-source third-party client ([clients](/docs/clients/)).

## What is not implemented

* Logical time of your own. The RTI creates federation executions in the two standard time types only,
  `HLAinteger64Time` and `HLAfloat64Time`, although 4.1.5 allows a federation to bring its own. The Rust,
  Python and Java clients can join such a federation execution on another RTI
  ([logical time, explained](/docs/learn/time/#the-two-time-representations)); that has not been tried
  against an RTI of another origin.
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

The [state of the implementation](/docs/reference/overview/#state-of-the-implementation) lists the
remaining points.

## Deviations and choices

MicroRTI 0.8.1 departs from the text of the standard in three places, each on purpose:

* `HLAfederateHost` (clause 11, Table 19) is by default the IP address of the peer, not a host name: every
  federate can read it. The setting [`federate_host_names`](/docs/server/configure/#names-of-the-federates-computers)
  shows names instead; an RTI inside your process gives the host name of its computer.
* The credentials of a FOM module named by URL (`https://user:password@host/fom.xml`) show as `***`
  wherever the RTI shows the designator (4.1.4.2): MOM, exceptions, log and administration API.
* Connect over `tls://` and `wss://` (4.2). On the federate side, when no trust anchors are in effect, a
  line of the additional settings that may be the trust anchors written wrong makes Connect fail with
  `ConnectionFailed`. Ignoring it could silently drop the check of the RTI certificate.

Where the standard is silent or contradicts itself, MicroRTI made choices. These are the ones a programme
meets first:

* Management Object Model (clause 11). Service reporting gives a null callback model, in the first
  record of a log and in the report of Connect: the Federate Protocol does not send it to the RTI
  (12.13.3.2). `HLAreportServiceFile` follows the MIM document (Conditional) rather than Table 8 (Static).
* MOM parameter `HLAuniversal`. Tables 9 and 20 of clause 11 have it, the MIM document does not. Annex G
  and 11.6 disagree on which of the two prevails. MicroRTI follows the MIM document.
* Read services of the switches (clause 10). All 14 answer during a save, as their subclauses say,
  whereas the Java and C++ APIs of the standard declare `SaveInProgress` for them.
* Authorisation. A password per federation execution is an extension of the predefined authorizer
  `HLAauthorizer` (12.6), which has one password.
* Logical time. The RTI has only the two standard time types (see above).

[Conformance claims and choices](/docs/evaluate/conformance/) presents the two pages that list them all,
each with its clause, its reason and a test: 102 choices for the RTI and the Rust crates, and those of the
Java client. The
[engine README at 0.8.1](https://github.com/microrti/microrti/blob/v0.8.1/crates/microrti-engine/README.md#mom-what-the-standard-leaves-open-and-what-is-not-verified)
gives every MOM choice in detail, with the points that are not verified.

## Certification and testing

MicroRTI is not certified. No formal conformance test has been run, and the "HLA Conforming" label needs
test results certified by a recognised authority (IEEE 1516.1-2025, 13.2). This is what exists instead:

* More than 2 300 tests in the Rust workspace. They drive the engine through its public API and the server
  over its four transports. The Python and Java clients have tests of their own.
* Campaigns of generated hostile input: broken Federate Protocol streams, service requests built from the
  protobuf schema, damaged FOM modules, encoded values and save files. None of them may make MicroRTI panic
  or wait without end.
* An audit of each clause against the standard, with tests that were checked by breaking the engine on
  purpose.
* Written claims, limits and choices, each choice with its clause and a test that fails if the behaviour
  changes ([conformance claims and choices](/docs/evaluate/conformance/)).
* Scripted scenarios that a third-party client, Pitch FedProClient, passes in Java on all four transports
  and in C++ over TCP. The Java scenario also passes with the project's own
  [Java client](/docs/clients/java/#what-has-been-tested), on the four transports and with the certificate
  of the server checked against a trust anchor. A weekly GitHub workflow runs them against a server built
  from the main branch, the Java client in its latest release; its
  [runs](https://github.com/microrti/microrti/actions/workflows/interop.yml) are public.
* A scenario of 24 steps that the Rust client passed against MicroRTI and against Pitch pRTI Free
  5.5.10 through its Federate Protocol server ([`interop/other-rti`](https://github.com/microrti/microrti/blob/main/interop/other-rti/README.md)).

The third-party scenarios use two federates at most, and leave some services out; the
[state of the implementation](/docs/reference/overview/#state-of-the-implementation) lists which.

## Your federates are not tied to MicroRTI

Java and C++ federates are written against the standard HLA 4 APIs. Every client, MicroRTI's own Rust,
Python and Java ones included, speaks only the standard Federate Protocol to the RTI. A federate can therefore
join another RTI that serves that protocol, with its FOM modules. This has been tried with one other RTI
so far, Pitch pRTI Free, on a 24-step scenario
([questions and answers](/docs/evaluate/faq/#can-microrti-federates-join-another-rti)).

pRTI is a trademark of Pitch Technologies; MicroRTI is not affiliated with Pitch.

## Support

Questions and bug reports go to the
[issue tracker on GitHub](https://github.com/microrti/microrti/issues); the repository has no discussion
board. [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/#report-a-problem) says what to put
in a report. For what does not belong in public, write to
[contact@microrti.org](mailto:contact@microrti.org).

To report a vulnerability, do not open an issue: use the private reporting of GitHub, for
[MicroRTI](https://github.com/microrti/microrti/security/advisories/new) or for
[the Python client](https://github.com/microrti/microrti-python/security/advisories/new).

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
