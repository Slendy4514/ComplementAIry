#!/usr/bin/env node
// Copia, sin cambiarlo, el informe final de una subagente desde su salida JSONL: las palabras se pasan con un programa,
// no reescritas por una IA.
// Uso: node .claude/tools/subagent-report.mjs <ruta del archivo .output de la subagente>
import { readFileSync } from 'node:fs';

const ruta = process.argv[2];
const lines = readFileSync(ruta, 'utf8').trim().split('\n');
let found = null;
for (let i = lines.length - 1; i >= 0 && !found; i--) {
  let o; try { o = JSON.parse(lines[i]); } catch { continue; }
  const content = o?.message?.content;
  if (!Array.isArray(content)) continue;
  for (const c of content) {
    if (c.type === 'tool_use' && /handback/i.test(c.name || '')) {
      const inp = c.input || {};
      found = Object.values(inp).find((v) => typeof v === 'string' && v.length > 50) ?? JSON.stringify(inp);
    }
  }
  if (!found) { const t = content.filter((c) => c.type === 'text').map((c) => c.text).join('\n'); if (t.trim() && o.type === 'assistant') found = t; }
}
process.stdout.write(found ?? '(sin informe)');
