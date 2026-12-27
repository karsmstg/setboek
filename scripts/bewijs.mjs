// Bewijst dat de tests werken: zet in een kopie telkens één fout en verwacht dat een test faalt.
// De echte bestanden blijven onaangeraakt.
import { execFile } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const A = 'src/domain/advice.ts'
const P = 'src/domain/progress.ts'
const W = 'src/domain/workout.ts'
const FAULTS = [
  ['verhogen na een slechte set', A, 'if (bad > 0) return', 'if (false) return'],
  ['verhogen als één set bovenaan zit', A, 'last.sets.every((s) => s.reps >= range.max)', 'last.sets.some((s) => s.reps >= range.max)'],
  ['verhogen met ontbrekende sets', A, 'last.sets.length < last.targetSets', 'false'],
  ['verlagen terwijl er herhalingen over waren', A, 'if (first.rir > 0) return', 'if (false) return'],
  ['verlagen zonder te weten wat er over was', A, 'if (first.rir === null) return', 'if (false) return'],
  ['20% in plaats van 10%', A, 'kg * 0.1', 'kg * 0.2'],
  ['ver boven het bereik niet verhogen', A, 'if (far || last', 'if (last'],
  ['leg extension na leg press', 'src/domain/catalog.ts', "'leg-extension leg-press stiff-leg-deadlift adductor", "'leg-press leg-extension stiff-leg-deadlift adductor"],
  ['pijn negeren', A, 'if (painNow || sessions.at(-1)?.pain)', 'if (painNow)'],
  ['hulpgewicht verhogen', A, "kind === 'hulp' ? Math.max(0, round2(kg - step))", "kind === 'hulp' ? round2(kg + step)"],
  ['pas na vier trainingen vast', A, 'STALL_SESSIONS = 3', 'STALL_SESSIONS = 4'],
  ['te snel naar de volgende stap', A, 'STAGE_DAYS = 21', 'STAGE_DAYS = 7'],
  ['slordige herhalingen als vooruitgang', A, 'diff > 0 && !sloppy(a)', 'diff > 0'],
  ['opwarmset in advies en vorige keer', W, 'e.sets.filter((s) => !s.warmup)', 'e.sets'],
  ['opwarmset of slechte set als record', P, 'if (warmup || poorForm) continue', ''],
  ['schatting boven 12 herhalingen', P, 'MAX_E1RM_REPS = 12', 'MAX_E1RM_REPS = 15'],
]

mkdirSync('.bewijs', { recursive: true })
const run = async ([name, file, from, to]) => {
  const dir = mkdtempSync('.bewijs/x')
  try {
    for (const d of ['src/domain', 'tests']) cpSync(d, `${dir}/${d}`, { recursive: true })
    const source = readFileSync(`${dir}/${file}`, 'utf8')
    if (source.split(from).length !== 2) return [name, 'FOUT: regel niet precies één keer gevonden']
    writeFileSync(`${dir}/${file}`, source.replace(from, () => to))
    const [code, out] = await new Promise((resolve) => execFile('npx', ['vitest', 'run', '--root', dir, 'advice', 'progress', 'workout', 'document'],
      (error, stdout, stderr) => resolve([error ? 1 : 0, stdout + stderr])))
    const hits = [...new Set([...out.matchAll(/FAIL\s+(.+)/g)].map((m) => m[1].trim()))]
    if (code === 0) return [name, 'FOUT: geen enkele test merkte dit']
    return hits.length > 0 ? [name, `gevonden door: ${hits[0]}`] : [name, `FOUT: tests draaiden niet\n${out.slice(0, 300)}`]
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
const results = []
// Vier tegelijk
const queue = [...FAULTS]
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) results.push(await run(queue.shift())) }))
for (const [name, text] of results) console.log(`${text.startsWith('FOUT') ? 'FOUT ' : 'goed '} ${name}\n      ${text}`)
const missed = results.filter(([, t]) => t.startsWith('FOUT')).length
rmSync('.bewijs', { recursive: true, force: true })
console.log(missed ? `\n${missed} fouten niet gevonden` : `\nAlle ${FAULTS.length} expres gemaakte fouten zijn gevonden`)
process.exit(missed ? 1 : 0)
