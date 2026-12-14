# Staging capacity remediation — read-only evidence, no destructive work

Acer filesystem /dev/sda2: 959786032 KiB total, 186717124 KiB available (19.454%). Existing readiness policy requires strictly above 25%. Minimum additional availability 53229385 KiB (50.76 GiB); target 30% for headroom, approximately 96.5 GiB additional. Actual build and recovery scratch budget still requires measurement. Single pressure observation: IO some avg10 29.20%, avg60 36.36%, avg300 22.04%; full avg60 19.04%. This is not sustained readiness evidence. RAM available 5117 MiB; swap used 1877/2047 MiB; backup service inactive and timer active at observation. CPU iowait and sustained pressure remain unverified. One physical disk reported. Docker system df stalled during read-only query; no reliable reclaim estimate. Worktree/evidence directory inventory largest observed directory about 2.07 GiB, does not explain deficit alone.

Options:
1. Inventory and relocate verified inactive artifacts to an approved separate storage location; preserve recovery originals and hashes until owner-approved retention decision. Existing disk and IO risks remain.
2. Qualify the previously identified secondary Dell as a dedicated staging target if available and explicitly approved. Verify connection, storage, RAM, sustained IO and CPU, isolation, backup/restore and exact source/image transfer before use. No assumption that it is ready.
3. Expand Acer storage using approved hardware/storage change. More predictable capacity, but expenditure, downtime and migration risk require explicit approval.

Recommend qualify alternate staging capacity first if already available, and otherwise owner-approved targeted relocation after dependency/retention audit. Never prune containers/images/volumes, remove backups, erase logs, or use production as staging to satisfy this gate. No disk cleanup, provisioning, config change or expenditure authorised/executed here.

## Continuation — read-only qualification prepared

Acer latest observation: 186718556/959786032 KiB available (~19.45%); IO some avg10 30.52%, avg60 28.89%, avg300 23.75%. Disk and pressure still fail. Desktop Commander lists acer-pc and v79sl only; secondary Dell not connected in that device list. No host discovery, production probing or connection/configuration changes.

New source script scripts/unified-staging-capacity-readonly.py samples five-second windows for 60–300 seconds. Requires an owner-approved existing staging path, measured scratch space GiB and measured available RAM requirement MiB. Checks worst sampled CPU IO wait and PSI some intervals/avg60, minimum RAM, and >25% free disk after scratch. Not executed, not a full readiness approval; backup-window, host identity, isolation, exact source/image, security and recovery gates remain mandatory. Run only on the approved staging target, never production.
