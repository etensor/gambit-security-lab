import katex from 'katex'
export function escape(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
export function rich(text, strict = false) {
  text = text.replace(/\n+\s*(\$\$[\s\S]+?\$\$)\s*\n*/g, '$1')
  const tokens = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+`)/g
  return text
    .split(tokens)
    .map((part, index) => {
      if (!(index % 2)) return escape(part).replaceAll('\n', '<br>')
      if (part.startsWith('`')) return '<code>' + escape(part.slice(1, -1)) + '</code>'
      const displayMode = part.startsWith('$$')
      const n = displayMode ? 2 : 1
      try {
        return katex.renderToString(part.slice(n, -n), {
          displayMode,
          trust: false,
          throwOnError: true,
          maxSize: 20,
          maxExpand: 500,
          strict: 'ignore',
        })
      } catch (err) {
        if (strict) throw err
        return '<code class="invalid">' + escape(part) + '</code>'
      }
    })
    .join('')
}
