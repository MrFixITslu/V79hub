#!/usr/bin/env python3
# Read-only qualification for a named, owner-approved Linux staging host.
# No network calls, privileged actions, file writes, container starts or cleanup.
import argparse
import json
import os
from pathlib import Path
import time

MIB = 1024 ** 2
GIB = 1024 ** 3

def cpu():
    fields = Path('/proc/stat').read_text().splitlines()[0].split()
    if fields[0] != 'cpu' or len(fields) < 9:
        raise ValueError('CPU counters unavailable')
    counters = [int(v) for v in fields[1:9]]
    return sum(counters), counters[4]

def pressure():
    row = next(line for line in Path('/proc/pressure/io').read_text().splitlines() if line.startswith('some '))
    fields = dict(value.split('=', 1) for value in row.split()[1:])
    return int(fields['total']), float(fields['avg60'])

def ram():
    for line in Path('/proc/meminfo').read_text().splitlines():
        if line.startswith('MemAvailable:'):
            return int(line.split()[1]) / 1024
    raise ValueError('Available RAM not reported')

def disk(path):
    st = os.statvfs(path)
    return st.f_blocks * st.f_frsize, st.f_bavail * st.f_frsize

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--path', type=Path, required=True, help='Approved existing staging filesystem')
    parser.add_argument('--scratch-gib', type=float, required=True, help='Measured additional build/recovery space budget')
    parser.add_argument('--min-ram-mib', type=int, required=True, help='Measured workload RAM requirement')
    parser.add_argument('--seconds', type=int, default=60, help='Sample duration, 60–300 seconds')
    args = parser.parse_args()
    if not args.path.is_dir() or not 0 < args.scratch_gib < 100000 or args.min_ram_mib <= 0 or not 60 <= args.seconds <= 300:
        parser.error('Existing directory, positive measured workload budgets, and 60–300 seconds required')
    samples = []
    try:
        previous = (time.monotonic(), cpu(), pressure())
        # Complete five-second windows only; do not take a near-zero final sample.
        for _ in range((args.seconds + 4) // 5):
            time.sleep(5)
            now, (ticks, wait), (io, avg60) = time.monotonic(), cpu(), pressure()
            t0, (ticks0, wait0), (io0, _) = previous
            if ticks <= ticks0 or now <= t0 or wait < wait0 or io < io0:
                raise ValueError('Non-monotonic kernel counters; sample invalid')
            total, available = disk(args.path)
            if total <= 0:
                raise ValueError('Disk total unavailable')
            samples.append({
                'diskAvailablePercent': 100 * available / total,
                'diskAfterScratchPercent': 100 * (available - args.scratch_gib * GIB) / total,
                'ramAvailableMiB': ram(),
                'cpuIOWaitPercent': 100 * (wait - wait0) / (ticks - ticks0),
                'ioSomeIntervalPercent': 100 * (io - io0) / ((now - t0) * 1000000),
                'ioSomeAvg60Percent': avg60,
            })
            previous = (now, (ticks, wait), (io, avg60))
        if not samples:
            raise ValueError('No complete samples')
        bounds = {
            'minimumDiskAfterScratchPercent': min(s['diskAfterScratchPercent'] for s in samples),
            'minimumRamAvailableMiB': min(s['ramAvailableMiB'] for s in samples),
            'maximumCpuIOWaitPercent': max(s['cpuIOWaitPercent'] for s in samples),
            'maximumIOSomeIntervalPercent': max(s['ioSomeIntervalPercent'] for s in samples),
            'maximumIOSomeAvg60Percent': max(s['ioSomeAvg60Percent'] for s in samples),
        }
        checks = {
            'disk': bounds['minimumDiskAfterScratchPercent'] > 25,
            'ram': bounds['minimumRamAvailableMiB'] >= args.min_ram_mib,
            'cpuIOWait': bounds['maximumCpuIOWaitPercent'] < 25,
            'ioPressure': max(bounds['maximumIOSomeIntervalPercent'], bounds['maximumIOSomeAvg60Percent']) < 25,
        }
        report = {'sampleCount': len(samples), 'bounds': bounds, 'checks': checks,
                  'capacityOnlyPass': all(checks.values()),
                  'remainingGates': ['host identity and approval', 'backup window', 'staging isolation', 'exact image/source and recovery', 'functional acceptance'],
                  'deploymentAuthorized': False, 'productionReady': False}
    except (OSError, ValueError, StopIteration) as exc:
        report = {'capacityOnlyPass': False, 'reason': type(exc).__name__, 'deploymentAuthorized': False, 'productionReady': False}
    print(json.dumps(report, indent=2))
    return 0 if report['capacityOnlyPass'] else 2

if __name__ == '__main__':
    raise SystemExit(main())
