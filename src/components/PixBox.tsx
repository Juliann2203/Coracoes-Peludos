import { useState } from 'react'
import { brl } from '../lib/labels'
import { pixTypeLabel } from '../lib/pix'
import type { PixInfo } from '../types'

export function PixBox({ pix }: { pix: PixInfo }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try { await navigator.clipboard.writeText(pix.pix_key); setCopied(true); window.setTimeout(() => setCopied(false), 2500) }
    catch { setCopied(false) }
  }
  return <div className="pa-pix">
    <p><strong>{pix.org_name}</strong> · {brl(pix.amount)}</p>
    <small>{pixTypeLabel(pix.pix_type)}</small>
    <code>{pix.pix_key}</code>
    <button type="button" className="button outline small" onClick={copy}>{copied ? 'Copiado!' : 'Copiar chave'}</button>
  </div>
}
