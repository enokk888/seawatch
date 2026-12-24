# Evidence contracts v1

Implement as JSON Schema 2020-12 in A02. Use generated TypeScript and validate Python output against the same schemas. The examples below are synthetic. Version breaking changes with a new major and provide migrations for saved investigations.

## Identities and artifacts

| Object | Required fields and rules |
| --- | --- |
| Release | schemaVersion, immutable releaseId, builtAt UTC, pipelineCommit, regions[], sources[], assets[], QC report path |
| Region | id, name, bbox [west,south,east,north], available layer IDs, grid definition, study boundary with explanation |
| SourceSnapshot | id, provider, dataset title, landing URL, revision, retrievedAt UTC, SHA-256, citation, licence URL or terms, redistribution status, transforms[], optional DOI and upstream record links |
| Asset | relative path, MIME, bytes, SHA-256, layer, source IDs, bbox, time range or null, resolution and units where relevant, required attribution |
| SurveyEvent | id, snapshotId, original cruise and dive IDs, method, target scope, date interval, effort value and unit or null, track reference or null |
| Taxon | local id, verbatim name, matched AphiaID or null, accepted AphiaID or null, accepted name, rank, match status and taxonomy snapshot |
| Evidence | See below. One source assertion at a location. A combined coral flag remains one row even if both targets occur |
| Prediction | id, snapshotId, model and version, variable or target, extent, grid resolution, time support, units, value, uncertainty or null, validation reference |
| Profile | id, snapshotId, platform, cycle, position, time, parameters with raw/adjusted values, QC, units, vertical coordinate, processing mode |
| Media | id, snapshotId, original URL, capture time/precision, location accuracy, event link or null, rights, credit, transcript or description |
| Investigation | schemaVersion, releaseId, query, selected IDs, author notes, source citations, createdAt, modifiedAt |

IDs must be stable within a snapshot. Use a provider primary key when unique, otherwise snapshot hash + one-based data-row ordinal. Build a separate canonical fingerprint over normalized fields for duplicate candidates. Keep all original row IDs on a representative. Do not merge records across releases by row number. Deduplicate identical full rows for the default display within one snapshot, retaining multiplicity. Distinct visits to the same point remain distinct. Cross-provider candidates remain linked and flagged until matched by strong identifiers and reviewed.

### Example evidence

```json
{
  "id": "demo-v1:12",
  "snapshotId": "demo-v1",
  "sourceRow": 12,
  "eventId": "demo-v1:cruise-a:dive-2",
  "targetId": "demo:coral-pair",
  "position": [3.42, 42.55],
  "positionAccuracyM": null,
  "observedDate": "2021-07-17",
  "observedAtUtc": null,
  "depthM": null,
  "assertion": "not_detected",
  "quality": "accepted",
  "method": "video",
  "rawFlags": {"CWC": "0", "CORAL_FISH": "absence"},
  "issues": ["depth_missing"],
  "memberRows": [12]
}
```

All nullable fields are explicit. WGS84 longitude then latitude, metres positive down for observation depth, signed elevation positive up for terrain, pressure retained in dbar. Validate finite ranges. Keep original datum and vertical reference. Do not treat unknown accuracy as exact. Preserve local dates without inventing UTC times. Separate observation, publication and ingestion dates. Preserve unknown or partial dates with precision metadata and use interval semantics for filtering.

## Pilot transformation

The [baseline](canyon-baseline.json) is a raw file regression test. The following conservative classifications are SeaWatch choices pending validation against the [study and its methods](https://doi.org/10.12681/mms.40914). No classification should imply permanent ecological absence.

1. Read UTF-8 semicolon CSV. Verify the header, WGS84, decimal LONGITUDE/LATITUDE and day/month/year DATE. Preserve HEURE as raw local time until timezone is established. Use CRUISE + DIVE within snapshot for event grouping and check repeated labels across dates. Keep ROV and organizations separately.
2. Keep raw DEPTH. After confirming units and sign convention, negate negative metres for depthM. Reject unexpected signs for review. Blanks stay null. Missing depth is a separate filter bucket. A modeled seabed value may appear beside the record with its own source.
3. Validate binary LOPH, MADREP and CWC. Require CWC to equal logical OR of the other two. Preserve both species flags and original CORAL_FISH. Flag inconsistent or unrecognized values for review before assigning evidence.
4. For the combined target, CWC=1 gives 1,595 candidate positive rows. CWC=0 with literal absence gives 37,810 candidate survey non-detections. Another 204 rows require review because descriptions include other categories and some mention the target taxa. Retain them in an inspectable review layer. If survey scope cannot be confirmed, label the zeroes “source reports absence” and exclude from effort conclusions. Do not transfer a zero to unrelated species.
5. The file has 39,609 rows and 688 extra exact repetitions. Show raw and representative counts separately. All rows explicitly labelled absence lack depth. Consequently a depth-filtered comparison cannot estimate a detection rate from this file. Show a warning and excluded count. The actual dates include 2008. Derive dates from the file.
6. Do not draw lines through unordered or untimed survey points. Render event groups as points until an ordered track can be verified. Do not interpret point counts as number of animals, sampled area, elapsed time or independent visits.

## Query and coverage semantics

```json
{
  "releaseId": "demo-1",
  "region": "lacaze",
  "bbox": [3.33, 42.33, 3.67, 42.67],
  "targetId": "demo:coral-pair",
  "from": "2008-01-01",
  "until": "2024-01-01",
  "depthRangeM": null,
  "includeMissingDepth": true,
  "gridM": 500,
  "sourceIds": ["demo-v1"]
}
```

Use inclusive lower and exclusive upper bounds for time and depth. With no depth limits include missing values by default. When adding a numeric limit default to excluding unknown depths, count exclusions and offer a separate unknown-depth overlay. Never include these in numeric statistics. Apply all filters to raw assertions before summarizing. Selection cannot override filters silently.

Coverage response per cell includes cellId, geometry, query hash, source IDs, loadState, rawRows, representatives, distinctEvents, detectedEvents, nonDetectionOnlyEvents, reviewRows, missingDepthRows, latestMatchingDate, predictedLayers and limitations. Count an event with both outcomes once under detectedEvents while preserving both point types. Rows with no event ID contribute evidence but no inferred visits. Deduplicate event IDs again when merging cells. Never sum unique counts blindly.

| Situation | Display and behaviour |
| --- | --- |
| Outside study area, masked land, unsupported source | Outside coverage or inapplicable |
| Fetch failing, loading, incomplete shards | Unavailable or partial, suppress empty-cell conclusions |
| Only review rows | Needs review |
| No matching accepted evidence in loaded selection | No matching records in selected sources. Show filters, missing depths and exclusions |
| Relevant survey explicitly reports non-detection | Surveyed, target undetected at sampled points. Include scope, method and date |
| Any accepted detection | Recorded here. Preserve non-detections and survey dates alongside |
| Model overlaps any state | Separate patterned overlay with model metadata. No changes to event counts |

TID is a categorical source description, not a probability. Use the exact release codebook. Show mixed/unknown codes explicitly. Report recency, direct measurements, survey methods, number of visits and biological evidence as separate dimensions. No universal exploration percentage.

## Acceptance vectors for A02 and A06

- One event with a duplicated positive and one non-detection plus a second non-detection-only event → 4 raw, 3 representatives, 2 events, 1 detected event, 1 non-detection-only event.
- A prediction and no rows → prediction visible, zero observations. A failed shard in the same query → unavailable.
- A single undated sighting without event ID → evidence remains available without time filter, latest date null, zero known events. Date filtering reports exclusion.
- Point exactly on a grid edge → assigned once to the eastern or northern neighbour. Two cells visited by one dive → one event in the combined polygon.
- Missing depth plus numeric minimum zero → excluded and reported, never a surface detection. Land and nodata cannot become zero depth.
- Filter by an unrelated taxon → no inherited non-detections. Switch between 500 m and 1 km → totals for an unchanged study polygon remain equal.
