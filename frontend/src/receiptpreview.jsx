import { useState } from 'react'
import { api } from './api'
import { Button, Modal, toast, toastErr } from './ui'

/* A "this is what will be sent" modal: the exact email (to, subject, body) or message text, with one deliberate
   confirm. Used before an invoice receipt or a pre-order receipt goes to the client, and for the WhatsApp text. */
export function EmailPreview({ to, subject, body, note }) {
  return (
    <div className="space-y-3" data-email-preview>
      {note ? <p className="text-sm text-fg/70">{note}</p> : null}
      <div className="rounded-lg border border-line bg-parchment/60 p-4 text-sm">
        <p className="text-xs uppercase tracking-wider text-fg/50">To</p>
        <p className="font-medium" data-preview-to>{to || 'No email on file'}</p>
        <p className="mt-3 text-xs uppercase tracking-wider text-fg/50">Subject</p>
        <p className="font-medium" data-preview-subject>{subject}</p>
        <p className="mt-3 text-xs uppercase tracking-wider text-fg/50">Message</p>
        <pre className="mt-1 whitespace-pre-wrap font-sans text-sm leading-relaxed text-fg/90" data-preview-body>{body}</pre>
      </div>
    </div>
  )
}

/* The designed receipt the client actually receives (a real render of the document), with the email that carries
   the link folded underneath. */
export function DocPreview({ url, to, subject, body, note }) {
  return (
    <div className="space-y-3" data-doc-preview>
      {note ? <p className="text-sm text-fg/70">{note}</p> : null}
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        <iframe title="Receipt preview" src={url} className="h-[58vh] w-full" data-receipt-frame />
      </div>
      <div className="flex justify-end"><a href={url} target="_blank" rel="noreferrer" className="text-xs text-copper underline">Open the receipt in a new tab</a></div>
      <details className="rounded-lg border border-line bg-parchment/60 px-4 py-3 text-sm" data-email-details>
        <summary className="cursor-pointer font-medium">The email that carries it{to ? ` · to ${to}` : ' · no email on file'}</summary>
        <p className="mt-3 text-xs uppercase tracking-wider text-fg/50">Subject</p>
        <p className="font-medium" data-preview-subject>{subject}</p>
        <p className="mt-3 text-xs uppercase tracking-wider text-fg/50">Message</p>
        <pre className="mt-1 whitespace-pre-wrap font-sans text-sm leading-relaxed text-fg/90" data-preview-body>{body}</pre>
        <p className="sr-only" data-preview-to>{to || ''}</p>
      </details>
    </div>
  )
}

export function PreviewModal({ open, onClose, title, children, confirmLabel, onConfirm, busy = false, confirmDisabled = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} wide
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Not yet</Button>{onConfirm ? <Button onClick={onConfirm} disabled={busy || confirmDisabled} data-preview-confirm>{busy ? 'Sending…' : confirmLabel}</Button> : null}</div>}>
      {children}
    </Modal>
  )
}

/* "Confirm paid + receipt" for an invoice, the same everywhere (Finance, Money, the invoice editor): fetch exactly what
   will go, show the designed receipt + the email, and only on confirm mark it paid (if it isn't) and email the client.
   start(inv, name) opens the preview; render `modal` once on the page. onDone runs after a receipt goes. */
export function receiptLabel(inv) {
  return inv?.status === 'paid' ? 'Send receipt' : 'Confirm paid + receipt'
}
export function canReceipt(inv) {
  return !!inv?.id && inv.status !== 'void' && !inv.file_url && !inv.file
}
export function useInvoiceReceipt({ onDone } = {}) {
  const [preview, setPreview] = useState(null) // {inv, name, to, subject, body, marks_paid, receipt_url}
  const [busyId, setBusyId] = useState(null)
  const start = async (inv, name = '') => {
    if (!inv?.id) return
    setBusyId(inv.id)
    try { const p = await api.get(`/invoices/${inv.id}/receipt-preview`); setPreview({ inv, name, ...p }) } catch (e) { toastErr(e) } finally { setBusyId(null) }
  }
  const confirm = async () => {
    const inv = preview?.inv
    if (!inv) return
    setBusyId(inv.id)
    try {
      const r = await api.post(`/invoices/${inv.id}/receipt`)
      // Now paid: its job moves on in the Diary (booked), the same as saving the invoice as paid would. Best effort.
      if (r?.service_date && r?.client_id) await api.post(`/invoices/${inv.id}/sync-booking`).catch(() => {})
      toast(r.emailed ? 'Receipt emailed to the client' : 'Marked paid. No client email on file, so nothing was sent.', 'sage')
      setPreview(null)
      onDone?.(r)
    } catch (e) { toastErr(e) } finally { setBusyId(null) }
  }
  const modal = (
    <PreviewModal open={!!preview} onClose={() => setPreview(null)} title={preview?.marks_paid ? 'Confirm paid + send this receipt?' : 'Send this receipt?'}
      confirmLabel={preview?.to ? (preview?.marks_paid ? 'Confirm paid & send' : 'Send receipt') : 'Mark paid (nothing to send)'} onConfirm={confirm}
      busy={!!preview && busyId === preview.inv.id}>
      {preview ? <DocPreview url={preview.receipt_url} to={preview.to} subject={preview.subject} body={preview.body}
        note={preview.marks_paid
          ? `This is the receipt ${preview.name || 'the client'} will receive. ${preview.inv.number || 'The invoice'} is marked paid today on confirm, and the email below carries the link.`
          : 'The invoice is already marked paid. This receipt and the email below go to the client exactly as shown.'} /> : null}
    </PreviewModal>
  )
  return { start, modal, busyId }
}
