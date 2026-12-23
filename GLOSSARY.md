# Course Tracker

A tool for anyone with the link to work through a single AI coding course and see how far they have got. Each learner has their own **Tracker**, which nobody else can see or change.

## Language

**Module**:
One unit of the course, with a title and **Content**. Each lesson email of the course is one Module.
_Avoid_: Lesson, training module, chapter

**Content**:
The learning material inside a **Module**. It starts as the **Original** or is added by the learner, who can change it.
_Avoid_: Body, description

**Original**:
The title and **Content** that the course supplies for a **Module**, the same for every learner and separate from any changes they make.
_Avoid_: Default, template, master

**Notes**:
The learner's own writing about a **Module**, separate from its **Content**. Each Module has exactly one Notes area.
_Avoid_: Comments, journal

**Done**:
The state of a **Module** the learner has explicitly marked as finished. A Module is either Done or not Done, and the learner can undo it.
_Avoid_: Completed, in progress, read

**Progress**:
How many **Modules** are **Done** out of all Modules in the course.
_Avoid_: Score, status

**Course order**:
The single sequence in which **Modules** are arranged and which Previous and Next follow.
_Avoid_: Ranking, priority

**Duplicate**:
A new **Module** made from an existing one, with the same **Content** but empty **Notes**, not **Done**, and placed directly after that one in **Course order**.
_Avoid_: Clone, copy

**Backup**:
A complete saved copy of all **Modules** with their **Content**, **Notes** and **Done** marks. Importing one replaces everything currently in the tracker.
_Avoid_: Export file, sync

**Tracker**:
Everything the app keeps for the learner: all **Modules** in **Course order**, the **Originals** they last got, and when the last **Backup** was made.
_Avoid_: State, store, database

**Draft**:
Changes to a **Module** that are being typed and not saved yet. It becomes part of the **Tracker** only when the learner saves it.
_Avoid_: Form state, edit

**Settings**:
The area where **Modules** are managed, as opposed to studied. It is not itself a Module.
_Avoid_: Settings module, admin
