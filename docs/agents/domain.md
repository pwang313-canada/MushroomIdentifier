# Domain Docs

How engineering skills should consume this repository's domain documentation.

## Before exploring, read these

- `GLOSSARY.md` at the repository root.
- `docs/adr/`: read ADRs that touch the area being changed.

If these files do not exist, proceed silently. Do not flag their absence or create them upfront.

## File structure

This is a single-context repository:

```text
/
├── GLOSSARY.md
├── docs/adr/
└── src/
```

Use the glossary's vocabulary when it exists. If an existing ADR conflicts with a proposed change, surface the conflict explicitly rather than silently overriding it.
