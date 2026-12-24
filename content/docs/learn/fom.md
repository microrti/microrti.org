---
title: "FOM modules"
seoTitle: "HLA FOM example: write a FOM module in XML | MicroRTI"
weight: 14
description: "Write an HLA FOM module in XML step by step: object and interaction classes, data types, dimensions, switches, how modules merge, and the FOM errors of an RTI."
---

# FOM modules

This page is for developers who write the FOM of their federation. It builds a small FOM module in XML,
one table at a time, and checks it on a `microrti` server with the Python client. It then adds a
second module at join time, explains how the RTI merges modules, and shows the four exceptions a module
can cause, with the messages MicroRTI gives.

Clause numbers refer to IEEE 1516.2-2025, the Object Model Template (OMT), unless 1516.1 is named.
[The concepts of HLA, one by one](/docs/learn/concepts/#fom-modules-and-the-mim) gives the ideas in
fewer words.

## What a FOM module is

The Federation Object Model (FOM) is what the federates of a federation agree to exchange: object
classes and their attributes, interaction classes and their parameters, and the data types of their
values. It is written as XML documents in the format of 1516.2, often split into modules: a base module,
then one module per domain or per federate.

The federate that creates a federation execution gives one or more modules. A federate that joins may
add more. The RTI merges them, after the MIM, into the **current FOM** of the federation execution
(IEEE 1516.1-2025, 4.1.4). The RTI keeps only part of it, the FOM Document Data (FDD). The FDD holds the
class trees, the directed interactions, the transportation and order of each attribute and interaction
class, the dimensions, the transportation types, the update rates and the switches. The rest documents the agreement between the
people who write the federates.

## A module, one table at a time

The example describes ships in a harbour: an object class `Ship`, an interaction class `BerthOrder`, a
dimension `Quay` and three data types of its own. Save the complete file, at the end of this section,
as `Harbour.xml`.

### The document and its identification

The root element is `objectModel`, in the namespace of the 2025 edition. The identification table comes
first (4.1). It is documentation: MicroRTI reads the module without checking that this table is
complete.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <modelIdentification>
    <name>Harbour</name>
    <type>FOM</type>
    <version>1.0</version>
    <description>Ships in a harbour and the berths they are given</description>
  </modelIdentification>
```

### An object class and its attributes

Object classes form a tree under `HLAobjectRoot`, which the MIM defines (4.2). `Ship` is a subclass of
it. Its `sharing` says that federates may publish and subscribe it. The class uses the dimension `Quay`,
which then applies to all its attributes (4.5).

```xml
<objects>
  <objectClass>
    <name>HLAobjectRoot</name>
    <objectClass>
      <name>Ship</name>
      <sharing>PublishSubscribe</sharing>
      <dimensions>
        <dimension>Quay</dimension>
      </dimensions>
      <semantics>A ship in the harbour</semantics>
      <attribute>
        <name>Name</name>
        <dataType>HLAunicodeString</dataType>
        <updateType>Static</updateType>
        <updateCondition>NA</updateCondition>
        <valueRequired>true</valueRequired>
        <ownership>NoTransfer</ownership>
        <sharing>PublishSubscribe</sharing>
        <transportation>HLAreliable</transportation>
        <order>Receive</order>
        <semantics>The name of the ship</semantics>
      </attribute>
      <attribute>
        <name>Position</name>
        <dataType>Position</dataType>
        <updateType>Periodic</updateType>
        <updateCondition>1/s</updateCondition>
        <valueRequired>true</valueRequired>
        <ownership>DivestAcquire</ownership>
        <sharing>PublishSubscribe</sharing>
        <transportation>HLAbestEffort</transportation>
        <order>Receive</order>
        <semantics>Where the ship is</semantics>
      </attribute>
      <attribute>
        <name>Status</name>
        <dataType>ShipStatus</dataType>
        <updateType>Conditional</updateType>
        <updateCondition>On change</updateCondition>
        <valueRequired>true</valueRequired>
        <ownership>NoTransfer</ownership>
        <sharing>PublishSubscribe</sharing>
        <transportation>HLAreliable</transportation>
        <order>TimeStamp</order>
        <semantics>Whether the ship is under way or berthed</semantics>
      </attribute>
    </objectClass>
  </objectClass>
</objects>
```

Each attribute fills the columns of the attribute table (4.5):

| Element | Meaning | In `Ship` |
| --- | --- | --- |
| `dataType` | how the value is encoded | a standard type and two of the module's own |
| `updateType`, `updateCondition` | when the owner sends a new value: `Static`, `Periodic` (with a rate), `Conditional` (with the condition) | `Name` never changes; `Position` once a second; `Status` when it changes |
| `valueRequired` | whether a federate that registers a ship must see that the attribute gets a value | `true` for all three |
| `ownership` | whether ownership may move: `Divest`, `Acquire`, `DivestAcquire` or `NoTransfer` | only `Position` may move, for example to a pilot federate |
| `sharing` | `Publish`, `Subscribe`, `PublishSubscribe` or `Neither` | all three both ways |
| `transportation` | a transportation type: reliable or best effort | `Position` is best effort: a lost value is replaced a second later |
| `order` | `Receive` (as it arrives) or `TimeStamp` (in logical time order) | `Status` changes in logical time |

Of these, the RTI must keep only transportation and order (IEEE 1516.1-2025, 4.1.4). MicroRTI also keeps
the data types: `microrti-cli` uses them to decode the values it shows.

### An interaction class and its parameters

Interaction classes form a tree under `HLAinteractionRoot` (4.3). An interaction has one transportation
and one order for the whole class, and parameters that carry the details (4.6).

```xml
<interactions>
  <interactionClass>
    <name>HLAinteractionRoot</name>
    <interactionClass>
      <name>BerthOrder</name>
      <sharing>PublishSubscribe</sharing>
      <dimensions>
        <dimension>Quay</dimension>
      </dimensions>
      <transportation>HLAreliable</transportation>
      <order>TimeStamp</order>
      <semantics>The harbour master gives a ship a berth</semantics>
      <parameter>
        <name>Ship</name>
        <dataType>HLAunicodeString</dataType>
        <semantics>The name of the ship</semantics>
      </parameter>
      <parameter>
        <name>Berth</name>
        <dataType>BerthNumber</dataType>
        <semantics>The berth it goes to</semantics>
      </parameter>
    </interactionClass>
  </interactionClass>
</interactions>
```

`BerthOrder` is sent in timestamp order, so a federate that wants it in that order must be
time-constrained ([HLA time management](/docs/learn/time/)).

### A dimension

A dimension is an axis of integers, from 0 up to its upper bound excluded, used to filter traffic with
regions (4.7). `Quay` has ten values, one per berth. The normalization function says how a federate maps
a berth number onto the axis; `linear` is one of the functions of Annex B. `Excluded` means that a region
which gives no range for `Quay` is not filtered on it.

```xml
<dimensions>
  <dimension>
    <name>Quay</name>
    <inputDataTypes>
      <dataType>BerthNumber</dataType>
    </inputDataTypes>
    <inputDataDescription>NA</inputDataDescription>
    <upperBound>10</upperBound>
    <normalization>linear (BerthNumber, 0, 9)</normalization>
    <outputDataSemantics>The berth a ship or an order is about</outputDataSemantics>
    <value>Excluded</value>
  </dimension>
</dimensions>
```

### Transportation types and order

`HLAreliable` and `HLAbestEffort` come from the MIM. A module may declare transportation types of its own
in a `transportations` table, each reliable or not (4.11). The order of an attribute or interaction is
`Receive` or `TimeStamp`; the RTI applies them as clause 8 of 1516.1 describes.

### Switches

The switches table sets how the RTI behaves for this federation execution (4.13). This module sets one:
when a federate vanishes without resigning, the RTI cancels its pending ownership acquisitions, deletes
the objects it may delete and divests the rest of its attributes. A switch that no module of Create Federation Execution sets is
disabled, except this one, whose default is the value used here (4.13.3).

```xml
<switches>
  <automaticResignAction resignAction="CancelThenDeleteThenDivest"/>
</switches>
```

Four switches are fixed when the federation execution is created
([switches fixed at creation](/docs/learn/why-hla-4/#switches-fixed-at-creation)).

### Data types

The module defines three data types (4.14) on top of those of the MIM:

* `BerthNumber`, a simple type: a 32-bit big-endian integer with a meaning of its own.
* `ShipStatus`, an enumerated type with two values.
* `Position`, a fixed record of two 64-bit floating-point fields.

```xml
<dataTypes>
  <simpleDataTypes>
    <simpleData>
      <name>BerthNumber</name>
      <representation>HLAinteger32BE</representation>
      <units>NA</units>
      <resolution>1</resolution>
      <accuracy>Perfect</accuracy>
      <semantics>The number of a berth, from 0 to 9</semantics>
    </simpleData>
  </simpleDataTypes>
  <enumeratedDataTypes>
    <enumeratedData>
      <name>ShipStatus</name>
      <representation>HLAinteger32BE</representation>
      <semantics>What a ship is doing</semantics>
      <enumerator>
        <name>UnderWay</name>
        <value>0</value>
      </enumerator>
      <enumerator>
        <name>Berthed</name>
        <value>1</value>
      </enumerator>
    </enumeratedData>
  </enumeratedDataTypes>
  <fixedRecordDataTypes>
    <fixedRecordData>
      <name>Position</name>
      <encoding>HLAfixedRecord</encoding>
      <semantics>A position in the harbour, in metres from the harbour office</semantics>
      <field>
        <name>East</name>
        <dataType>HLAfloat64BE</dataType>
        <semantics>Metres to the east</semantics>
      </field>
      <field>
        <name>North</name>
        <dataType>HLAfloat64BE</dataType>
        <semantics>Metres to the north</semantics>
      </field>
    </fixedRecordData>
  </fixedRecordDataTypes>
</dataTypes>
```

`HLAunicodeString`, `HLAinteger32BE` and `HLAfloat64BE` need no definition: the MIM has them.

### The other tables

A module may also have these tables. The example needs none of them.

| Table | Clause | What it holds |
| --- | --- | --- |
| Directed interactions | 4.4 | which interaction classes may be sent to an instance of which object class (HLA 4) |
| Time representation | 4.8 | the time type federates use. The RTI uses the one named at Create Federation Execution, `HLAfloat64Time` when none is named (IEEE 1516.1-2025, 4.5) |
| User-supplied tags | 4.9 | the data type of the tags that services carry |
| Synchronization points | 4.10 | the labels federates synchronize on |
| Update rates | 4.12 | named maximum rates that a subscriber may ask for |
| Notes | 4.15 | notes that the other tables refer to |

### The complete module

```xml
<?xml version="1.0" encoding="UTF-8"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <modelIdentification>
    <name>Harbour</name>
    <type>FOM</type>
    <version>1.0</version>
    <description>Ships in a harbour and the berths they are given</description>
  </modelIdentification>
  <objects>
    <objectClass>
      <name>HLAobjectRoot</name>
      <objectClass>
        <name>Ship</name>
        <sharing>PublishSubscribe</sharing>
        <dimensions>
          <dimension>Quay</dimension>
        </dimensions>
        <semantics>A ship in the harbour</semantics>
        <attribute>
          <name>Name</name>
          <dataType>HLAunicodeString</dataType>
          <updateType>Static</updateType>
          <updateCondition>NA</updateCondition>
          <valueRequired>true</valueRequired>
          <ownership>NoTransfer</ownership>
          <sharing>PublishSubscribe</sharing>
          <transportation>HLAreliable</transportation>
          <order>Receive</order>
          <semantics>The name of the ship</semantics>
        </attribute>
        <attribute>
          <name>Position</name>
          <dataType>Position</dataType>
          <updateType>Periodic</updateType>
          <updateCondition>1/s</updateCondition>
          <valueRequired>true</valueRequired>
          <ownership>DivestAcquire</ownership>
          <sharing>PublishSubscribe</sharing>
          <transportation>HLAbestEffort</transportation>
          <order>Receive</order>
          <semantics>Where the ship is</semantics>
        </attribute>
        <attribute>
          <name>Status</name>
          <dataType>ShipStatus</dataType>
          <updateType>Conditional</updateType>
          <updateCondition>On change</updateCondition>
          <valueRequired>true</valueRequired>
          <ownership>NoTransfer</ownership>
          <sharing>PublishSubscribe</sharing>
          <transportation>HLAreliable</transportation>
          <order>TimeStamp</order>
          <semantics>Whether the ship is under way or berthed</semantics>
        </attribute>
      </objectClass>
    </objectClass>
  </objects>
  <interactions>
    <interactionClass>
      <name>HLAinteractionRoot</name>
      <interactionClass>
        <name>BerthOrder</name>
        <sharing>PublishSubscribe</sharing>
        <dimensions>
          <dimension>Quay</dimension>
        </dimensions>
        <transportation>HLAreliable</transportation>
        <order>TimeStamp</order>
        <semantics>The harbour master gives a ship a berth</semantics>
        <parameter>
          <name>Ship</name>
          <dataType>HLAunicodeString</dataType>
          <semantics>The name of the ship</semantics>
        </parameter>
        <parameter>
          <name>Berth</name>
          <dataType>BerthNumber</dataType>
          <semantics>The berth it goes to</semantics>
        </parameter>
      </interactionClass>
    </interactionClass>
  </interactions>
  <dimensions>
    <dimension>
      <name>Quay</name>
      <inputDataTypes>
        <dataType>BerthNumber</dataType>
      </inputDataTypes>
      <inputDataDescription>NA</inputDataDescription>
      <upperBound>10</upperBound>
      <normalization>linear (BerthNumber, 0, 9)</normalization>
      <outputDataSemantics>The berth a ship or an order is about</outputDataSemantics>
      <value>Excluded</value>
    </dimension>
  </dimensions>
  <switches>
    <automaticResignAction resignAction="CancelThenDeleteThenDivest"/>
  </switches>
  <dataTypes>
    <simpleDataTypes>
      <simpleData>
        <name>BerthNumber</name>
        <representation>HLAinteger32BE</representation>
        <units>NA</units>
        <resolution>1</resolution>
        <accuracy>Perfect</accuracy>
        <semantics>The number of a berth, from 0 to 9</semantics>
      </simpleData>
    </simpleDataTypes>
    <enumeratedDataTypes>
      <enumeratedData>
        <name>ShipStatus</name>
        <representation>HLAinteger32BE</representation>
        <semantics>What a ship is doing</semantics>
        <enumerator>
          <name>UnderWay</name>
          <value>0</value>
        </enumerator>
        <enumerator>
          <name>Berthed</name>
          <value>1</value>
        </enumerator>
      </enumeratedData>
    </enumeratedDataTypes>
    <fixedRecordDataTypes>
      <fixedRecordData>
        <name>Position</name>
        <encoding>HLAfixedRecord</encoding>
        <semantics>A position in the harbour, in metres from the harbour office</semantics>
        <field>
          <name>East</name>
          <dataType>HLAfloat64BE</dataType>
          <semantics>Metres to the east</semantics>
        </field>
        <field>
          <name>North</name>
          <dataType>HLAfloat64BE</dataType>
          <semantics>Metres to the north</semantics>
        </field>
      </fixedRecordData>
    </fixedRecordDataTypes>
  </dataTypes>
</objectModel>
```

## Create a federation execution with it

This script, `harbour.py`, creates the federation execution `Harbour` from the module and joins it. It
reads back what the RTI made of the module, then encodes values of the module's data types. It needs
the Python client (`pip install microrti`) and a `microrti` server
([install and run the RTI](/docs/start/install/)).

```python
"""Creates the federation execution Harbour from Harbour.xml on an RTI server, then reads it back."""

import sys
from pathlib import Path

from microrti import CallbackModel, FomCodec, ResignAction, RtiAmbassador

FOM = Path(__file__).parent / "Harbour.xml"
address = sys.argv[1] if len(sys.argv) > 1 else "tcp://localhost:15164"

with RtiAmbassador() as rti:
    rti.connect_with_configuration(None, CallbackModel.EVOKED, address)
    rti.create_federation_execution("Harbour", FOM)
    rti.join_federation_execution_with_name("pilot", "harbour", "Harbour")

    # The RTI answers with what it read in the module.
    ship = rti.get_object_class_handle("Ship")
    order = rti.get_interaction_class_handle("BerthOrder")
    quay = rti.get_dimension_handle("Quay")
    print("object class:", rti.get_object_class_name(ship))
    print("interaction class:", rti.get_interaction_class_name(order))
    dimensions = rti.get_available_dimensions_for_object_class(ship)
    print("dimensions of Ship:", [rti.get_dimension_name(d) for d in dimensions])
    print("upper bound of Quay:", rti.get_dimension_upper_bound(quay))

    # The data types of the module, encoded on the federate's side.
    codec = FomCodec(FOM)
    position = codec.encode("Position", {"East": 120.0, "North": -45.5})
    print("Position:", position.hex(), codec.decode("Position", position))
    print("ShipStatus Berthed:", codec.encode("ShipStatus", "Berthed").hex())

    rti.resign_federation_execution(ResignAction.NO_ACTION)
    rti.destroy_federation_execution("Harbour")
    rti.disconnect()
```

```sh
python harbour.py tcp://localhost:15164
```

```text
object class: HLAobjectRoot.Ship
interaction class: HLAinteractionRoot.BerthOrder
dimensions of Ship: ['Quay']
upper bound of Quay: 10
Position: 405e000000000000c046c00000000000 {'East': 120.0, 'North': -45.5}
ShipStatus Berthed: 00000001
```

The RTI knows the classes under their full names, from the root. `Position` takes 16 bytes, two
big-endian floats; `Berthed` is the integer 1 on 32 bits. In Rust, `FomModule::file` gives a module and
`FomCodec` encodes by data type in the same way ([Rust client](/docs/clients/rust/#values-by-fom-data-type-fomcodec)).

While the federation execution exists, `microrti-cli` shows its modules and the merged FOM, read from the
server's [administration API](/docs/server/operate/):

```sh
microrti-cli federation modules Harbour
```

```text
INDEX  DESIGNATOR      SERVICE  FEDERATE  MIM    BYTES
0      HLAstandardMIM  create   1         true   216300
1      Harbour.xml     create   1         false  4905
```

The designator of a module is the file name or the URL the federate gave (IEEE 1516.1-2025, 4.1.4.2).
The MIM comes first, under the designator `HLAstandardMIM`.

## Add a module when joining

A federate may bring a module of its own when it joins. This one, `Tug.xml`, adds a subclass `Tug` to
`Ship`. It names `Ship` without defining it again: a class element with its name only is a scaffolding
definition (clause 3), which points at a class that another module defines.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <modelIdentification>
    <name>Tug</name>
    <type>FOM</type>
    <version>1.0</version>
    <description>Tugs, an extension of the Harbour module</description>
  </modelIdentification>
  <objects>
    <objectClass>
      <name>HLAobjectRoot</name>
      <objectClass>
        <name>Ship</name>
        <objectClass>
          <name>Tug</name>
          <sharing>PublishSubscribe</sharing>
          <semantics>A tug that moves other ships</semantics>
          <attribute>
            <name>Towing</name>
            <dataType>HLAunicodeString</dataType>
            <updateType>Conditional</updateType>
            <updateCondition>On change</updateCondition>
            <valueRequired>false</valueRequired>
            <ownership>NoTransfer</ownership>
            <sharing>PublishSubscribe</sharing>
            <transportation>HLAreliable</transportation>
            <order>Receive</order>
            <semantics>The name of the ship it tows, empty when free</semantics>
          </attribute>
        </objectClass>
      </objectClass>
    </objectClass>
  </objects>
</objectModel>
```

A second federate joined with it, through `join_federation_execution_with_name_and_modules("tug-1",
"tug", "Harbour", [Path("Tug.xml")])`. Then:

```text
INDEX  DESIGNATOR      SERVICE  FEDERATE  MIM    BYTES
0      HLAstandardMIM  create   1         true   216300
1      Harbour.xml     create   1         false  4905
2      Tug.xml         join     2         false  1197
```

and `microrti-cli federation fom Harbour` showed `Tug` under `Ship`, with the handles of each class and
attribute in brackets:

```text
    Ship (4)
      - Name (59): HLAunicodeString, HLAreliable, Receive, Static
      - Position (60): Position, HLAbestEffort, Receive, Periodic
      - Status (61): ShipStatus, HLAreliable, TimeStamp, Conditional
      Tug (5)
        - Towing (62): HLAunicodeString, HLAreliable, Receive, Conditional
```

The first federate can use `Ship.Tug` as soon as the join has succeeded. A module added later never
changes a handle given out before.

## How modules merge

The RTI merges modules by the rules of 1516.2 (clause 7, Annex C) and of IEEE 1516.1-2025, 4.1.4.1:

* The result holds the union of the classes, attributes, parameters, dimensions, data types and other
  definitions of all modules.
* A name defined in two modules must have the same definition. 1516.1 has the RTI refuse a module that
  differs from the current FOM on the transportation or order of an attribute or interaction class, the
  upper bound or default range of a dimension, the reliability of a transportation type, the rate of an
  update rate, or a switch.
* Every class must end up with a full definition. A module that only extends or scaffolds a class that
  no module defines is refused.
* A refused module is refused whole, and so is the whole service call: nothing of it enters the current
  FOM.
* The switches are set by the modules of Create Federation Execution. A later module may only repeat
  them.

1516.2 asks for more for an assembled FOM to conform: identical data types, semantics and other columns
in every repeated definition (Table 56). MicroRTI applies part of it. Beyond the list of 1516.1, it
refuses a module that differs on the sharing of a class or directed interaction, on the input data types
or normalization function of a dimension, or on the structure of a data type, such as its representation
or its fields. An enumerated type may gain enumerators from a later module. MicroRTI does not compare
descriptions, nor the other columns of attributes and parameters: the first definition stays. A second module that declares `Ship.Name` as
`HLAASCIIstring` is accepted, and `Name` stays an `HLAunicodeString`.

### The MIM

The MIM (MOM and Initialization Module, Annex G of 1516.1) is loaded before every module. It defines the
two roots, the classes of the Management Object Model, the standard data types and the two standard
transportation types. MicroRTI has the standard MIM built in. A federation execution may be created with
a MIM of its own, through the "with MIM" variants of Create Federation Execution; it must extend the
standard one.

## Three ways to give a module

Over the Federate Protocol, a federate gives each module in one of three ways (IEEE 1516.1-2025,
12.13.3.3):

| Way | Python | Rust | Who reads the file |
| --- | --- | --- | --- |
| Content | a path, or `FomModule.file(path)`, `FomModule.content(name, text)` | `FomModule::file(path)`, `FomModule::content(name, text)` | the federate, which sends the content |
| Zip archive | `FomModule.compressed(zip_bytes)` | `FomModule::compressed(zip_bytes)` | the federate, which sends the archive |
| URL | `FomModule.url(url)` | `FomModule::url(url)` | the RTI, on its own machine or from the network |

Content works with every RTI. A URL is read by the RTI, and its operator decides which URLs it reads:
see [FOM modules named by URL](/docs/server/fom-urls/). `Harbour.xml`, zipped and given as an archive,
created a federation execution with the same classes, under the same designator.

## Modules in the 2010 format

MicroRTI also reads modules written for HLA Evolved, in the namespace of the 2010 edition. How they are
mapped onto the 2025 model is in
[FOM modules in the 2010 format](/docs/start/from-hla-evolved/#fom-modules-in-the-2010-format).

## When a module is refused

Create and Join Federation Execution raise one of four exceptions for a module (IEEE 1516.1-2025, 4.5.5,
4.11.5):

| Exception | When MicroRTI raises it |
| --- | --- |
| `CouldNotOpenFOM` | the module cannot be found: a missing file, a URL that cannot be read |
| `ErrorReadingFOM` | the content is not a readable XML document: truncated, not well-formed, a broken encoding |
| `InvalidFOM` | a well-formed document that is not a valid module on its own: a mandatory element missing, a wrong value, a name defined twice |
| `InconsistentFOM` | valid modules that cannot be merged with the current FOM or with each other |

Each line below came from one call, with the Python client against a `microrti` server:

```text
CouldNotOpenFOM: Missing.xml: No such file or directory (os error 2)
CouldNotOpenFOM: could not open FOM module 'file:///srv/fom/Missing.xml': No such file or directory (os error 2)
ErrorReadingFOM: error reading FOM module 'Truncated.xml': not a well-formed XML document: unknown token at 41:11
InvalidFOM: invalid FOM module 'NoTransport.xml': attribute HLAobjectRoot.Ship.Position: the mandatory element 'transportation' is missing or empty
InconsistentFOM: FOM module 'Pilot.xml' is inconsistent with the current FDD: interactionClass HLAinteractionRoot.BerthOrder: order is 'Receive' but the current FDD defines 'TimeStamp'
InconsistentFOM: FOM module 'Tug.xml' is inconsistent with the current FDD: objectClass HLAobjectRoot.Ship: the class has no full definition in the current FDD or in the supplied modules (it only appears as scaffolding or as an extension)
```

1. `create_federation_execution("H", "Missing.xml")`, a file that does not exist. The client raises the
   exception itself, before anything is sent.
2. `FomModule.url("file:///srv/fom/Missing.xml")`: the server could not open that file.
3. `Truncated.xml`, the first 1 500 bytes of `Harbour.xml`.
4. `NoTransport.xml`, `Harbour.xml` without the `transportation` of `Position`.
5. A join to `Harbour` with `Pilot.xml`, which defines `BerthOrder` again with the order `Receive`.
6. A create with `Tug.xml` alone: `Ship` appears in it only as scaffolding.

The message names the module and, when the content could be read, the element at fault.

## Next steps

* [Your first federate in Python](/docs/start/first-federate-python/) or
  [in Rust](/docs/start/first-federate-rust/), with a FOM of one interaction class
* [The HLA Federate Protocol](/docs/learn/federate-protocol/), which carries the modules to the RTI
* [FOM modules named by URL](/docs/server/fom-urls/), for the operator of the server
* [Glossary](/docs/learn/glossary/)
