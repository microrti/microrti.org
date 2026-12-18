---
title: "Gateways"
seoTitle: "Gateways to HLA 4: DIS simulators in an HLA federation | MicroRTI"
weight: 35
description: "Gateways bring simulators that do not speak HLA into an HLA 4 federation on MicroRTI without changing them: a DIS to HLA gateway on the RPR FOM 2.0."
---

# Gateways

Not every simulator speaks HLA. A gateway is a federate that speaks another protocol on its other side
and translates between the two, so that a simulator joins an HLA 4 federation as it is, without a line of
it changing.

| Gateway | Other side | Source and download |
| --- | --- | --- |
| [DIS gateway](/docs/gateways/dis/) | DIS (IEEE 1278.1), versions 6 and 7, older ones tolerated, through the RPR FOM 2.0 | [microrti-dis-gateway](https://github.com/microrti/microrti-dis-gateway), [binaries](https://github.com/microrti/microrti-dis-gateway/releases), [crates.io](https://crates.io/crates/microrti-dis-gateway) |

Each gateway has its own repository and its own versions, and is built on the published MicroRTI crates,
like any other federate.
