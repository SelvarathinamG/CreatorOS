const { safeStorage, shell } = require('electron')
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http'),
  crypto = require('node:crypto')
const redirect = 'http://127.0.0.1:43891/oauth/callback'
const meta = 'https://graph.facebook.com/v23.0/'
const pageScope = 'pages_show_list,pages_read_engagement'
const providers = {
  YouTube: [
    'https://accounts.google.com/o/oauth2/v2/auth',
    'https://oauth2.googleapis.com/token',
    'https://www.googleapis.com/auth/youtube.upload',
  ],
  Facebook: [
    'https://www.facebook.com/v23.0/dialog/oauth',
    meta + 'oauth/access_token',
    pageScope + ',pages_manage_posts',
  ],
  Instagram: [
    'https://www.facebook.com/v23.0/dialog/oauth',
    meta + 'oauth/access_token',
    pageScope + ',instagram_basic,instagram_content_publish',
  ],
  LinkedIn: [
    'https://www.linkedin.com/oauth/v2/authorization',
    'https://www.linkedin.com/oauth/v2/accessToken',
    'openid profile w_member_social',
  ],
}
const request = async (url, options = {}) => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(180000),
    ...options,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.error)
    throw Error(
      'Provider HTTP ' +
        response.status +
        ' · ' +
        String(
          data.error?.message ||
            data.error_description ||
            data.message ||
            'Check app permissions and reconnect.',
        )
          .replace(/(access_token|client_secret)=[^&\s]+/gi, '$1=[redacted]')
          .slice(0, 180),
    )
  return data
}
const random = () => crypto.randomBytes(32).toString('base64url')
function authorize(n, id) {
  const [auth, , scope] = providers[n],
    state = random(),
    verifier = random()
  const params = new URLSearchParams({
    response_type: 'code',
    redirect_uri: redirect,
    client_id: id,
    scope,
    state,
  })
  if (n === 'YouTube') {
    params.set('code_challenge_method', 'S256')
    params.set(
      'code_challenge',
      crypto.createHash('sha256').update(verifier).digest('base64url'),
    )
  }
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, redirect)
      if (
        u.pathname !== '/oauth/callback' ||
        u.searchParams.get('state') !== state
      ) {
        res.writeHead(400)
        res.end('Invalid request')
        return
      }
      const code = u.searchParams.get('code')
      res.writeHead(200, {
        'Content-Type': 'text/plain',
        'Cache-Control': 'no-store',
      })
      res.end('Return to CreatorOS to check the result.')
      close()
      if (code) resolve({ code, verifier })
      else reject(Error('Authorization declined.'))
    })
    function close() {
      clearTimeout(timer)
      server.close()
    }
    const timer = setTimeout(() => {
      close()
      reject(Error('Authorization timed out.'))
    }, 150000)
    server.on('error', (e) => {
      close()
      reject(e)
    })
    server.listen(43891, '127.0.0.1', () =>
      shell.openExternal(auth + '?' + params).catch((e) => {
        close()
        reject(e)
      }),
    )
  })
}
module.exports = (home) => {
  const file = path.join(home, 'sessions.bin'),
    cfg = path.join(home, 'oauth.json')
  const config = () =>
    fs.existsSync(cfg) ? JSON.parse(fs.readFileSync(cfg, 'utf8')) : {}
  const sessions = () =>
    fs.existsSync(file)
      ? JSON.parse(safeStorage.decryptString(fs.readFileSync(file)))
      : {}
  function save(accounts) {
    if (!safeStorage.isEncryptionAvailable())
      throw Error('OS encryption unavailable')
    fs.writeFileSync(
      file,
      safeStorage.encryptString(JSON.stringify(accounts)),
      { mode: 0o600 },
    )
  }
  const accounts = () => {
    const c = config(),
      s = sessions()
    return Object.fromEntries(
      Object.keys(providers).map((n) => [
        n,
        {
          configured: Boolean(c[n]?.clientId),
          connected: !!s[n] && s[n].expires > Date.now(),
          label: s[n]?.label,
        },
      ]),
    )
  }
  async function connect(n, disconnect) {
    if (!Object.hasOwn(providers, n)) throw Error('Unknown provider')
    if (disconnect) {
      const all = sessions()
      delete all[n]
      save(all)
      return
    }
    const info = config()[n],
      { code, verifier } = await authorize(n, info.clientId)
    const params = new URLSearchParams({
      client_id: info.clientId,
      code,
      redirect_uri: redirect,
      grant_type: 'authorization_code',
    })
    if (info.clientSecret) params.set('client_secret', info.clientSecret)
    if (n === 'YouTube') params.set('code_verifier', verifier)
    const data = await request(providers[n][1], {
      method: 'POST',
      body: params,
    })
    if (!data.access_token) throw Error('No access token returned')
    let token = data.access_token,
      ref,
      label = 'YouTube upload grant'
    const headers = { Authorization: 'Bearer ' + token }
    if (n === 'LinkedIn') {
      const u = await request('https://api.linkedin.com/v2/userinfo', {
        headers,
      })
      if (!u.sub) throw Error('Profile permission missing')
      ref = u.sub
      label = u.name || u.sub
    } else if (n !== 'YouTube') {
      const pages = await request(
        meta +
          'me/accounts?fields=id,name,access_token,instagram_business_account',
        { headers },
      )
      const page = pages.data?.find((p) => p.id === info.pageId)
      if (!page) throw Error('Set pageId to the authorized Facebook Page ID.')
      token = page.access_token
      ref = n === 'Instagram' ? page.instagram_business_account?.id : page.id
      label = page.name
      if (!ref || !token)
        throw Error(
          'Check the linked professional account and Page permissions.',
        )
    }
    save({
      ...sessions(),
      [n]: {
        token,
        ref,
        label,
        expires: Date.now() + 1000 * (data.expires_in || 3600),
      },
    })
  }
  async function post({ n, text, name, data, type, url }) {
    const s = sessions()[n]
    if (!s || s.expires <= Date.now()) throw Error('Reconnect the account')
    const headers = { Authorization: 'Bearer ' + s.token }
    if (n === 'YouTube') {
      const boundary = random(),
        meta = {
          snippet: { title: name.slice(0, 95), description: text },
          status: { privacyStatus: 'private' },
        }
      const body = new Blob([
        '--' +
          boundary +
          '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
          JSON.stringify(meta) +
          '\r\n--' +
          boundary +
          '\r\nContent-Type: ' +
          type +
          '\r\n\r\n',
        data,
        '\r\n--' + boundary + '--\r\n',
      ])
      const r = await request(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'multipart/related; boundary=' + boundary,
          },
          body,
        },
      )
      if (!r.id) throw Error('No upload receipt')
      return 'private upload ' + r.id
    }
    if (n === 'LinkedIn') {
      const r = await request('https://api.linkedin.com/rest/posts', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'LinkedIn-Version': config().LinkedIn.version || '202601',
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify({
          author: 'urn:li:person:' + s.ref,
          commentary: text,
          visibility: 'PUBLIC',
          distribution: {
            feedDistribution: 'MAIN_FEED',
            targetEntities: [],
            thirdPartyDistributionChannels: [],
          },
          lifecycleState: 'PUBLISHED',
          isReshareDisabledByAuthor: false,
        }),
      })
      return r.id || 'LinkedIn accepted'
    }
    const send = (endpoint, body) =>
      request(meta + s.ref + '/' + endpoint, { headers, method: 'POST', body })
    const video = type.startsWith('video')
    if (n === 'Facebook') {
      const form = new FormData()
      form.set(
        'source',
        new Blob([data], { type }),
        video ? 'video.mp4' : 'photo.jpg',
      )
      form.set(video ? 'description' : 'message', text)
      const r = await send(video ? 'videos' : 'photos', form)
      if (!r.id) throw Error('No upload receipt')
      return r.id
    }
    if (n !== 'Instagram' || new URL(url).protocol !== 'https:')
      throw Error('Invalid Instagram URL')
    const container = await send(
      'media',
      new URLSearchParams(
        video
          ? { caption: text, media_type: 'REELS', video_url: url }
          : { caption: text, image_url: url },
      ),
    )
    for (let i = 0; i < 30; i++) {
      const r = await request(meta + container.id + '?fields=status_code', {
        headers,
      })
      if (r.status_code === 'FINISHED') {
        const result = await send(
          'media_publish',
          new URLSearchParams({ creation_id: container.id }),
        )
        if (!result.id) throw Error('No media receipt')
        return result.id
      }
      if (['ERROR', 'EXPIRED'].includes(r.status_code))
        throw Error('Instagram rejected this media')
      await new Promise((ok) => setTimeout(ok, 4000))
    }
    throw Error('Instagram processing timed out')
  }
  return { accounts, connect, post }
}
