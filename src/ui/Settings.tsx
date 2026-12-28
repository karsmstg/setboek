import { useEffect, useState } from 'react'
import { eraseAll, getData, replaceAll, saveSettings, useStore } from '../data/store'
import { BackupError, exportCsv, exportJson, MAX_BYTES, parseBackup, type Backup } from '../domain/backup'
import { ago, dateKey, dateLong, dateShort, plural } from '../domain/format'
import type { AppData } from '../domain/types'
import { canKeepAwake, go } from './device'
import { Experience } from './Home'
import { Choice, Confirm, Page, Sheet, Toggle } from './kit'

/** Geeft true als het bestand is aangeboden, false als de gebruiker het delen afbrak. */
async function offer(name: string, type: string, content: string): Promise<boolean> {
  const file = new File([content], name, { type })
  const touch = matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}

async function backup() {
  const now = Date.now()
  const ok = await offer(`setboek-${dateKey(now)}.json`, 'application/json', exportJson(getData(), now))
  if (ok) await saveSettings({ lastBackupAt: now })
  return ok ? `setboek-${dateKey(now)}.json` : null
}

function summary({ workouts, exercises, programs, bodyweights }: AppData) {
  const sets = workouts.reduce((n, w) => n + w.entries.reduce((m, e) => m + e.sets.length, 0), 0)
  return [
    plural(workouts.length, 'training', 'trainingen') + (workouts.length > 0 ? `, van ${dateShort(workouts.map((w) => w.date).sort()[0]!)} tot ${dateShort(workouts.map((w) => w.date).sort().at(-1)!)}` : ''),
    plural(sets, 'set', 'sets'), plural(programs.length, 'schema', 'schema’s'), plural(exercises.length, 'oefening', 'oefeningen'),
    plural(bodyweights.length, 'meting van je lichaamsgewicht', 'metingen van je lichaamsgewicht'),
  ]
}

export function Settings() {
  const { data, temporary } = useStore()
  const { settings, workouts } = data
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [incoming, setIncoming] = useState<Backup | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [erasing, setErasing] = useState(false)
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null)) }, [])

  const read = async (file: File | undefined) => {
    if (!file) return
    setMessage('')
    try {
      if (file.size > MAX_BYTES) throw new BackupError('Dit bestand is te groot voor een back-up van Setboek.')
      setIncoming(parseBackup(await file.text()))
    } catch (error) {
      setProblem(error instanceof BackupError ? error.message : 'Het bestand kon niet worden gelezen.')
    }
  }
  const restore = async (b: Backup) => {
    setIncoming(null)
    try {
      await replaceAll({ ...b.data, workouts: b.data.workouts.toSorted((x, y) => x.startedAt - y.startedAt), settings: { ...b.data.settings, lastBackupAt: b.exportedAt } })
      setMessage(`Hersteld: ${plural(b.data.workouts.length, 'training', 'trainingen')}.`)
    } catch {
      setProblem('Terugzetten lukte niet.')
    }
  }
  const last = settings.lastBackupAt
  return (
    <Page title="Meer">
      <section>
        <h2>Back-up</h2>
        <p>Je trainingen staan alleen op deze telefoon. Wis je de browsergegevens of raak je je telefoon kwijt, dan zijn ze weg als je geen back-up hebt.</p>
        <p className="muted">{last ? `Laatste back-up: ${ago(dateKey(last), dateKey(Date.now()))}.` : 'Je hebt nog geen back-up gemaakt.'}</p>
        <button type="button" className="primary" onClick={() => void backup().then((name) => setMessage(name ? `Back-up gemaakt: ${name}. Zet dit bestand ook buiten je telefoon, bijvoorbeeld in je eigen cloudmap. Staat het alleen in Downloads, dan raakt het met je telefoon kwijt.` : 'Geen back-up gemaakt.'))}>Back-up maken</button>
        <label className="secondary file">Back-up terugzetten
          <input type="file" accept=".json,application/json" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <p className="muted">Terugzetten vervangt alles op deze telefoon. Je ziet eerst wat er in het bestand staat.</p>
        <button type="button" className="secondary" disabled={workouts.length === 0} onClick={() => void offer(`setboek-sets-${dateKey(Date.now())}.csv`, 'text/csv', exportCsv(workouts))}>Alle sets als CSV</button>
        <p className="muted">CSV is om te bekijken in bijvoorbeeld Excel. Terugzetten kan alleen met een back-up.</p>
        <p role="status" className={message ? '' : 'sr'}>{message}</p>
        {!temporary && persisted === false && (
          <>
            <p>Je browser kan gegevens opruimen als de telefoon vol raakt. Zet de app op je beginscherm en vraag om ze blijvend te bewaren.</p>
            <button type="button" className="secondary" onClick={() => void navigator.storage.persist().then((ok) => { setPersisted(ok); setMessage(ok ? 'Je browser bewaart de gegevens blijvend.' : 'Nog niet beschermd: je browser weigert dit nu. Zet Setboek op je beginscherm, open hem daar en probeer het opnieuw. Maak tot die tijd regelmatig een back-up.') })}>Blijvend bewaren</button>
          </>
        )}
        {persisted && <p className="muted">Je browser ruimt deze gegevens niet uit zichzelf op.</p>}
      </section>
      <section>
        <h2>Training</h2>
        <Experience />
        <Toggle label="Geluid als de rust voorbij is" on={settings.sound} onChange={(sound) => void saveSettings({ sound })} />
        <Toggle label="Lichaamsgewicht bijhouden" note="Staat dan onder Voortgang" on={settings.trackBodyWeight} onChange={(trackBodyWeight) => void saveSettings({ trackBodyWeight })} />
        {settings.trackBodyWeight && <button type="button" className="secondary" onClick={() => go('gewicht')}>Naar lichaamsgewicht</button>}
        <p className="muted">Op een vergrendelde telefoon kan de app je niet betrouwbaar waarschuwen. {canKeepAwake ? 'Tijdens een training vraagt Setboek je telefoon om het scherm aan te houden.' : 'Deze browser kan het scherm niet aanhouden.'}</p>
      </section>
      <section>
        <h2>Weergave</h2>
        <Choice label="Kleuren" hideLabel options={[['auto', 'Als telefoon'], ['licht', 'Licht'], ['donker', 'Donker']]} value={settings.theme} onChange={(theme) => theme && void saveSettings({ theme })} />
      </section>
      <section>
        <h2>Opnieuw beginnen</h2>
        <button type="button" className="secondary danger-text" onClick={() => setErasing(true)}>Alles wissen</button>
      </section>
      <p className="muted">Setboek stuurt niets naar internet. Alleen Filmpje zoeken opent YouTube, als je daarop tikt. Dit is geen medisch advies.</p>

      {incoming && (
        <Sheet title="Deze back-up terugzetten?" onClose={() => setIncoming(null)}>
          <p>Gemaakt op {dateLong(dateKey(incoming.exportedAt))}. Hierin staat:</p>
          <ul className="plain">{summary(incoming.data).map((t) => <li key={t}>{t}</li>)}</ul>
          <p>Dit vervangt alles op deze telefoon: {plural(workouts.length, 'training', 'trainingen')}.</p>
          <button type="button" className="primary" onClick={() => void restore(incoming)}>Alles vervangen</button>
          {workouts.length > 0 && <button type="button" className="secondary" onClick={() => void backup()}>Eerst een back-up maken</button>}
          <button type="button" className="secondary" onClick={() => setIncoming(null)}>Annuleren</button>
        </Sheet>
      )}
      {problem && (
        <Sheet title="Er is niets veranderd" onClose={() => setProblem(null)}>
          <p>Dit bestand kan niet worden teruggezet.</p>
          <p className="muted">{problem}</p>
          <button type="button" className="primary" onClick={() => setProblem(null)}>Begrepen</button>
        </Sheet>
      )}
      {erasing && (
        <Confirm title="Alles wissen?" text={`${plural(workouts.length, 'training', 'trainingen')}, je schema’s en je instellingen verdwijnen van deze telefoon. Zonder back-up kun je dit niet terugdraaien.`}
          action="Alles wissen" danger onClose={() => setErasing(false)} onYes={() => void eraseAll().then(() => go('', true), () => setProblem('Wissen lukte niet.'))} />
      )}
    </Page>
  )
}
