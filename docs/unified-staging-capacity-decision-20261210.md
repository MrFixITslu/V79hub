# Staging capacity remediation — read-only evidence, no destructive work

Acer filesystem /dev/sda2: 959786032 KiB total, 186717124 KiB available (19.454%). Existing readiness policy requires strictly above 25%. Minimum additional availability 53229385 KiB (50.76 GiB); target 30% for headroom, approximately 96.5 GiB additional. Actual build and recovery scratch budget still requires measurement. Single pressure observation: IO some avg10 29.20%, avg60 36.36%, avg300 22.04%; full avg60 19.04%. This is not sustained readiness evidence. RAM available 5117 MiB; swap used 1877/2047 MiB; backup service inactive and timer active at observation. CPU iowait and sustained pressure remain unverified. One physical disk reported. Docker system df stalled during read-only query; no reliable reclaim estimate. Worktree/evidence directory inventory largest observed directory about 2.07 GiB, does not explain deficit alone.

Options:
1. Inventory and relocate verified inactive artifacts to an approved separate storage location; preserve recovery originals and hashes until owner-approved retention decision. Existing disk and IO risks remain.
2. Qualify the previously identified secondary Dell as a dedicated staging target if available and explicitly approved. Verify connection, storage, RAM, sustained IO and CPU, isolation, backup/restore and exact source/image transfer before use. No assumption that it is ready.
3. Expand Acer storage using approved hardware/storage change. More predictable capacity, but expenditure, downtime and migration risk require explicit approval.

Recommend qualify alternate staging capacity first if already available, and otherwise owner-approved targeted relocation after dependency/retention audit. Never prune containers/images/volumes, remove backups, erase logs, or use production as staging to satisfy this gate. No disk cleanup, provisioning, config change or expenditure authorised/executed here.
