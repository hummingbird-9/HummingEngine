# HummingProxy

> **License:** Original HummingEngine code and interface are covered by the [HummingbirdTech Restricted Use License (HRUL) v1.2](LICENSE). Third-party engines and transports retain their own licenses; see [LICENSES.md](LICENSES.md). Source-only forks and edited repositories are allowed with prominent credit. Qualifying offline/local-use desktop and mobile builds, installers, executables, and binaries may be distributed with this license and visible credit when they cannot be deployed as a website or public service as distributed. Public web deployment, Web-Deployable Artifacts, and commercial or organizational use require prior written permission.


HummingProxy bundles the original Scramjet 2.0.67-alpha.2 as its default, Scramjet 2.1.0 as an additional stable-package fallback, and Scramjet 1.1.0 as the final fallback. Each Scramjet 2 build uses its matching controller and utilities.

## Render deployment with Tor

This version includes a Dockerfile that installs the Tor daemon and the Python Wisp server. The Wisp process is configured to use `socks5h://127.0.0.1:9050` and block UDP. HummingProxy verifies the Tor exit through `check.torproject.org/api/ip` before reporting Tor available and accepting `/tor-wisp/` WebSocket connections.

The existing Render service is **Node**. Merely uploading Dockerfile does **not** switch its runtime. To use built-in Tor, create a Render Docker service using this repository, `Dockerfile` at repo root, and the Free plan, or use a Blueprint from `render.yaml`. This may result in a different service URL. If remaining on the current Node service, Tor stays unavailable unless a separately configured Tor Wisp is provided.

Docker free-tier compatibility is not guaranteed: 512 MB memory and limited CPU can make Tor bootstrap slow or result in service restarts. Logs should be checked for Tor bootstrap, Python Wisp startup and port binding. The check endpoint must be reachable. Tor availability is verified, not assumed.

The Python Wisp server is AGPL-3.0 licensed. Review the relevant license and source-sharing requirements before distributing or operating a modified version. It is installed from PyPI in the Docker image.

## Existing Node runtime without Tor

Build command: `npm install && npm run build`

Start command: `npm start`

The regular Wisp relay runs in the Node server. Built-in Tor is only available with the Docker stack. `TOR_WISP_URL` remains an optional external route.

## Notes

Tabs and bookmarks are stored locally on the device. Tabs restore as URLs after reload, and load individually when selected to conserve Chromebook memory. Tabs are limited to five. Bookmark removal is available through right-click or long context menu.

The loader now sizes the supplied PNG without stretching it. If the PNG itself is low resolution, browsers cannot add missing pixels; use a larger copy of the same image to fully resolve blur.

The project hasn't been tested against Render's live Docker build, third-party websites, managed Chromebooks or a Tor bootstrap under the Free plan. A 404 during Render cold start or network policy blocks cannot be fixed by frontend changes alone. Some sites break under Scramjet due to browser, worker or site compatibility. Do not treat this as an anonymity guarantee: the hosting provider and relay can observe connection metadata and endpoints can identify the browser.

Public Wisp endpoints can be abused. Do not share a public deployment widely without rate limiting, access controls and outbound abuse prevention.

## Scramjet 2 default and stable fallback

The default remains the original **Scramjet 2.0.67-alpha.2** runtime. It is deliberately kept separate from the additional **Scramjet 2.1.0** runtime so adding the stable-package fallback does not silently change the default proxy engine.

Settings → Scramjet version offers the original Scramjet 2 alpha (default), Scramjet 2.1.0 (stable fallback), and Scramjet 1.1.0. With automatic fallback enabled, the default alpha tries Scramjet 2.1.0 next, then Scramjet 1.1.0. Selecting another version changes the fallback order accordingly. Saved tab addresses and bookmarks are retained when changing engines.

The alpha runtime uses its own `/v2/` service-worker scope and pinned packages: core 2.0.67-alpha.2, controller 0.0.14, and utilities 0.0.3. The separate 2.1.0 runtime uses its own `/v2-stable/` scope and matching packages: core 2.1.0, controller 0.1.0, and utilities 0.1.0. Both share the pinned libcurl 2.0.6 and Epoxy 3.0.2 transports. Scramjet 1.1.0 remains the final fallback.

The Pages build verifies every pinned package version, stages both Scramjet 2 runtimes locally, and writes the deployed versions to `SCRAMJET_VERSION.txt`. Scramjet's non-prerelease package version does not guarantee compatibility with every browser or destination website. The build needs npm registry access.
 
## Custom search engine and proxy-only layout

In HummingProxy Settings, enable **Proxy-only mode** to remove the home screen, tab strip, browser toolbar, bookmark bar and HummingProxy page background. The proxied page fills the window, while the Settings and Diagnostics buttons remain available. Disable this option to return to the full HummingProxy interface.

The same Settings panel shows the current **Chrome custom search URL** and has a copy button. In Chrome, open Settings → Search engine → Manage search engines and site search → Add. Use `HummingProxy` as the name, `hp` as the shortcut, and paste the copied URL (it uses `/search?q=%s`). This URL is served by the app's `/search` route and can be used independently of the optional address-bar path-search setting. Managed Chrome profiles may restrict custom search engines.

There is no application tab limit. Tabs shrink to 42px and then scroll horizontally; device RAM remains the practical limit.


### Search endpoints, including iframe embedding

- Top-level search: `/search?q=%s`
- Embedded search: append `/search?q=%s` to the HummingProxy iframe's current entry path, whatever that path is (for example, `/any-name.html/search?q=%s`).

The iframe route is path-agnostic; it does not require a filename such as `hummingproxy-iframe.html`. The server serves the app shell for iframe document requests, HTML entry paths, and any unmatched path ending in `/search`. The client reads `q` when embedded and preserves the iframe entry path when generating the iframe search URL. If you use a custom domain such as `example.com`, that domain must host HummingProxy or reverse-proxy those requests to the HummingProxy server; an iframe's parent-page URL alone does not route requests to another origin.


## GitHub Pages static deployment

The `Deploy HummingEngine to GitHub Pages` workflow publishes the browser UI and bundled Static Scramjet assets whenever `main` is updated. In the repository's **Settings → Pages**, set the source to **GitHub Actions** once. The build automatically uses the project-site base path `/HummingEngine/`; the expected site URL is `https://hummingbird-9.github.io/HummingEngine/`.

GitHub Pages hosts static files only. It does not run this repository's Fastify server, Docker, Tor, or its Wisp relay. Static Scramjet therefore uses the external WebSocket relay configured in `public/static/wisp.txt` (currently `wss://anura.pro/wisp/`). You can change that URL to a Wisp endpoint you operate. The relay's availability, bandwidth, and response time still affect proxied pages, but the HummingProxy app itself no longer needs a running Render web service.

GitHub Pages locks the runtime to the bundled **Static Scramjet** build; server-dependent Scramjet 1/2 and Tor options are not used there. The Pages artifact includes a query-aware `404.html` fallback so search-engine URLs such as `/HummingEngine/search?q=%s` and iframe `search?q=` links resolve to the app. Search launches use a full-window proxy view with only **Settings** and **Diagnostics** visible. Copy the Chrome search URL in Settings to add HummingProxy as a default search engine.

In normal browser mode the browser tabs and page canvas also fill the viewport. Links requesting a new tab and calls to `window.open()` are routed into HummingProxy tabs; while in search/proxy-only mode they open another HummingProxy page.
