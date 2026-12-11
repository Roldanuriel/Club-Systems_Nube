const { networkInterfaces } = require('node:os');
const { execFileSync } = require('node:child_process');

function isPrivateIpv4(ip) {
  return /^(10.|192.168.|172.(1[6-9]|2d|3[01]).)/.test(String(ip || ''));
}

function fromOs() {
  const list = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries || []) {
      if (!entry || entry.family !== 'IPv4' || entry.internal) continue;
      if (!isPrivateIpv4(entry.address)) continue;
      if (String(entry.address).startsWith('169.254.')) continue;
      list.push(entry.address);
    }
  }
  return [...new Set(list)];
}

function fromWindowsProfiles() {
  try {
    const script = "$ips = @(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.AddressState -eq 'Preferred' -and $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -ne '127.0.0.1' } | Sort-Object -Property InterfaceMetric,SkipAsSource | Select-Object -ExpandProperty IPAddress); ConvertTo-Json -Compress -InputObject $ips";
    const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).replace(/^\uFEFF/, '').trim();
    const values = raw ? JSON.parse(raw) : [];
    const arr = Array.isArray(values) ? values : [values];
    return [...new Set(arr.filter(isPrivateIpv4))];
  } catch {
    return [];
  }
}

function privateAddress() {
  const ips = fromWindowsProfiles();
  const candidates = ips.length ? ips : fromOs();
  if (candidates.length === 1) return candidates[0];
  if (candidates.length > 1) {
    // Prefer 192.168.x.x then 10.x.x.x then 172.16-31.x.x for typical school LANs.
    const score = (ip) => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2;
    const sorted = [...candidates].sort((a,b) => score(a) - score(b) || a.localeCompare(b));
    return sorted[0];
  }
  throw new Error('No se encontró una IP de red local activa. Conecta el equipo a la red (cable o Wi‑Fi) y vuelve a abrir Club Systems.');
}

function allPrivateAddresses() {
  const ips = [...new Set([...fromWindowsProfiles(), ...fromOs()])];
  return ips.length ? ips : [];
}

module.exports = { privateAddress, allPrivateAddresses, isPrivateIpv4 };
