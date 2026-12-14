---
title: "Monte-Carlo runs and designs of experiments"
seoTitle: "Monte-Carlo simulation with an HLA federation | MicroRTI"
weight: 25
description: "Running an HLA federation many times, as fast as possible and with the same results: what has been published, what it asks of an RTI, what MicroRTI offers."
---

# Monte-Carlo runs and designs of experiments

A Monte-Carlo campaign runs the same simulation hundreds or thousands of times with other random
seeds, and studies the spread of the results. A design of experiments chooses the combinations of
parameters to run so that few runs tell which parameters matter. This page
looks at doing that with an HLA federation: when it is worth it, what has been published about it, what
it asks of the RTI, and what MicroRTI offers for it.

## When a campaign needs a federation

Most campaigns run one program. Data farming is the practice of running a model over a large space of
inputs to map how its results respond. The data farming work of NATO, carried by the task groups MSG-088
and MSG-124 and their successors, runs standalone models, many of them agent-based, thousands of times on
computing clusters ([Horne and Schwierz, 2016](https://www.mdpi.com/2075-1680/5/1/8);
[Huber et al., 2019](https://www.informs-sim.org/wsc19papers/239.pdf)). In engineering, co-simulation plays that part with
FMI (Functional Mock-up Interface, a standard for exchanging models as components) and SSP (System
Structure and Parameterization, a standard for assembling them into a system). A common way to describe
uncertain parameters for it is being written ([OpenSCALING, 2025](https://itea4.org/index.php/project/workpackage/deliverable/document/download/745/UQ_Draft.pdf)).

A federation becomes necessary when the models cannot be put into one program. A maritime missile
defence study by five nations ran its national models as a geographically distributed HLA federation,
because most of them could not be released to the other countries
([van den Berg et al., 2009](https://publications.tno.nl/publication/106438/lDw6ok/berg-2009-execution.pdf)).
A US Navy test bed for the LPD 17 ship planned 1 600 runs of an HLA federation that did not run in real
time and included tactical hardware and software ([Ortiz, 2006](https://ndia.dtic.mil/wp-content/uploads/2006/test/ortiz.pdf)).
The data farming summary cited above states the need in one sentence: "We need to make models
interoperable with other models and easily data farmable."

## Signals from the HLA community

HLA time management was designed from the start for simulations that run as fast as possible as well as
for real-time ones, with repeatability as a goal for analytic models
([Fujimoto and Weatherly](https://sites.cc.gatech.edu/computing/pads/PAPERS/HLA_Time_Mgmt_DIS.pdf);
[Fujimoto](https://sites.cc.gatech.edu/computing/pads/PAPERS/Zero_Lookahead_and_Repeatability.pdf)).
It is now reaching the reference FOM of training simulation. Version 3 of the RPR FOM
(SISO-STD-001.1-2025) adds a mode that runs as fast as possible under HLA time management, which its
authors present as suited to analysis, planning and Monte-Carlo simulation
([Möller and Karlsson, 2026](https://onearc.com/wp-content/uploads/2026/02/2026_SIW_21_Submission.pdf)).
The HLA 4 tutorial given at I/ITSEC 2024 lists Monte-Carlo runs as fast as possible among the uses of
time management ([Möller and Antelius, 2024](https://antelius.github.io/papers/Tutorial_24T53_Introduction_to_HLA4.pdf)).

## What a campaign asks of the RTI

Of the accounts cited above, the missile defence study gives the most detail, and it points at three
needs.

The same inputs must give the same result: otherwise the spread of the results measures the federation
as much as the model. The study made every federate time-regulating and time-constrained and
stamped its interactions. This is conservative time management: a federate advances only when no
message stamped earlier can still reach it, so nothing ever has to be undone. The study noted that
it makes the runs slower.

The runs must go on with nobody watching. The study ran for at least 48 hours with hundreds of runs. Its
authors wrote a controller federate that started and stopped each run with synchronization points and sent the scenario,
the run number and the seeds to the federates. The LPD 17 team worked on automating its runs to need
fewer operators.

Many runs must fit in the time available. With conservative time management, the time each step costs
in coordination adds up over thousands of steps and thousands of runs.

## What MicroRTI offers

Logical time costs little. The figures below were measured with MicroRTI 0.5.0, by a measuring
program that is not published; [Speed and footprint](/docs/evaluate/performance/) gives the conditions.
On that machine (8 cores, 16 GB), with MicroRTI 0.5.0, 4 federates that each send one timestamped
interaction per step make 2 300 steps per second, and 16 federates 325. With MicroRTI 0.5.0 and 4
federates, a federate that computes for 1 ms per step pays about 0.45 ms of coordination per step.

Every run gives the same results. The engine is deterministic, and
[getting the same results every run](/docs/learn/time/#getting-the-same-results-every-run) lists the four
rules under which every federate receives the same timestamped messages and the same grants in every
run. In the measurements of [Speed and footprint](/docs/evaluate/performance/#logical-time), every
federate was checked at every step: it had all the messages of the step before its grant, and all the
federates computed the same sums.

Each run can have an RTI of its own, or none at all. The MicroRTI 0.5.0 server started in 14 ms and
took 8.6 MB of memory, so each run can have its own, started and stopped by whatever drives the
campaign. When all the federates of a run are in one Rust process or one Python process, an RTI inside
your process can replace the server ([an RTI inside your process](/docs/clients/embedded/)).

Runs can go in parallel. This was measured with MicroRTI 0.5.0, on the same machine and with the same
versions as [Speed and footprint](/docs/evaluate/performance/#test-conditions), by the same unpublished
program, but the figures below are not on that page. Each run is a federation of 4 federates over 10 000 steps, where every
federate sends one timestamped interaction per step. Runs were started one at a time, then 8 at a time:

| How the runs are started | Computation per federate and step | Runs per hour, one at a time | Runs per hour, 8 at a time |
| --- | --- | --- | --- |
| One server for all the runs | none | 640 | 940 |
| One server per run | none | 640 | 1 010 |
| An RTI inside the process of each run | none | 1 880 | 4 880 |
| One server for all the runs | 0.5 ms | 305 | 566 |
| One server per run | 0.5 ms | 305 | 603 |
| An RTI inside the process of each run | 0.5 ms | 528 | 880 |

Each pass started the runs together and timed them from the start of the servers to the end of the
last run, connections and joins included. Runs per hour is the number of runs times 3 600, divided by
that time in seconds. The table gives the median of three passes with MicroRTI 0.5.0, to three
significant figures. In every run, every federate passed the per-step checks described in
[Speed and footprint](/docs/evaluate/performance/#logical-time).
With 8 runs at a time, 32 federates and their RTIs share the 8 cores. The gain over one run at a time
comes from filling the cores. The machine is the limit, since one server for all the runs does almost as
well as one server per run. Runs are independent of each other, so more machines can take more
of them; that was not measured here.

The services a campaign controller needs are there. Synchronization points start each run together
([synchronization points](/docs/learn/concepts/#synchronization-points)), and interactions hand out
parameters and seeds. Federation save and restore go back to a saved state, for example the end of a
common start-up phase, instead of starting every run from the beginning
([save and restore](/docs/learn/concepts/#save-and-restore)). MicroRTI implements all of these services;
with save and restore, each federate saves and restores its own state.

## From one model to a federation

A model that runs in campaigns usually comes with a harness of its own: code that sets the parameters and
the seed, runs the model and collects the results. If the model later has to join a federation, that
harness has to be rebuilt around HLA. Written as a federate from the start, the same code serves both. In the campaign it runs at full speed with an RTI of its own or an RTI inside its process. In the
federation it joins the shared RTI over the network, and the parameters and seeds that the harness passed
by hand travel as HLA interactions.

## What MicroRTI does not provide

* An experiment controller. What chooses the parameters, starts the runs and collects the results is
  yours to write.
* Figures for your models. The measurements were made with federates that compute almost nothing, on one
  machine; a real model sets its own pace.
* Federates that advance in logical time. A federate written for real time, paced by the wall clock, has
  to be changed to advance with Time Advance Request (8.8) or its variants.
* Certification. MicroRTI has not been through a formal conformance test
  ([status and limits](/docs/evaluate/status-and-limits/#certification-and-testing)).

## Next steps

* [Logical time, explained](/docs/learn/time/)
* [Speed and footprint](/docs/evaluate/performance/)
* [An RTI inside your process](/docs/clients/embedded/)
