import React, { useState, useEffect } from 'react'
import { get } from 'idb-keyval'
import {
  download,
  Btn,
  Thumb,
  Field,
  native,
  Split,
  media,
  Modal,
} from './shared'
import { Upload, Link, Send, Download, Copy } from 'lucide-react'
const networks = ['Instagram', 'YouTube', 'Facebook', 'LinkedIn']
export function Social({
  p,
  update,
  upload,
  toast,
  commands,
  progress,
  busy,
}: any) {
  const s = p.social,
    [accounts, setAccounts] = useState<any>({}),
    [modal, show] = useState(false)
  const edit = (a: any) => update({ social: { ...s, ...a } })
  const available = p.assets.filter(
    (a: any) => /^(image|video)\//.test(a.type) && !a.type.includes('svg'),
  )
  const a = available.find((x: any) => x.id === s.asset) || available[0]
  const text = [s.body, s.tags].filter(Boolean).join('\n\n')
  const status = (n: string) =>
    !accounts[n]?.connected
      ? accounts[n]?.configured
        ? 'Connect account'
        : 'Manual export'
      : !a
        ? 'Select media'
        : n === 'YouTube' && !a.type.startsWith('video')
          ? 'Video required'
          : n === 'LinkedIn'
            ? 'Text only'
            : n === 'Instagram' && !s.url.startsWith('https://')
              ? 'Public media URL required'
              : n === 'Instagram' &&
                  a.type.startsWith('image') &&
                  a.type !== 'image/jpeg'
                ? 'JPEG required'
                : 'Ready'
  const ready = s.platforms.filter((n: string) =>
    ['Ready', 'Text only'].includes(status(n)),
  )
  const refresh = async () => {
    if (native) setAccounts(await native.accounts())
  }
  useEffect(() => {
    refresh()
  }, [])
  const entry = (events: any[]) =>
    edit({ history: [...events, ...s.history].slice(0, 80) })
  const manual = async () => {
    download(
      p.name + '-caption.txt',
      text + '\n\n' + s.platforms.join(', '),
      'text/plain',
    )
    entry([
      {
        date: Date.now(),
        platform: s.platforms.join(', '),
        result: 'Caption exported · not posted',
      },
    ])
  }
  commands.current.export = manual
  const send = async () => {
    show(false)
    const events = []
    for (const n of ready) {
      progress('Uploading to ' + n + ' …')
      let result
      try {
        const b = await get(a.id)
        if (b.size > 150 * 1024 ** 2)
          throw Error('150 MiB direct upload limit. Export manually.')
        const data = ['LinkedIn', 'Instagram'].includes(n)
          ? null
          : await b.arrayBuffer()
        const r = await native.post({
          n,
          text,
          url: s.url,
          type: a.type,
          name: p.name,
          data,
        })
        result = 'Published · ' + r
      } catch (e) {
        result = 'Failed · ' + String(e).slice(0, 250)
      }
      events.push({ platform: n, result, date: Date.now() })
    }
    entry(events)
    progress('')
    toast('See publishing history')
  }
  return (
    <div className="workrow">
      <div className="column" style={{ width: 265 }}>
        <div className="inside">
          <h3>Accounts</h3>
          <p className="hint">
            {native
              ? 'Sign in via your browser. Configure OAuth apps as described in the setup guide.'
              : 'Direct publishing requires desktop with configured OAuth. Export for manual posting here.'}
          </p>
          {networks.map((n) => (
            <div key={n}>
              <hr />
              <div className="row">
                <b>{n}</b>
                <input
                  style={{ width: 16 }}
                  type="checkbox"
                  aria-label={n}
                  checked={s.platforms.includes(n)}
                  onChange={() =>
                    edit({
                      platforms: s.platforms.includes(n)
                        ? s.platforms.filter((k: string) => k !== n)
                        : [...s.platforms, n],
                    })
                  }
                />
              </div>
              <small>
                {accounts[n]?.connected
                  ? 'Authorized · ' + accounts[n].label
                  : 'Not connected'}
              </small>
              <small>{status(n)}</small>
              {accounts[n]?.configured && (
                <Btn
                  className="outline wide"
                  text={accounts[n].connected ? 'Disconnect' : 'Connect'}
                  icon={Link}
                  onClick={async () => {
                    try {
                      await native.connect(n, !!accounts[n].connected)
                      refresh()
                    } catch (e) {
                      toast(e)
                    }
                  }}
                />
              )}
            </div>
          ))}
        </div>
        <Split />
      </div>
      <div className="workspace">
        <div className="inside" style={{ padding: '5%' }}>
          <h2>Compose post</h2>
          <p>{s.platforms.join(' · ') || 'Choose platforms on the left'}</p>
          <div className="row">
            <select
              style={{ flex: 1 }}
              aria-label="Media"
              value={a?.id || ''}
              onChange={(e) => edit({ asset: e.target.value })}
            >
              {!available.length && <option>No media yet</option>}
              {available.map((x: any) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <Btn icon={Upload} title="Import media" onClick={() => upload()} />
          </div>
          <label>
            Caption
            <textarea
              rows={7}
              value={s.body}
              placeholder="Share the story behind your project…"
              onChange={(e) => edit({ body: e.target.value })}
            />
          </label>
          <Field
            name="Hashtags"
            placeholder="#creator #design"
            value={s.tags}
            onChange={(tags: string) => edit({ tags })}
          />
          {accounts.Instagram?.connected &&
            s.platforms.includes('Instagram') && (
              <Field
                name="Instagram · public HTTPS URL of this media"
                value={s.url}
                onChange={(url: string) => edit({ url })}
              />
            )}
          <div className="flex wrap">
            <Btn
              text="Copy text"
              icon={Copy}
              onClick={async () => {
                await navigator.clipboard.writeText(text)
                toast('Copied')
              }}
            />
            <Btn text="Caption" icon={Download} onClick={manual} />
            <Btn
              text="Media"
              icon={Download}
              disabled={!a}
              onClick={async () => download(a.name, await get(a.id))}
            />
          </div>
          <Btn
            className="primary wide"
            icon={Send}
            text={
              ready.length ? 'Review post' : 'Direct publishing unavailable'
            }
            disabled={!ready.length || !!busy}
            onClick={() => show(true)}
          />
          <hr />
          <h3>Publishing history</h3>
          {s.history.length ? (
            s.history.map((h: any, i: number) => (
              <p key={i} style={{ overflowWrap: 'anywhere' }}>
                {h.platform} · {h.result}
                <small>{new Date(h.date).toLocaleString()}</small>
              </p>
            ))
          ) : (
            <p>No activity yet.</p>
          )}
        </div>
      </div>
      <div className="column end" style={{ width: '34%' }}>
        <Split side="right" />
        <div className="inside">
          <h3>Post preview</h3>
          <hr />
          <b>{p.name}</b>
          {a && (
            <div style={{ marginTop: 14 }}>
              {a.type.startsWith('video') ? (
                <video controls width="100%" src={media.get(a.id)} />
              ) : (
                <img width="100%" src={media.get(a.id)} />
              )}
            </div>
          )}
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {text}
          </p>
        </div>
      </div>
      {modal && (
        <Modal title="Confirm publishing" close={() => show(false)}>
          <p>
            Send to {ready.join(', ')} only. Facebook and Instagram publish to
            your page or business profile. YouTube uploads are private. LinkedIn
            posts the text publicly without attachments.
          </p>
          <Btn text="Publish now" className="primary wide" onClick={send} />
        </Modal>
      )}
    </div>
  )
}
