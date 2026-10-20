# Content

Data for the planet generator: tables, word lists, prose templates and tuning
numbers, as JSON. The TypeScript generator in this repo reads it, and other
implementations (a Unity C# port) are meant to read the same files.

Start with [SPEC.md](SPEC.md) for the file format and what the data means.
`manifest.json` lists every file; `schemas/` has a generated JSON Schema for each.
