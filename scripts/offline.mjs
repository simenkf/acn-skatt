// Build a self-contained file for local use alongside the site for GitHub Pages.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const html = readFileSync('dist/index.html', 'utf8')
const asset = (ext) => {
  const file = html.match(new RegExp('"(\\./assets/[a-zA-Z0-9_-]+\\.' + ext + ')"'))?.[1]
  if (!file) throw Error('Mangler ressurs i produksjonsbygget')
  return readFileSync('dist/' + file, 'utf8')
}
const js = asset('js')
  .replace(/<\/script/gi, '<\\/script')
  .replace(/\r\n?/g, '\n')
const css = asset('css')
const deps = [
  '@fontsource-variable/inter',
  '@fontsource-variable/manrope',
  '@lucide/vue',
  'vue',
  'fflate',
  'decimal.js',
  'driver.js',
  'zod',
]
const licenses = deps
  .map((dep) => {
    const dir = 'node_modules/' + dep + '/'
    const file = dep === 'decimal.js' ? 'LICENCE.md' : dep === 'driver.js' ? 'license' : 'LICENSE'
    return dep + '\n' + readFileSync(dir + file, 'utf8').replaceAll('--', '—')
  })
  .join('\n\n')
const secure = (source, script) =>
  source.replace(
    '<head>',
    () =>
      "<head>\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; script-src " +
      script +
      "; style-src 'self' 'unsafe-inline'; font-src data:; img-src data:;\">",
  ) +
  '\n<!--\n' +
  licenses +
  '\n-->\n'
const offline = html
  .replace(/<script [^>]+><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js + '</script></body>')
if (offline.includes('./assets/') || /url\((?!["']?data:)/.test(css))
  throw Error('Bygget er ikke selvstendig')
mkdirSync('artifacts', { recursive: true })
const digest = createHash('sha256').update(js).digest('base64')
writeFileSync('artifacts/ACN-Skatt.html', secure(offline, "'sha256-" + digest + "'"))
writeFileSync('dist/index.html', secure(html, "'self'"))
writeFileSync('dist/ACN-Skatt.html', readFileSync('artifacts/ACN-Skatt.html'))
