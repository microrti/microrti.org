---
title: "DIS gateway"
seoTitle: "DIS to HLA gateway: DIS simulators in an HLA 4 federation | MicroRTI"
weight: 10
description: "microrti-dis-gateway brings DIS simulators (IEEE 1278.1, versions 6 and 7, older ones tolerated) into an HLA 4 federation on the RPR FOM 2.0, both ways, without changing them."
---

# DIS gateway

Many simulators in service speak DIS, not HLA: flight and vehicle simulators, computer-generated forces,
radio simulators, recorders. Turning one of them into an HLA federate means opening code that is often
decades old, sometimes without its authors or its sources. `microrti-dis-gateway` lets these simulators
join an HLA 4 federation as they are. It listens on the DIS network, joins the federation as one federate,
and translates both ways through the RPR FOM 2.0: DIS entities become HLA objects, HLA objects appear on
DIS as entities, and fire, detonations and radio traffic cross as well.

## Why DIS is still everywhere

**SIMNET (1983).** DARPA started SIMNET, the first network of real-time simulators: tank simulators in
different places shared one battlefield over a network. Its protocol was the starting point of DIS.

**DIS (1993).** Workshops held by the Institute for Simulation and Training of the University of Central
Florida turned that protocol into an open standard, IEEE 1278. Each simulator sends the state of its
entities in fixed-format packets, the PDUs, over UDP to every other one; between two packets the receivers
extrapolate positions (dead reckoning). There is no server: start the simulators on the same network and
they see each other. Version 5 (IEEE 1278.1-1995) and version 6 (IEEE 1278.1a-1998) are still common;
version 7 (IEEE 1278.1-2012) defines 72 PDU types.

**HLA (1990s).** The US Department of Defense designed the [High Level Architecture](/docs/learn/) to go
further than DIS: any kind of simulation, not only real-time vehicles; a data model chosen by each
federation, the FOM, instead of PDUs fixed by the standard; and services for time, ownership and data
distribution through an RTI. HLA became IEEE 1516 in 2000; [HLA 4](/docs/learn/why-hla-4/) is its 2025
edition.

**DIS stayed.** HLA was meant to succeed DIS, but DIS is simple, needs no RTI, and is enough for training
with vehicles and weapons in real time. Simulators kept being written for it, and the ones in service
were rarely rewritten. Exercises that mix DIS and HLA simulators are ordinary.

**The RPR FOM.** To let the two meet, SISO wrote the Real-time Platform Reference FOM, a FOM that carries
the concepts of DIS in HLA. Version 1.0 (1999) followed DIS 5; version 2.0, long used as its "draft 17",
was published in 2015. A gateway between DIS and HLA translates PDUs into objects and interactions of the
RPR FOM, and back.

The choice for a DIS simulator is therefore to rewrite it or to bridge it. The gateway is the second
choice: the simulator stays as it is, and the federation sees it through the RPR FOM.

## What crosses the gateway

| DIS | RPR FOM 2.0 | Direction |
| --- | --- | --- |
| Entity State | `BaseEntity.PhysicalEntity` and the subclass of the entity's type: ground vehicle, aircraft, vessel, munition, human, sensor... | both ways |
| Entity State Update (DIS 7) | updates of a known entity | DIS to HLA |
| Fire | `WeaponFire` | both ways |
| Detonation | `MunitionDetonation` | both ways |
| Transmitter | `EmbeddedSystem.RadioTransmitter` | both ways |
| Signal | `RadioSignal`, encoded audio included | both ways |
| Receiver | `EmbeddedSystem.RadioReceiver` | both ways |

An entity keeps its identifier, type, force, marking, position, orientation, velocity and dead reckoning,
articulated and attached parts, and its appearance (damage, smoke, flames, lights, stance, weapons...).
DIS entities that fall silent too long leave the federation; HLA entities get heartbeats on DIS with
their positions extrapolated. Other PDU types are counted and logged, and never disturb the PDUs around
them.

## Older simulators

A gateway meets simulators from every decade, and some get DIS slightly wrong. The gateway accepts them
instead of dropping their traffic:

- DIS 4 and 5 headers, whatever their padding holds;
- a length field that is 0, too short or too long, zero padding between bundled PDUs, trailing zeros;
- markings with stray octets or unprintable characters;
- per simulator, chosen by site and application: the appearance layout to assume, a dead reckoning
  algorithm, a marking character set, for simulators that fill these fields their own way.

It sends DIS 7 or DIS 6, for networks whose simulators do not read version 7.

## No loops

What the gateway puts on one side never comes back to it from the other: it knows which object belongs
to which side, and recognises the PDUs it sent. Everything it brings from DIS carries a mark, so two
gateways on the same DIS network do not relay each other's traffic in circles.

## Try it

The gateway has binaries for macOS, Windows and Linux, on x86-64 and ARM, on its
[releases page](https://github.com/microrti/microrti-dis-gateway/releases). The installers choose the one
for your system; the RTI installs the same way ([install the RTI](/docs/start/install/)).

```sh
# macOS and Linux
curl --proto '=https' --tlsv1.2 -fsSL https://github.com/microrti/microrti-dis-gateway/releases/latest/download/microrti-dis-gateway-installer.sh | sh
```

```powershell
# Windows
powershell -ExecutionPolicy Bypass -Command "irm https://github.com/microrti/microrti-dis-gateway/releases/latest/download/microrti-dis-gateway-installer.ps1 | iex"
```

With Rust 1.88 or later, `cargo install microrti-dis-gateway` builds it instead. Then, the RTI and the
gateway each in a terminal of its own:

```sh
microrti --listen tcp://127.0.0.1:15164                     # an RTI
microrti-dis-gateway example-config > gateway.toml          # every key, with its default
# edit [hla] fom_modules: the RPR FOM 2.0 modules
microrti-dis-gateway run --config gateway.toml
microrti-dis-gateway inject --to 127.0.0.1:3000             # DIS test traffic for 10 seconds
```

`microrti-dis-gateway dump --port 3000` prints one line per PDU it hears. To see the traffic of `inject` with
it, stop the gateway, start `dump`, then run `inject` in another terminal: a datagram sent to `127.0.0.1`
reaches only one of the programs that share the port.

The RPR FOM 2.0 modules are SISO products and do not come with the gateway: give it the modules you
use. Without a module, `run` stops with `ErrorReadingFOM: Missing modules`. To try the gateway without the
RPR FOM, write a stand-in with `microrti-dis-gateway test-fom > fom.xml` and add `--fom fom.xml` to `run`: it
has the names the gateway uses, with every value opaque, so federates on the real RPR FOM cannot share a
federation with it. The [README of the gateway](https://github.com/microrti/microrti-dis-gateway#readme) describes every
setting, the log and the counters.

## How it is checked

Its tests send every translated PDU type, in DIS 6 and 7, through the gateway and back, run the gateway
against an RTI with a DIS peer, and compare its encoder and decoder with
[open-dis-rust](https://github.com/crhowell3/open-dis-rust), an independent implementation of
IEEE 1278.1: the same fields and the same octets, both ways.

## Limits

- Simulation management PDUs (start, stop, create and remove entity), collisions, emissions, designators,
  IFF and aggregates are not translated yet.
- What the RPR FOM 2.0 has no attribute for does not cross, for example some appearance bits and a
  transmitter's modulation parameters.
- The RPR FOM 2.0 only: the gateway refuses to start in a federation on the RPR FOM 3.0.
- A federation with the gateway in it cannot be saved or restored: the gateway keeps no state to go back to, so
  the save fails at once. Stop the gateway before a save and start it again after. It passes the
  synchronization points of the federation at once, since version 0.2.1.
- No HLA time management: DIS is real time, and so is the gateway.
- IPv4 only on the DIS side.
- One gateway per DIS network: two on the same one would each bring its entities into the federation.
- The dead reckoning algorithms in body axes (6 to 9) are extrapolated as their counterparts in world axes.
- Not verified yet: the mapping between DIS and the RPR FOM against SISO's guidance document, and traffic
  recorded from real older simulators.

The gateway has its own versions: [source](https://github.com/microrti/microrti-dis-gateway),
[releases](https://github.com/microrti/microrti-dis-gateway/releases), [crates.io](https://crates.io/crates/microrti-dis-gateway), [changelog](https://github.com/microrti/microrti-dis-gateway/blob/main/CHANGELOG.md).
