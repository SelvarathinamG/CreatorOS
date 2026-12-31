# Social Hub configuration

Manual export works immediately. Select content, enter a caption and hashtags, choose platforms, then download Media and Caption separately. A caption export entry is never a publishing confirmation.

Desktop connectors are development adapters for user-owned provider apps. They are not pre-authorized. Never type a social account password into CreatorOS. Configure provider developer consoles first. Where supported, allow the exact loopback redirect http://127.0.0.1:43891/oauth/callback and assign your test account. Policies, redirect restrictions and access requirements vary. If the provider requires a verified HTTPS service or disallows loopback, use manual export until an approved backend is available.

Put a private oauth.json file in the Electron user data folder, typically %APPDATA%/CreatorOS on Windows, and restart. Include only needed providers. Do not commit or distribute this file. The following entries are examples with placeholders.

```json
{
  "YouTube": {"clientId":"YOUR_DESKTOP_CLIENT_ID","clientSecret":"IF_REQUIRED"},
  "Facebook": {"clientId":"META_APP_ID","clientSecret":"META_APP_SECRET","pageId":"PAGE_ID"},
  "Instagram": {"clientId":"META_APP_ID","clientSecret":"META_APP_SECRET","pageId":"PAGE_ID"},
  "LinkedIn": {"clientId":"LINKEDIN_ID","clientSecret":"LINKEDIN_SECRET","version":"202601"}
}
```

For personal development, restrict file access to your OS user. Client secrets stored this way are plaintext and cannot be protected in distributed desktop builds. Use confidential client providers only with your own development credentials. Public releases require server-side handling of confidential exchanges. OAuth state is checked. YouTube also uses PKCE. Access grants are saved separately using Electron safeStorage. Expired grants must be reconnected. Disconnect deletes the local session. Revoke permission in the provider's security settings to invalidate the remote grant.

| Provider | Adapter | Required setup |
| --- | --- | --- |
| YouTube | Private video upload with project title and description | Google OAuth desktop client, YouTube Data API v3 and youtube.upload |
| Facebook | Page photo or video with caption | Meta Page access, pages_show_list, pages_read_engagement, pages_manage_posts |
| Instagram | Professional profile photo or Reel via linked Page | instagram_basic, instagram_content_publish, Page access and externally reachable HTTPS media URL. The URL must point to the intended public JPEG or video. The local file is not uploaded to hosting. |
| LinkedIn | Public member text post | OpenID profile, w_member_social, supported LinkedIn API version |

Only eligible selected platforms appear in the confirmation. Uploads run sequentially and show the current platform and outcome, not byte-level progress. The desktop direct-upload cap is 150 MiB per file. API acceptance does not guarantee processing or publication. Provider review, rate limits, roles, media constraints and expiration can prevent access. Test privately on accounts you control before sharing publicly. These integrations have not been exercised with live credentials.
