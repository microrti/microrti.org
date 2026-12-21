---
title: "Getting started"
seoTitle: "Getting started with an HLA 4 RTI | MicroRTI"
weight: 10
description: "Where to begin with MicroRTI, the open-source HLA 4 RTI: install the server, take a five-minute tour, write a federate in Rust or Python, or migrate."
---

# Getting started

This section takes you from nothing to a running HLA 4 federation. In HLA, separate programs called
federates run one simulation together through a Run-Time Infrastructure (RTI); MicroRTI is such an RTI.
No previous HLA experience is assumed. A separate section explains
[what HLA simulation is](/docs/learn/), in plain words.

## Choose your path

| You want to | Go to |
| --- | --- |
| Install the `microrti` server and `microrti-cli` on macOS, Windows or Linux | [Install and run the RTI](/docs/start/install/) |
| See a federation at work before writing any code | [A five-minute tour](/docs/start/tour/) |
| Write a federate in Rust | [Your first federate in Rust](/docs/start/first-federate-rust/) |
| Write a federate in Python | [Your first federate in Python](/docs/start/first-federate-python/) |
| Bring federates written for HLA Evolved (IEEE 1516-2010) | [Coming from HLA Evolved](/docs/start/from-hla-evolved/) |
| Write a federate in Java with the standard HLA 4 API | [Java client](/docs/clients/java/#a-first-federation) |
| Write a federate in C++ with the standard HLA 4 API | [C++ client](/docs/clients/cpp/) |

## What you need

* To run the RTI: a prebuilt binary for macOS, Windows or Linux on x86-64 or ARM64, or Rust 1.88 or
  later to build it.
* For a federate in Rust: Rust 1.88 or later.
* For a federate in Python: CPython 3.11 or later. A source build of the package also needs Rust 1.88 or
  later.
* For a federate in Java: Java 11 or later.
* For the five-minute tour: the RTI, and Rust 1.88 or later to install the example federates. Its
  variant [without Rust](/docs/start/tour/#without-rust) needs CPython 3.11 or later instead.
