/**
 * Libera un puerto en Windows (mata procesos que lo escuchan).
 * Uso: node scripts/kill-port.js 3000
 */
import { execSync } from 'child_process';

const port = process.argv[2] || '3000';

try {
  const out = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
  const pids = [...new Set(
    out
      .split('\n')
      .map((line) => line.trim().split(/\s+/).pop())
      .filter((pid) => /^\d+$/.test(pid) && pid !== '0'),
  )];

  if (pids.length === 0) {
    console.log(`Puerto ${port}: libre`);
    process.exit(0);
  }

  for (const pid of pids) {
    try {
      execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
      console.log(`Puerto ${port}: proceso ${pid} terminado`);
    } catch {
      console.warn(`No se pudo terminar PID ${pid}`);
    }
  }
} catch {
  console.log(`Puerto ${port}: libre`);
}
