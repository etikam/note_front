/**
 * Exports de la maquette au format de la grille officielle (« Cheminement de la formation ») :
 * une table par semestre, l'UE écrite une seule fois sur toutes ses lignes de cours.
 * Les deux exports reprennent exactement ce qui est affiché (filtres compris).
 */
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

import { SEMESTER_CREDITS, hoursTotal } from './maquetteModel'

const HOURS = ['cm', 'td', 'tp', 'tpe']
const EVAL = ['cc', 'tp', 'ct']

/** Une ligne par cours ; ``first`` = première ligne de son UE (qui porte code, intitulé, crédits). */
export function semesterRows(slot) {
  const rows = []
  for (const unit of slot.visibleUnits) {
    const courses = unit.visibleCourses
    if (!courses.length) {
      rows.push({ unit, course: null, first: true, span: 1 })
      continue
    }
    courses.forEach((course, i) => rows.push({ unit, course, first: i === 0, span: courses.length }))
  }
  return rows
}

export function semesterTotals(slot) {
  const courses = slot.visibleUnits.flatMap((u) => u.visibleCourses)
  const hours = { cm: 0, td: 0, tp: 0, tpe: 0 }
  for (const c of courses) for (const k of HOURS) hours[k] += c.info.hours?.[k] || 0
  return {
    unitCredits: slot.visibleUnits.reduce((s, u) => s + u.total_credits, 0),
    courseCredits: courses.reduce((s, c) => s + Number(c.credits || 0), 0),
    hours,
    total: hoursTotal(hours),
  }
}

export const semesterTitle = (slot) => `Semestre ${slot.semester} — ${slot.level.name} (${slot.credits}/${SEMESTER_CREDITS} crédits)`

// jsPDF (polices standard) n'écrit que le jeu Latin-1 : on remplace la typographie au-delà.
const PDF_SUBSTITUTES = new Map([
  [0x2018, "'"], [0x2019, "'"], [0x02bc, "'"], [0x201c, '"'], [0x201d, '"'],
  [0x2013, '-'], [0x2014, '-'], [0x2011, '-'], [0x2026, '...'], [0x2265, '>='], [0x2264, '<='],
  [0x0153, 'oe'], [0x0152, 'OE'], [0x00a0, ' '], [0x202f, ' '],
])

function pdfText(value) {
  let out = ''
  for (const ch of String(value ?? '')) {
    const code = ch.codePointAt(0)
    out += PDF_SUBSTITUTES.get(code) ?? (code > 0xff ? '?' : ch)
  }
  return out
}

const fileSafe = (s) =>
  Array.from(String(s ?? 'maquette').normalize('NFD'))
    .filter((ch) => {
      const code = ch.codePointAt(0)
      return code < 0x300 || code > 0x36f
    })
    .join('')
    .replace(/[^A-Za-z0-9_-]+/g, '_')

export function exportMaquettePdf(view, meta) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const width = doc.internal.pageSize.getWidth()
  const height = doc.internal.pageSize.getHeight()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(24, 24, 27)
  doc.text(pdfText(meta.programName), 14, 16, { maxWidth: width - 28 })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(82, 82, 91)
  doc.text(pdfText([meta.programCode, `Année ${meta.yearLabel}`, meta.statusLabel].filter(Boolean).join(' · ')), 14, 22)
  let y = 27
  if (meta.filters.length) {
    doc.setTextColor(194, 65, 12)
    doc.text(pdfText(`Extrait filtré : ${meta.filters.join(' · ')}`), 14, y, { maxWidth: width - 28 })
    y += 5
  }

  view.semesters.forEach((slot) => {
    const rows = semesterRows(slot)
    const totals = semesterTotals(slot)
    if (y > height - 40) {
      doc.addPage()
      y = 16
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(55, 48, 163)
    doc.text(pdfText(semesterTitle(slot)), 14, y + 4)

    const body = rows.map(({ unit, course, first, span }) => {
      const ue = first
        ? [
            { content: pdfText(unit.code), rowSpan: span, styles: { fontStyle: 'bold' } },
            { content: pdfText(unit.name), rowSpan: span, styles: { fontStyle: 'bold' } },
            { content: unit.total_credits, rowSpan: span, styles: { halign: 'center', fontStyle: 'bold' } },
          ]
        : []
      if (!course) {
        return [...ue, { content: pdfText(unit.description || 'Cours à définir'), colSpan: 11, styles: { fontStyle: 'italic', textColor: [113, 113, 122] } }]
      }
      const h = course.info.hours
      const ev = course.info.evaluation
      return [
        ...ue,
        pdfText(course.code),
        pdfText(course.name),
        { content: course.credits, styles: { halign: 'center' } },
        ...HOURS.map((k) => ({ content: h ? h[k] || '-' : '', styles: { halign: 'center' } })),
        { content: h ? hoursTotal(h) : '', styles: { halign: 'center', fontStyle: 'bold' } },
        ...EVAL.map((k) => ({ content: ev ? (ev[k] ? 'X' : '-') : '', styles: { halign: 'center' } })),
      ]
    })
    body.push([
      { content: 'Total du semestre', colSpan: 2, styles: { fontStyle: 'bold' } },
      { content: totals.unitCredits, styles: { halign: 'center', fontStyle: 'bold' } },
      { content: '', colSpan: 2 },
      { content: totals.courseCredits, styles: { halign: 'center', fontStyle: 'bold' } },
      ...HOURS.map((k) => ({ content: totals.hours[k], styles: { halign: 'center', fontStyle: 'bold' } })),
      { content: totals.total, styles: { halign: 'center', fontStyle: 'bold' } },
      { content: '', colSpan: 3 },
    ])

    autoTable(doc, {
      startY: y + 7,
      head: [
        [
          { content: "Unité d'enseignement (UE)", colSpan: 3 },
          { content: 'Cours / ECUE', colSpan: 3 },
          { content: 'Volume horaire (h)', colSpan: 5 },
          { content: 'Évaluation', colSpan: 3 },
        ],
        ['Code', 'Intitulé', 'Cr.', 'Code', 'Intitulé', 'Cr.', 'CM', 'TD', 'TP', 'TPE', 'Total', 'CC', 'TP', 'CT'],
      ],
      body,
      theme: 'grid',
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8, cellPadding: 1.6, lineColor: [212, 212, 216], lineWidth: 0.15, textColor: [24, 24, 27], valign: 'middle' },
      headStyles: { fillColor: [238, 242, 255], textColor: [49, 46, 129], fontStyle: 'bold', halign: 'center' },
      columnStyles: {
        0: { cellWidth: 20 }, 1: { cellWidth: 48 }, 2: { cellWidth: 10 }, 3: { cellWidth: 22 }, 4: { cellWidth: 'auto' },
        5: { cellWidth: 10 }, 6: { cellWidth: 11 }, 7: { cellWidth: 11 }, 8: { cellWidth: 11 }, 9: { cellWidth: 11 },
        10: { cellWidth: 13 }, 11: { cellWidth: 9 }, 12: { cellWidth: 9 }, 13: { cellWidth: 9 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.row.index === body.length - 1) data.cell.styles.fillColor = [244, 244, 245]
      },
    })
    y = (doc.lastAutoTable?.finalY ?? y + 20) + 9
  })

  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(113, 113, 122)
    doc.text(pdfText(`${meta.programCode} · Maquette ${meta.yearLabel} · généré le ${new Date().toLocaleDateString('fr-FR')}`), 14, height - 7)
    doc.text(`Page ${p}/${pages}`, width - 14, height - 7, { align: 'right' })
  }
  doc.save(`maquette_${fileSafe(meta.programCode)}_${fileSafe(meta.yearLabel)}.pdf`)
}

const esc = (v) =>
  String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function maquetteHtml(view, meta) {
  const sections = view.semesters
    .map((slot) => {
      const totals = semesterTotals(slot)
      const rows = semesterRows(slot)
        .map(({ unit, course, first, span }) => {
          const ue = first
            ? `<td rowspan="${span}" class="ue mono">${esc(unit.code)}</td><td rowspan="${span}" class="ue">${esc(unit.name)}</td><td rowspan="${span}" class="c ue">${esc(unit.total_credits)}</td>`
            : ''
          if (!course) return `<tr class="ue-start">${ue}<td colspan="11" class="muted">${esc(unit.description || 'Cours à définir')}</td></tr>`
          const h = course.info.hours
          const ev = course.info.evaluation
          return `<tr class="${first ? 'ue-start' : ''}">${ue}<td class="mono">${esc(course.code)}</td><td>${esc(course.name)}</td><td class="c">${esc(course.credits)}</td>${HOURS.map((k) => `<td class="c">${h ? esc(h[k] || '-') : ''}</td>`).join('')}<td class="c b">${h ? hoursTotal(h) : ''}</td>${EVAL.map((k) => `<td class="c">${ev ? (ev[k] ? 'X' : '-') : ''}</td>`).join('')}</tr>`
        })
        .join('')
      return `<section><h2>${esc(semesterTitle(slot))}</h2><table>
<thead><tr><th colspan="3">Unité d’enseignement (UE)</th><th colspan="3">Cours / ECUE</th><th colspan="5">Volume horaire (h)</th><th colspan="3">Évaluation</th></tr>
<tr><th>Code</th><th>Intitulé</th><th>Cr.</th><th>Code</th><th>Intitulé</th><th>Cr.</th><th>CM</th><th>TD</th><th>TP</th><th>TPE</th><th>Total</th><th>CC</th><th>TP</th><th>CT</th></tr></thead>
<tbody>${rows}<tr class="total"><td colspan="2">Total du semestre</td><td class="c">${totals.unitCredits}</td><td colspan="2"></td><td class="c">${totals.courseCredits}</td>${HOURS.map((k) => `<td class="c">${totals.hours[k]}</td>`).join('')}<td class="c">${totals.total}</td><td colspan="3"></td></tr></tbody></table></section>`
    })
    .join('')
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Maquette ${esc(meta.programCode)} ${esc(meta.yearLabel)}</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
body { font-family: Inter, Arial, sans-serif; color: #18181b; margin: 0; font-size: 11px; }
h1 { font-size: 18px; margin: 0 0 2px; } .meta { color: #52525b; margin: 0 0 4px; } .filters { color: #c2410c; margin: 0 0 8px; }
section { margin-top: 14px; } h2 { font-size: 13px; color: #3730a3; margin: 0 0 5px; break-after: avoid; }
table { width: 100%; border-collapse: collapse; } tr { break-inside: avoid; }
th, td { border: 1px solid #d4d4d8; padding: 3px 5px; vertical-align: middle; }
th { background: #eef2ff; color: #312e81; font-weight: 600; }
td.ue { font-weight: 600; background: #fafafa; } .mono { font-family: ui-monospace, Menlo, monospace; font-size: 10px; white-space: nowrap; }
.c { text-align: center; } .b { font-weight: 600; } .muted { color: #71717a; font-style: italic; }
tr.ue-start td { border-top: 1.5px solid #a1a1aa; } tr.total td { background: #f4f4f5; font-weight: 700; }
</style></head><body>
<h1>${esc(meta.programName)}</h1>
<p class="meta">${esc([meta.programCode, `Année ${meta.yearLabel}`, meta.statusLabel].filter(Boolean).join(' · '))}</p>
${meta.filters.length ? `<p class="filters">Extrait filtré : ${esc(meta.filters.join(' · '))}</p>` : ''}
${sections || '<p>Aucune UE pour ces filtres.</p>'}
</body></html>`
}

/** Imprime via un cadre caché (sans ouvrir de fenêtre ni imprimer l'interface). */
export function printMaquette(view, meta) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  document.body.appendChild(frame)
  const fdoc = frame.contentDocument
  fdoc.open()
  fdoc.write(maquetteHtml(view, meta))
  fdoc.close()
  const go = () => {
    frame.contentWindow.focus()
    frame.contentWindow.print()
    setTimeout(() => frame.remove(), 1000)
  }
  if (fdoc.readyState === 'complete') setTimeout(go, 50)
  else frame.onload = go
}
