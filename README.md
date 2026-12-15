# SeaWatch

An ocean atlas for investigating what lives somewhere, how we know, and what the available evidence cannot tell us.

**Planning stage.** This repository contains the implementation brief, roadmap and a reproducible source audit. The application has yet to be built.

## First expedition

Open Lacaze-Duthiers Canyon, select cold-water corals, compare two areas, inspect the original survey evidence, and share the same view. A visitor should be able to explain why an empty patch might be a gap in the records and why an observation without depth cannot be placed on a dive profile.

| Read | Use |
| --- | --- |
| [Agent handoff](AGENTS.md) | Start a task and verify it |
| [Delivery roadmap](docs/roadmap.md) | Dependencies, acceptance tests, releases and longer-term features |
| [Technical design](docs/architecture.md) | Application boundaries, storage, algorithms, performance and deployment |
| [Evidence contracts](docs/contracts.md) | Fields, query semantics, uncertainty, citations and examples |
| [Source integration plan](docs/sources.md) | Ten providers plus Ifremer footage, access, rights and failure handling |
| [Canyon baseline](docs/canyon-baseline.json) | Machine-readable findings for the first import |

## Reproduce the first source audit

Requires Python 3.10+ and curl. This downloads about 12.6 MB to a temporary directory. The audit makes no network requests itself.

```sh
workdir=$(mktemp -d)
curl --fail --location --retry 2 https://www.seanoe.org/data/00943/105454/data/118191.csv -o "$workdir/canyon.csv"
python3 tools/audit_canyon.py "$workdir/canyon.csv"
```

A successful run prints the baseline and exits zero. Changed bytes or changed summary values fail the comparison. Review the upstream revision before replacing the baseline. Counts describe source rows, including repetitions.

Source for the derived summary: Fabri, M.-C., Lartaud, F. and Michez, N. (2025), [Cold-Water Coral observation points in the Lacaze-Duthiers canyon, 2008–2023](https://doi.org/10.17882/105454), SEANOE, v1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). SeaWatch computed the summary and provisional categories.
