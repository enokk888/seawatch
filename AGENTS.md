# SeaWatch coding handoff

Start with [README](README.md) and [roadmap](docs/roadmap.md). The regional preview is implemented. See [decision 002](docs/decisions/002-release-checks.md) for the original pilot work and [decision 006](docs/decisions/006-pilot.md) for the local A08 checks and remaining human review. For World and Life see [decision 003](docs/decisions/003-field-guides.md). For the expedition log see [decision 007](docs/decisions/007-expedition-log.md). For the research notebook see [decision 008](docs/decisions/008-notebook.md). For Dive see [decision 004](docs/decisions/004-dive.md). Run the relevant data commands in the README before testing real layers. Work in dependency order. For a request to build the pilot, continue through A08. For a single ticket, keep changes to that ticket and its tests. The roadmap defines scope and [contracts](docs/contracts.md) define shared semantics.

1. Read the relevant [architecture](docs/architecture.md) section and [source](docs/sources.md) entry. Inspect git status and keep unrelated edits intact.
2. Identify an observable acceptance case and implement it with a deterministic test. Use tiny synthetic fixtures in CI. Keep real downloads, generated tiles, caches and credentials out of git.
3. Keep provider quirks in ingestion adapters. Browser code consumes validated release artifacts. Preserve raw provenance, units, uncertainty and nullable fields. Use visible synthetic labels for demos. Never silently substitute sample data when a real layer fails.
4. Implement the smallest working path through the relevant UI and data layers. Avoid adding infrastructure scheduled for later phases. Record material design changes and evidence in docs/decisions/.
5. Run the checks defined in A01 once available. For visual changes test keyboard, desktop and touch widths. For imports include row reconciliation and a source link. Document any untested live dependency.
6. Mark a roadmap box only when the acceptance case passes. Include the verification command, remaining limitations and next unblocked ticket in the handoff.

Run the commands in README.md from the workspace root. The [source audit](README.md#reproduce-the-first-source-audit) verifies the original CSV. No production publishing, paid infrastructure or provider accounts are needed to develop the pilot locally.
