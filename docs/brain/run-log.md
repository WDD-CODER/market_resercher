# Run log

One row per orchestrator run, written by `node scripts/orch-state.mjs finish` from the run's `status.json` — never by hand. The `✗` columns of a run are filled by the next `finish`, from `decision-log.md` (a log row belongs to the run whose plan list holds its plan number); the newest run's stay `-` until then. The table keeps the 20 newest rows; older ones are rolled into one `Earlier (N runs): …` line above it.

| Date | Run | Plans | Merged | Parked | Parked reasons | Fix rounds | Escalations | Gate fails | Final gate | ✗ | Checker misses | ✗ per plan | Merged plans | Caused by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-28 | visit-app | 001,002,003,004,005,006,007,008,009 | 9 | 0 | - | 2 | 7 | 0 | ok | 0 | 0 | 0 | 001,002,003,004,005,006,007,008,009 | - |
| 2026-12-29 | tailored-visit | 010,011,012,013,014 | 5 | 0 | - | 6 | 0 | 1 | ok | 0 | 0 | 0 | 010,011,012,013,014 | - |
| 2026-12-29 | insight-visit | 015 | 1 | 0 | - | 2 | 1 | 2 | ok | - | - | - | 015 | - |
