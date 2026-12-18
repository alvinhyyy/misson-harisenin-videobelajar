// Builds every database deliverable from model.mjs:
//   database/schema.sql, database/erd/* (PNG, PDF, draw.io) and database/docs/*.pdf
//   (A4 documentation + 16:9 slide deck with a transparent background for the submission template)
// Usage: node database/scripts/build.mjs [sql|erd|docs|slides]   (no argument = everything)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  dataTypePrinciples,
  entityMap,
  indexConsiderations,
  manyToMany,
  meta,
  namingReasons,
  namingRules,
  relationNotes,
  tables,
} from './model.mjs'
import { openBrowser } from './chrome.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ERD_DIR = join(ROOT, 'erd')
const DOCS_DIR = join(ROOT, 'docs')
const ERD_BASENAME = 'erd-edu-course'
const DOC_BASENAME = 'dokumentasi-skema-database'

const GROUPS = {
  user: { label: 'Pengguna', color: '#1d4ed8' },
  catalog: { label: 'Katalog Kelas', color: '#15803d' },
  learning: { label: 'Pembelajaran / Kelas Saya', color: '#7e22ce' },
  payment: { label: 'Transaksi & Ulasan', color: '#c2410c' },
}

/* ---------- Model helpers ---------- */

const tableByName = new Map(tables.map((table) => [table.name, table]))
const pkColumns = (table) => table.columns.filter((column) => column.pk).map((column) => column.name)
const pkOf = (name) => tableByName.get(name).columns.find((column) => column.name === 'id')

const relations = tables.flatMap((table) =>
  table.columns
    .filter((column) => column.fk)
    .map((column) => ({
      ...column.fk,
      parent: column.fk.table,
      parentColumn: column.fk.column,
      child: table.name,
      column: column.name,
      nullable: Boolean(column.nullable),
      unique: Boolean(column.unique),
      constraint: `fk_${table.name}_${column.fk.table}`,
    })),
)

function indexKind(index) {
  if (index.fulltext) return 'FULLTEXT INDEX'
  if (index.unique) return index.columns.length > 1 ? 'COMPOSITE UNIQUE INDEX' : 'UNIQUE INDEX'
  return index.columns.length > 1 ? 'COMPOSITE INDEX' : 'INDEX (single)'
}

function columnFlags(table, column) {
  const flags = []
  if (column.pk) flags.push(pkColumns(table).length > 1 ? 'PK (composite)' : 'PK')
  if (column.autoIncrement) flags.push('AUTO_INCREMENT')
  if (column.fk) flags.push(`FK → ${column.fk.table}.id`)
  if (column.unique) flags.push('UNIQUE')
  flags.push(column.nullable ? 'NULL' : 'NOT NULL')
  if (column.default !== undefined) flags.push(`DEFAULT ${column.default}`)
  if (column.onUpdate) flags.push(`ON UPDATE ${column.onUpdate}`)
  return flags
}

/* ---------- Validation ---------- */

function validateModel() {
  const errors = []
  const constraintNames = new Set()
  const tableNames = new Set()

  for (const table of tables) {
    if (tableNames.has(table.name)) errors.push(`duplicate table ${table.name}`)
    tableNames.add(table.name)
    if (!/^[a-z][a-z0-9_]*s$/.test(table.name)) errors.push(`${table.name}: table names must be plural snake_case`)
    if (!GROUPS[table.group]) errors.push(`${table.name}: unknown group ${table.group}`)

    const names = table.columns.map((column) => column.name)
    if (new Set(names).size !== names.length) errors.push(`${table.name}: duplicate column`)
    if (!pkColumns(table).length) errors.push(`${table.name}: no primary key`)
    if (!table.junction && pkColumns(table).join() !== 'id') errors.push(`${table.name}: primary key must be id`)

    for (const column of table.columns) {
      if (!/^[a-z][a-z0-9_]*$/.test(column.name)) errors.push(`${table.name}.${column.name}: column names must be snake_case`)
      if (!column.reason) errors.push(`${table.name}.${column.name}: missing data type justification`)
      if (/^(BOOLEAN)$/.test(column.type) && !/^(is|has)_/.test(column.name)) errors.push(`${table.name}.${column.name}: boolean needs is_/has_ prefix`)
      if (column.type === 'DATETIME' && !column.name.endsWith('_at')) errors.push(`${table.name}.${column.name}: timestamps end with _at`)

      if (column.fk) {
        const parent = tableByName.get(column.fk.table)
        if (!parent) {
          errors.push(`${table.name}.${column.name}: unknown parent ${column.fk.table}`)
          continue
        }
        const parentPk = pkOf(column.fk.table)
        if (parentPk.type !== column.type) {
          errors.push(`${table.name}.${column.name}: type ${column.type} differs from ${column.fk.table}.id ${parentPk.type}`)
        }
        if (column.fk.onDelete === 'SET NULL' && !column.nullable) errors.push(`${table.name}.${column.name}: SET NULL needs a nullable column`)
        const singular = column.fk.table.replace(/ies$/, 'y').replace(/s$/, '')
        const expectedNames = [`${singular}_id`, `${singular.split('_').pop()}_id`]
        if (!expectedNames.includes(column.name) && column.name !== 'last_material_id') {
          errors.push(`${table.name}.${column.name}: FK should be named ${expectedNames[0]}`)
        }
        const covered =
          pkColumns(table)[0] === column.name ||
          (table.indexes ?? []).some((index) => index.columns[0] === column.name && !index.fulltext)
        if (!covered) errors.push(`${table.name}.${column.name}: foreign key has no index`)
        const usedInCheck = (table.checks ?? []).some((check) => new RegExp(`\\b${column.name}\\b`).test(check.expr))
        if (usedInCheck && column.fk.onDelete !== 'NO ACTION') {
          errors.push(`${table.name}.${column.name}: MySQL forbids referential actions on columns used in CHECK`)
        }
        const constraint = `fk_${table.name}_${column.fk.table}`
        if (constraintNames.has(constraint)) errors.push(`duplicate constraint ${constraint}`)
        constraintNames.add(constraint)
      }

      if (column.unique) {
        const hasIndex = (table.indexes ?? []).some((index) => index.unique && index.columns.length === 1 && index.columns[0] === column.name)
        if (!hasIndex) errors.push(`${table.name}.${column.name}: UNIQUE column needs a uq_ index`)
      }
    }

    for (const index of table.indexes ?? []) {
      const prefix = index.fulltext ? 'ft_' : index.unique ? 'uq_' : 'idx_'
      if (!index.name.startsWith(`${prefix}${table.name}_`)) errors.push(`${table.name}: index ${index.name} should start with ${prefix}${table.name}_`)
      for (const column of index.columns) {
        if (!names.includes(column)) errors.push(`${table.name}: index ${index.name} uses unknown column ${column}`)
      }
      if (!index.reason) errors.push(`${table.name}: index ${index.name} has no reason`)
      if (constraintNames.has(index.name)) errors.push(`duplicate name ${index.name}`)
      constraintNames.add(index.name)
    }

    for (const check of table.checks ?? []) {
      if (!check.name.startsWith(`chk_${table.name}_`)) errors.push(`${table.name}: check ${check.name} should start with chk_${table.name}_`)
    }
  }

  for (const relation of relations) {
    const child = tableByName.get(relation.child)
    if (relation.column === 'id' || !child.columns.some((column) => column.name === relation.column && column.fk)) {
      errors.push(`${relation.constraint}: foreign key must point from a child FK column, got ${relation.column}`)
    }
  }

  for (const entry of entityMap) {
    for (const name of entry.tables) if (!tableByName.has(name)) errors.push(`entity ${entry.entity}: unknown table ${name}`)
  }

  if (errors.length) {
    console.error(`Model validation failed:\n- ${errors.join('\n- ')}`)
    process.exit(1)
  }
  console.log(`Model OK: ${tables.length} tables, ${relations.length} foreign keys, ${tables.reduce((n, t) => n + (t.indexes?.length ?? 0), 0)} secondary indexes`)
}

/* ---------- schema.sql ---------- */

function sortByDependency() {
  const done = new Set()
  const ordered = []
  const visit = (table) => {
    if (done.has(table.name)) return
    done.add(table.name)
    for (const relation of relations.filter((item) => item.child === table.name && item.parent !== table.name)) {
      visit(tableByName.get(relation.parent))
    }
    ordered.push(table)
  }
  tables.forEach(visit)
  return ordered
}

const sqlString = (text) => `'${text.replace(/'/g, "''")}'`

function buildSql() {
  const lines = [
    `-- ${meta.title}`,
    `-- ${meta.mission}`,
    `-- RDBMS: ${meta.rdbms}`,
    '-- Generated from database/scripts/model.mjs; edit the model and run `npm run db:build` instead of editing this file.',
    '',
    `CREATE DATABASE IF NOT EXISTS ${meta.database}`,
    '  CHARACTER SET utf8mb4',
    '  COLLATE utf8mb4_unicode_ci;',
    '',
    `USE ${meta.database};`,
    '',
  ]

  for (const table of sortByDependency()) {
    const body = table.columns.map((column) => {
      const parts = [`  ${column.name}`, column.type, column.nullable ? 'NULL' : 'NOT NULL']
      if (column.default !== undefined) parts.push(`DEFAULT ${column.default}`)
      if (column.onUpdate) parts.push(`ON UPDATE ${column.onUpdate}`)
      if (column.autoIncrement) parts.push('AUTO_INCREMENT')
      return parts.join(' ')
    })

    body.push(`  PRIMARY KEY (${pkColumns(table).join(', ')})`)
    for (const index of table.indexes ?? []) {
      const keyword = index.fulltext ? 'FULLTEXT KEY' : index.unique ? 'UNIQUE KEY' : 'KEY'
      body.push(`  ${keyword} ${index.name} (${index.columns.join(', ')})`)
    }
    for (const relation of relations.filter((item) => item.child === table.name)) {
      const action = relation.onDelete === 'NO ACTION' ? '' : ` ON DELETE ${relation.onDelete}`
      body.push(`  CONSTRAINT ${relation.constraint} FOREIGN KEY (${relation.column}) REFERENCES ${relation.parent} (${relation.parentColumn})${action}`)
    }
    for (const check of table.checks ?? []) {
      body.push(`  CONSTRAINT ${check.name} CHECK (${check.expr})`)
    }

    lines.push(`-- ${table.description}`)
    lines.push(`CREATE TABLE ${table.name} (`)
    lines.push(body.join(',\n'))
    lines.push(`) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT=${sqlString(table.description)};`)
    lines.push('')
  }

  writeFileSync(join(ROOT, 'schema.sql'), lines.join('\n'))
  console.log('Wrote database/schema.sql')
}

/* ---------- ERD ---------- */

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function erdData() {
  return {
    title: 'ERD Edu Course (videobelajar)',
    subtitle: `${meta.mission} · ${meta.rdbms.split(' (')[0]} · database ${meta.database}`,
    groups: GROUPS,
    tables: tables.map((table) => ({
      name: table.name,
      group: table.group,
      columns: table.columns.map((column) => ({
        name: column.name,
        type: column.type,
        nullable: Boolean(column.nullable),
        keys: [column.pk && 'PK', column.fk && 'FK', column.unique && 'UK'].filter(Boolean),
      })),
    })),
    relations: relations.map((relation) => ({
      id: relation.constraint,
      parent: relation.parent,
      child: relation.child,
      label: relation.label ?? '',
      parentOptional: relation.nullable,
      childSingle: relation.unique,
    })),
  }
}

function erdHtml(data) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${escapeHtml(data.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #ffffff; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; }
  #sheet { display: inline-block; padding: 40px; background: #ffffff; }
  header { display: flex; align-items: flex-end; justify-content: space-between; gap: 48px; margin-bottom: 28px; }
  h1 { margin: 0 0 6px; font-size: 30px; }
  .subtitle { margin: 0; color: #475569; font-size: 15px; }
  .legend { display: flex; flex-wrap: wrap; gap: 10px 22px; font-size: 13px; color: #334155; align-items: center; justify-content: flex-end; max-width: 1100px; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .swatch { width: 14px; height: 14px; border-radius: 3px; display: inline-block; }
  .badge { font-size: 10px; font-weight: 700; border-radius: 3px; padding: 1px 4px; line-height: 14px; }
  .b-PK { background: #fef3c7; color: #92400e; }
  .b-FK { background: #dbeafe; color: #1e40af; }
  .b-UK { background: #dcfce7; color: #166534; }
  #canvas { position: relative; }
  #edges { position: absolute; left: 0; top: 0; overflow: visible; }
  .table { position: absolute; left: 0; top: 0; width: max-content; min-width: 260px; background: #fff; border: 1.5px solid #334155; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 6px rgba(15,23,42,.12); font-size: 13px; }
  .table h2 { margin: 0; padding: 8px 14px; color: #fff; font-size: 15px; font-weight: 700; letter-spacing: .2px; }
  .table table { border-collapse: collapse; width: 100%; }
  .table td { padding: 4px 10px; white-space: nowrap; border-top: 1px solid #e2e8f0; }
  .table td.keys { padding-right: 0; }
  .table td.keys .badge { margin-right: 2px; }
  .table td.name { font-weight: 600; }
  .table tr.pk td.name { text-decoration: underline; }
  .table td.type { color: #475569; font-family: Consolas, 'Courier New', monospace; font-size: 12px; text-align: right; }
  .table td.type .null { color: #94a3b8; font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; margin-left: 4px; }
  .edge-label { font-size: 11.5px; fill: #334155; font-style: italic; paint-order: stroke; stroke: #ffffff; stroke-width: 4px; }
</style>
</head>
<body>
<div id="sheet">
  <header>
    <div>
      <h1>${escapeHtml(data.title)}</h1>
      <p class="subtitle">${escapeHtml(data.subtitle)}</p>
    </div>
    <div class="legend">
      ${Object.values(data.groups).map((group) => `<span><i class="swatch" style="background:${group.color}"></i>${escapeHtml(group.label)}</span>`).join('')}
      <span><b class="badge b-PK">PK</b> Primary key</span>
      <span><b class="badge b-FK">FK</b> Foreign key</span>
      <span><b class="badge b-UK">UK</b> Unique</span>
      <span><svg width="64" height="18"><line x1="2" y1="9" x2="62" y2="9" stroke="#475569" stroke-width="1.6"/><line x1="8" y1="3" x2="8" y2="15" stroke="#475569" stroke-width="1.6"/><line x1="13" y1="3" x2="13" y2="15" stroke="#475569" stroke-width="1.6"/><line x1="50" y1="9" x2="62" y2="3" stroke="#475569" stroke-width="1.6"/><line x1="50" y1="9" x2="62" y2="15" stroke="#475569" stroke-width="1.6"/><circle cx="44" cy="9" r="4.5" fill="#fff" stroke="#475569" stroke-width="1.6"/></svg> tepat satu → nol/banyak</span>
      <span><svg width="64" height="18"><line x1="2" y1="9" x2="62" y2="9" stroke="#475569" stroke-width="1.6"/><line x1="8" y1="3" x2="8" y2="15" stroke="#475569" stroke-width="1.6"/><circle cx="17" cy="9" r="4.5" fill="#fff" stroke="#475569" stroke-width="1.6"/><line x1="56" y1="3" x2="56" y2="15" stroke="#475569" stroke-width="1.6"/><circle cx="46" cy="9" r="4.5" fill="#fff" stroke="#475569" stroke-width="1.6"/></svg> nol/satu (FK opsional, UNIQUE)</span>
    </div>
  </header>
  <div id="canvas"><svg id="edges"></svg></div>
</div>
<script id="erd-data" type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script src="https://cdn.jsdelivr.net/npm/elkjs@0.9.3/lib/elk.bundled.js"></script>
<script>
(async () => {
  const data = JSON.parse(document.getElementById('erd-data').textContent)
  const canvas = document.getElementById('canvas')
  const svg = document.getElementById('edges')
  const NS = 'http://www.w3.org/2000/svg'
  const nodes = {}

  for (const table of data.tables) {
    const el = document.createElement('div')
    el.className = 'table'
    el.innerHTML = '<h2 style="background:' + data.groups[table.group].color + '">' + table.name + '</h2><table>' +
      table.columns.map((c) => '<tr class="' + (c.keys.includes('PK') ? 'pk' : '') + '"><td class="keys">' +
        c.keys.map((k) => '<b class="badge b-' + k + '">' + k + '</b>').join('') +
        '</td><td class="name">' + c.name + '</td><td class="type">' + c.type.replace(/</g, '&lt;') +
        (c.nullable ? '<span class="null">NULL</span>' : '') + '</td></tr>').join('') + '</table>'
    canvas.appendChild(el)
    nodes[table.name] = el
  }

  const measure = document.createElement('canvas').getContext('2d')
  measure.font = 'italic 11.5px Segoe UI'
  const graph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.spacing.nodeNodeBetweenLayers': '150',
      'elk.spacing.nodeNode': '60',
      'elk.spacing.edgeNode': '30',
      'elk.spacing.edgeEdge': '18',
      'elk.layered.spacing.edgeNodeBetweenLayers': '30',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.edgeLabels.inline': 'false',
    },
    children: data.tables.map((t) => ({ id: t.name, width: nodes[t.name].offsetWidth, height: nodes[t.name].offsetHeight })),
    edges: data.relations.map((r) => ({
      id: r.id,
      sources: [r.parent],
      targets: [r.child],
      labels: r.label ? [{ text: r.label, width: measure.measureText(r.label).width + 6, height: 14, layoutOptions: { 'elk.edgeLabels.placement': 'CENTER' } }] : [],
    })),
  }

  const layout = await new ELK().layout(graph)
  canvas.style.width = layout.width + 'px'
  canvas.style.height = layout.height + 'px'
  svg.setAttribute('width', layout.width)
  svg.setAttribute('height', layout.height)

  const result = { width: layout.width, height: layout.height, nodes: [], edges: [] }
  for (const child of layout.children) {
    nodes[child.id].style.transform = 'translate(' + child.x + 'px,' + child.y + 'px)'
    result.nodes.push({ id: child.id, x: child.x, y: child.y, width: child.width, height: child.height })
  }

  const line = (x1, y1, x2, y2) => {
    const el = document.createElementNS(NS, 'line')
    Object.entries({ x1, y1, x2, y2, stroke: '#475569', 'stroke-width': 1.6 }).forEach(([k, v]) => el.setAttribute(k, v))
    svg.appendChild(el)
  }
  const circle = (cx, cy) => {
    const el = document.createElementNS(NS, 'circle')
    Object.entries({ cx, cy, r: 4.5, fill: '#fff', stroke: '#475569', 'stroke-width': 1.6 }).forEach(([k, v]) => el.setAttribute(k, v))
    svg.appendChild(el)
  }
  // p = endpoint on the table border, q = previous point on the edge
  const marker = (p, q, kind) => {
    const len = Math.hypot(p.x - q.x, p.y - q.y) || 1
    const dx = (p.x - q.x) / len
    const dy = (p.y - q.y) / len
    const px = -dy
    const py = dx
    const at = (d, s) => ({ x: p.x - dx * d + px * s, y: p.y - dy * d + py * s })
    const bar = (d) => { const a = at(d, -6), b = at(d, 6); line(a.x, a.y, b.x, b.y) }
    if (kind === 'one') { bar(7); bar(12) }
    if (kind === 'zeroOne') { bar(7); const c = at(16, 0); circle(c.x, c.y) }
    if (kind === 'zeroMany') {
      const base = at(12, 0)
      for (const s of [-6, 0, 6]) { const tip = at(0, s); line(base.x, base.y, tip.x, tip.y) }
      const c = at(18, 0); circle(c.x, c.y)
    }
  }

  const relationById = Object.fromEntries(data.relations.map((r) => [r.id, r]))
  for (const edge of layout.edges) {
    const relation = relationById[edge.id]
    const points = []
    for (const section of edge.sections ?? []) {
      points.push(section.startPoint, ...(section.bendPoints ?? []), section.endPoint)
    }
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', points.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' '))
    Object.entries({ fill: 'none', stroke: '#475569', 'stroke-width': 1.6 }).forEach(([k, v]) => path.setAttribute(k, v))
    svg.insertBefore(path, svg.firstChild)
    marker(points[0], points[1], relation.parentOptional ? 'zeroOne' : 'one')
    marker(points[points.length - 1], points[points.length - 2], relation.childSingle ? 'zeroOne' : 'zeroMany')

    const labels = []
    for (const label of edge.labels ?? []) {
      const text = document.createElementNS(NS, 'text')
      text.setAttribute('x', label.x + 3)
      text.setAttribute('y', label.y + 11)
      text.setAttribute('class', 'edge-label')
      text.textContent = label.text
      svg.appendChild(text)
      labels.push({ text: label.text, x: label.x, y: label.y, width: label.width, height: label.height })
    }
    result.edges.push({ id: edge.id, source: relation.parent, target: relation.child, points, labels, parentOptional: relation.parentOptional, childSingle: relation.childSingle })
  }

  const sheet = document.getElementById('sheet').getBoundingClientRect()
  const canvasBox = canvas.getBoundingClientRect()
  result.sheet = { width: Math.ceil(sheet.width), height: Math.ceil(sheet.height), offsetX: canvasBox.left - sheet.left, offsetY: canvasBox.top - sheet.top }
  window.__ERD__ = result
  document.body.dataset.ready = '1'
})().catch((error) => { document.body.dataset.error = error.message })
</script>
</body>
</html>`
}

function drawioXml(data, layout) {
  const cells = ['<mxCell id="0"/>', '<mxCell id="1" parent="0"/>']
  const tablesByName = Object.fromEntries(data.tables.map((table) => [table.name, table]))

  for (const node of layout.nodes) {
    const table = tablesByName[node.id]
    const color = data.groups[table.group].color
    const rows = table.columns
      .map((c) => `<tr><td style="padding:2px 6px;font-size:10px;font-weight:bold;color:#92400e">${c.keys.join(' ')}</td><td style="padding:2px 6px;${c.keys.includes('PK') ? 'text-decoration:underline;' : ''}font-weight:600">${c.name}</td><td style="padding:2px 6px;text-align:right;color:#475569;font-family:Consolas,monospace;font-size:11px">${escapeHtml(c.type)}${c.nullable ? ' <span style="color:#94a3b8">NULL</span>' : ''}</td></tr>`)
      .join('')
    const label = `<div style="background:${color};color:#fff;font-weight:bold;padding:6px 10px;font-size:13px">${table.name}</div><table style="width:100%;border-collapse:collapse;font-size:12px">${rows}</table>`
    cells.push(
      `<mxCell id="${node.id}" value="${escapeHtml(label)}" style="rounded=1;arcSize=2;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacing=0;overflow=hidden;fillColor=#ffffff;strokeColor=#334155;strokeWidth=1.5;" vertex="1" parent="1"><mxGeometry x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" as="geometry"/></mxCell>`,
    )
  }

  for (const edge of layout.edges) {
    const startArrow = edge.parentOptional ? 'ERzeroToOne' : 'ERmandOne'
    const endArrow = edge.childSingle ? 'ERzeroToOne' : 'ERzeroToMany'
    const waypoints = edge.points.slice(1, -1).map((p) => `<mxPoint x="${p.x}" y="${p.y}"/>`).join('')
    const label = edge.labels[0]?.text ?? ''
    cells.push(
      `<mxCell id="${edge.id}" value="${escapeHtml(label)}" style="edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;fontSize=10;fontStyle=2;startArrow=${startArrow};endArrow=${endArrow};startFill=0;endFill=0;strokeColor=#475569;strokeWidth=1.5;labelBackgroundColor=#ffffff;" edge="1" parent="1" source="${edge.source}" target="${edge.target}"><mxGeometry relative="1" as="geometry"><Array as="points">${waypoints}</Array></mxGeometry></mxCell>`,
    )
  }

  return `<mxfile host="build.mjs"><diagram id="erd" name="ERD Edu Course"><mxGraphModel dx="1600" dy="1000" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root>${cells.join('')}</root></mxGraphModel></diagram></mxfile>\n`
}

async function buildErd() {
  mkdirSync(ERD_DIR, { recursive: true })
  const data = erdData()
  const htmlPath = join(tmpdir(), `${ERD_BASENAME}.html`)
  writeFileSync(htmlPath, erdHtml(data))

  const browser = await openBrowser()
  try {
    await browser.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
    await browser.send('Page.navigate', { url: pathToFileURL(htmlPath).href })
    await browser.waitFor('document.body && (document.body.dataset.ready === "1" || document.body.dataset.error)', 60000)
    const error = await browser.evaluate('document.body.dataset.error || ""')
    if (error) throw new Error(`ERD render failed: ${error}`)
    const layout = await browser.evaluate('window.__ERD__')
    const { width, height } = layout.sheet

    await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false })
    const png = await browser.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } })
    writeFileSync(join(ERD_DIR, `${ERD_BASENAME}.png`), Buffer.from(png.data, 'base64'))

    const pdf = await browser.send('Page.printToPDF', {
      printBackground: true,
      paperWidth: width / 96 + 0.01,
      paperHeight: height / 96 + 0.01,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      pageRanges: '1',
    })
    writeFileSync(join(ERD_DIR, `${ERD_BASENAME}.pdf`), Buffer.from(pdf.data, 'base64'))

    writeFileSync(join(ERD_DIR, `${ERD_BASENAME}.drawio`), drawioXml(data, layout))
    if (browser.consoleErrors.length) console.warn('ERD page errors:', browser.consoleErrors)
    console.log(`Wrote database/erd/${ERD_BASENAME}.{png,pdf,drawio} (${width}x${height}px)`)
  } finally {
    browser.close()
  }
}

/* ---------- Documentation ---------- */

function docsHtml() {
  const entityRows = entityMap
    .map((entry) => `<tr><td>${escapeHtml(entry.entity)}</td><td>${entry.tables.map((name) => `<code>${name}</code>`).join(', ')}</td></tr>`)
    .join('')

  const tableSummaryRows = tables
    .map((table) => `<tr><td><code>${table.name}</code></td><td>${escapeHtml(GROUPS[table.group].label)}</td><td>${escapeHtml(table.description)}</td></tr>`)
    .join('')

  const namingRows = namingRules
    .map((rule) => `<tr><td>${escapeHtml(rule.object)}</td><td class="rule">${escapeHtml(rule.rule)}</td><td><code>${escapeHtml(rule.example)}</code></td></tr>`)
    .join('')

  const relationRows = [
    ...relations.map(
      (relation) =>
        `<tr><td><code>${relation.parent}</code></td><td><code>${relation.child}</code></td><td class="center">${relation.cardinality}</td><td><code>${relation.child}.${relation.column}</code><br><span class="muted">${relation.constraint}<br>ON DELETE ${relation.onDelete}</span></td><td>${escapeHtml(relation.explanation)}</td></tr>`,
    ),
    ...manyToMany.map(
      (relation) =>
        `<tr><td><code>${relation.parent}</code></td><td><code>${relation.child}</code></td><td class="center">M : N</td><td>junction <code>${relation.through}</code></td><td>${escapeHtml(relation.explanation)}</td></tr>`,
    ),
  ].join('')

  const typeSections = tables
    .map(
      (table, index) => `
      <section class="table-block">
        <h3>3.${index + 1} Tabel: <code>${table.name}</code></h3>
        <p class="lead">${escapeHtml(table.description)}</p>
        <table class="grid">
          <thead><tr><th style="width:20%">Kolom</th><th style="width:27%">Tipe Data</th><th>Justifikasi</th></tr></thead>
          <tbody>${table.columns
            .map(
              (column) =>
                `<tr><td><code>${column.name}</code></td><td><code class="type">${escapeHtml(column.type)}</code><div class="flags">${columnFlags(table, column).map(escapeHtml).join(' · ')}</div></td><td>${escapeHtml(column.reason)}</td></tr>`,
            )
            .join('')}</tbody>
        </table>
        ${(table.checks ?? []).length ? `<p class="checks"><b>CHECK constraint:</b> ${table.checks.map((check) => `<code>${check.name}</code> (${escapeHtml(check.expr)}) — ${escapeHtml(check.reason)}`).join('; ')}</p>` : ''}
      </section>`,
    )
    .join('')

  const indexSections = tables
    .map((table, index) => {
      const pkRow = `<tr><td><code>PRIMARY</code></td><td><code>${pkColumns(table).join(', ')}</code></td><td>PRIMARY KEY (clustered index)${pkColumns(table).length > 1 ? ', composite' : ''}</td><td>${pkColumns(table).length > 1 ? 'Composite PK mencegah pasangan ganda dan melayani pencarian berdasarkan kolom pertamanya.' : 'Dibuat otomatis oleh InnoDB sebagai clustered index; dipakai untuk akses per id dan semua JOIN dari tabel anak.'}</td></tr>`
      const rows = (table.indexes ?? [])
        .map((idx) => `<tr><td><code>${idx.name}</code></td><td><code>${idx.columns.join(', ')}</code></td><td>${indexKind(idx)}</td><td>${escapeHtml(idx.reason)}</td></tr>`)
        .join('')
      return `
      <section class="table-block">
        <h3>4.${index + 1} Tabel: <code>${table.name}</code></h3>
        <table class="grid">
          <thead><tr><th style="width:24%">Nama Index</th><th style="width:20%">Kolom</th><th style="width:16%">Jenis Index</th><th>Alasan</th></tr></thead>
          <tbody>${pkRow}${rows}</tbody>
        </table>
      </section>`
    })
    .join('')

  const totalIndexes = tables.reduce((count, table) => count + (table.indexes?.length ?? 0), 0)
  const list = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${escapeHtml(meta.title)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Calibri, Carlito, 'Segoe UI', Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #111827; }
  h1 { font-size: 22pt; margin: 0 0 4pt; text-align: center; letter-spacing: .5pt; }
  h2 { color: #2e74b5; font-size: 16pt; margin: 22pt 0 8pt; page-break-after: avoid; }
  h3 { color: #2e74b5; font-size: 12.5pt; margin: 16pt 0 6pt; page-break-after: avoid; }
  h4 { color: #2e74b5; font-size: 11.5pt; margin: 14pt 0 6pt; page-break-after: avoid; }
  p { margin: 0 0 7pt; }
  .subtitle { text-align: center; font-style: italic; color: #4b5563; margin-bottom: 14pt; }
  .meta { border: 1px solid #d1d5db; border-left: 4px solid #2e74b5; background: #f8fafc; padding: 8pt 10pt; margin: 0 0 14pt; }
  .meta td { padding: 1.5pt 8pt 1.5pt 0; vertical-align: top; }
  .meta td:first-child { font-weight: bold; white-space: nowrap; }
  table.grid { width: 100%; border-collapse: collapse; margin: 4pt 0 10pt; font-size: 9.5pt; }
  table.grid th { background: #1f3864; color: #ffffff; text-align: left; padding: 5pt 6pt; font-weight: bold; }
  table.grid td { border: 1px solid #9ca3af; padding: 4pt 6pt; vertical-align: top; }
  table.grid tr { page-break-inside: avoid; }
  table.grid thead { display: table-header-group; }
  td.center { text-align: center; white-space: nowrap; }
  td.rule { color: #374151; }
  code { font-family: Consolas, 'Courier New', monospace; font-size: 8.8pt; color: #0f172a; }
  code.type { font-weight: bold; }
  .flags { color: #6b7280; font-size: 8.3pt; margin-top: 2pt; }
  .muted { color: #6b7280; font-size: 8.3pt; }
  .lead { color: #374151; margin-bottom: 4pt; }
  .checks { font-size: 9pt; color: #374151; }
  ul { margin: 2pt 0 8pt 16pt; padding: 0; }
  li { margin-bottom: 3pt; }
  .table-block { page-break-inside: auto; }
  .note { border-left: 4px solid #f59e0b; background: #fffbeb; padding: 6pt 10pt; margin: 6pt 0 10pt; font-size: 9.5pt; }
  .end { text-align: center; color: #6b7280; font-style: italic; margin-top: 20pt; border-top: 1px solid #d1d5db; padding-top: 8pt; }
</style>
</head>
<body>
  <h1>DOKUMENTASI SKEMA DATABASE</h1>
  <p class="subtitle">${escapeHtml(meta.mission)} — Website Edu Course (videobelajar)</p>

  <table class="meta">
    <tr><td>RDBMS</td><td>${escapeHtml(meta.rdbms)}</td></tr>
    <tr><td>Nama database</td><td><code>${meta.database}</code></td></tr>
    <tr><td>Jumlah</td><td>${tables.length} tabel, ${relations.length} foreign key, ${totalIndexes} secondary index (di luar primary key)</td></tr>
    <tr><td>Lampiran terpisah</td><td>ERD: <code>${ERD_BASENAME}.png</code> / <code>.pdf</code> / <code>.drawio</code> · Skrip SQL: <code>schema.sql</code></td></tr>
    <tr><td>Sumber analisis</td><td>Desain Figma Edu Course/videobelajar (beranda, katalog, detail kelas, pembayaran, Kelas Saya, Pesanan Saya, profil, halaman belajar, pretest/quiz, review, sertifikat)</td></tr>
  </table>

  <h2>0. Ringkasan Analisis Kebutuhan Data</h2>
  <p>Entitas yang diberikan pada brief dipetakan menjadi tabel berikut. Beberapa entitas dipecah menjadi lebih dari satu tabel karena desain Figma membutuhkan data tambahan (mis. soal dan pilihan jawaban untuk Pretest/Quiz, progres materi dan hasil quiz untuk Kelas Saya, metode pembayaran untuk Pembayaran).</p>
  <table class="grid">
    <thead><tr><th style="width:34%">Entitas (brief)</th><th>Tabel di database</th></tr></thead>
    <tbody>${entityRows}</tbody>
  </table>
  <table class="grid">
    <thead><tr><th style="width:22%">Tabel</th><th style="width:20%">Kelompok</th><th>Keterangan</th></tr></thead>
    <tbody>${tableSummaryRows}</tbody>
  </table>

  <h2>1. Naming Convention</h2>
  <p>Aturan penamaan objek database (tabel, kolom, key, index) yang digunakan secara konsisten di seluruh skema:</p>
  <table class="grid">
    <thead><tr><th style="width:24%">Objek</th><th style="width:44%">Aturan</th><th>Contoh</th></tr></thead>
    <tbody>${namingRows}</tbody>
  </table>
  <h3>Alasan pemilihan konvensi ini:</h3>
  ${list(namingReasons)}

  <h2>2. Daftar Tabel dan Relasi</h2>
  <p>Seluruh relasi antar tabel. Setiap baris mewakili satu foreign key, kecuali dua baris terakhir yang merangkum relasi many-to-many beserta tabel penghubungnya. Notasi kardinalitas: <b>1 : N</b> satu ke banyak, <b>1 : 0..1</b> satu ke nol-atau-satu, <b>M : N</b> banyak ke banyak.</p>
  <table class="grid">
    <thead><tr><th style="width:14%">Tabel Induk</th><th style="width:16%">Tabel Anak</th><th style="width:10%">Kardinalitas</th><th style="width:24%">Foreign Key</th><th>Penjelasan</th></tr></thead>
    <tbody>${relationRows}</tbody>
  </table>
  <h3>Catatan desain relasi:</h3>
  ${list(relationNotes)}

  <h2>3. Justifikasi Tipe Data per Kolom</h2>
  <p>Tipe data setiap kolom pada semua tabel beserta alasannya (efisiensi ruang, presisi, batas nilai realistis, kompatibilitas query). Keterangan di bawah tipe data menunjukkan constraint kolom.</p>
  ${typeSections}
  <h3>Prinsip umum pemilihan tipe data:</h3>
  ${list(dataTypePrinciples)}

  <h2>4. Strategi Indexing</h2>
  <p>Index setiap tabel, jenisnya, dan alasannya berdasarkan kondisi WHERE, JOIN, dan ORDER BY yang dipakai fitur website. Primary key ikut dicantumkan karena di InnoDB primary key adalah clustered index.</p>
  ${indexSections}
  <h3>Pertimbangan tambahan:</h3>
  ${list(indexConsiderations)}

  <p class="end">— Akhir Dokumen —</p>
</body>
</html>`
}

async function buildDocs() {
  mkdirSync(DOCS_DIR, { recursive: true })
  const htmlPath = join(tmpdir(), `${DOC_BASENAME}.html`)
  writeFileSync(htmlPath, docsHtml())

  const browser = await openBrowser({ port: 9401 })
  try {
    await browser.send('Page.navigate', { url: pathToFileURL(htmlPath).href })
    await browser.waitFor('document.readyState === "complete"')
    const pdf = await browser.send('Page.printToPDF', {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: `<div style="width:100%;font-size:8px;color:#6b7280;padding:0 16mm;display:flex;justify-content:space-between;font-family:Calibri,Arial,sans-serif"><span>${escapeHtml(meta.title)}</span><span>Halaman <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
    })
    writeFileSync(join(DOCS_DIR, `${DOC_BASENAME}.pdf`), Buffer.from(pdf.data, 'base64'))
    console.log(`Wrote database/docs/${DOC_BASENAME}.pdf`)
  } finally {
    browser.close()
  }
}

/* ---------- Slides (16:9 deck, transparent background) ---------- */

// Content blocks for the slide deck. The page script below flows them into 1920x1080 slides,
// splitting long tables and lists across slides. The background stays transparent so the deck
// can be laid over a presentation template.
function slideBlocks() {
  const code = (text) => `<code>${escapeHtml(text)}</code>`
  const totalIndexes = tables.reduce((count, table) => count + (table.indexes?.length ?? 0), 0)
  const blocks = []
  const section = (title, subtitle = '') => blocks.push({ t: 'section', title, subtitle })

  section('Entity Relationship Diagram (ERD)', `Edu Course (videobelajar) · MySQL 8 · ${tables.length} tabel, ${relations.length} foreign key, ${totalIndexes} index`)
  blocks.push({ t: 'erd' })

  section('Dokumentasi Skema Database', `${meta.mission} — Website Edu Course (videobelajar)`)
  blocks.push({
    t: 'meta',
    rows: [
      ['RDBMS', escapeHtml(meta.rdbms)],
      ['Nama database', code(meta.database)],
      ['Jumlah', `${tables.length} tabel, ${relations.length} foreign key, ${totalIndexes} secondary index (di luar primary key)`],
      ['Sumber analisis', 'Desain Figma Edu Course/videobelajar: beranda, katalog, detail kelas, pembayaran, Kelas Saya, Pesanan Saya, profil, halaman belajar, pretest/quiz, review, sertifikat'],
      ['Isi', '0. Ringkasan analisis kebutuhan data · 1. Naming convention · 2. Daftar tabel dan relasi · 3. Justifikasi tipe data per kolom · 4. Strategi indexing'],
    ],
  })

  section('0. Ringkasan Analisis Kebutuhan Data', 'Entitas pada brief dipetakan menjadi tabel database')
  blocks.push({ t: 'p', html: 'Beberapa entitas dipecah menjadi lebih dari satu tabel karena desain Figma membutuhkan data tambahan: soal dan pilihan jawaban untuk Pretest/Quiz, progres materi dan hasil quiz untuk Kelas Saya, serta metode pembayaran untuk Pembayaran.' })
  blocks.push({
    t: 'table',
    cols: [{ label: 'Entitas (brief)', width: '34%' }, { label: 'Tabel di database' }],
    rows: entityMap.map((entry) => [escapeHtml(entry.entity), entry.tables.map(code).join(', ')]),
  })

  section('0. Ringkasan: Daftar Tabel', `${tables.length} tabel dalam empat kelompok`)
  blocks.push({
    t: 'table',
    cols: [{ label: 'Tabel', width: '20%' }, { label: 'Kelompok', width: '20%' }, { label: 'Keterangan' }],
    rows: tables.map((table) => [code(table.name), escapeHtml(GROUPS[table.group].label), escapeHtml(table.description)]),
  })

  section('1. Naming Convention', 'Aturan penamaan tabel, kolom, key, dan index yang dipakai konsisten di seluruh skema')
  blocks.push({
    t: 'table',
    cols: [{ label: 'Objek', width: '22%' }, { label: 'Aturan', width: '46%' }, { label: 'Contoh' }],
    rows: namingRules.map((rule) => [escapeHtml(rule.object), escapeHtml(rule.rule), code(rule.example)]),
  })
  section('1. Naming Convention: Alasan Pemilihan')
  blocks.push({ t: 'list', items: namingReasons.map(escapeHtml) })

  section('2. Daftar Tabel dan Relasi', 'Setiap baris = satu foreign key · 1 : N satu ke banyak · 1 : 0..1 satu ke nol-atau-satu · M : N banyak ke banyak')
  blocks.push({
    t: 'table',
    cols: [{ label: 'Tabel Induk', width: '14%' }, { label: 'Tabel Anak', width: '16%' }, { label: 'Kardinalitas', width: '11%' }, { label: 'Foreign Key', width: '25%' }, { label: 'Penjelasan' }],
    rows: [
      ...relations.map((relation) => [
        code(relation.parent),
        code(relation.child),
        relation.cardinality,
        `${code(`${relation.child}.${relation.column}`)}<div class="muted">${relation.constraint} · ON DELETE ${relation.onDelete}</div>`,
        escapeHtml(relation.explanation),
      ]),
      ...manyToMany.map((relation) => [code(relation.parent), code(relation.child), 'M : N', `junction ${code(relation.through)}`, escapeHtml(relation.explanation)]),
    ],
  })
  section('2. Catatan Desain Relasi')
  blocks.push({ t: 'list', items: relationNotes.map(escapeHtml) })

  tables.forEach((table, index) => {
    section(`3.${index + 1} Tipe Data — Tabel ${table.name}`, escapeHtml(table.description))
    blocks.push({
      t: 'table',
      cols: [{ label: 'Kolom', width: '19%' }, { label: 'Tipe Data', width: '27%' }, { label: 'Justifikasi' }],
      rows: table.columns.map((column) => [
        code(column.name),
        `<code class="type">${escapeHtml(column.type)}</code><div class="muted">${columnFlags(table, column).map(escapeHtml).join(' · ')}</div>`,
        escapeHtml(column.reason),
      ]),
    })
    if (table.checks?.length) {
      blocks.push({ t: 'p', html: `<b>CHECK constraint:</b> ${table.checks.map((check) => `${code(check.name)} (${escapeHtml(check.expr)}) — ${escapeHtml(check.reason)}`).join('; ')}` })
    }
  })
  section('3. Prinsip Umum Pemilihan Tipe Data')
  blocks.push({ t: 'list', items: dataTypePrinciples.map(escapeHtml) })

  tables.forEach((table, index) => {
    const pk = pkColumns(table)
    section(`4.${index + 1} Indexing — Tabel ${table.name}`, 'Index, jenisnya, dan query fitur yang dilayani')
    blocks.push({
      t: 'table',
      cols: [{ label: 'Nama Index', width: '25%' }, { label: 'Kolom', width: '20%' }, { label: 'Jenis Index', width: '15%' }, { label: 'Alasan' }],
      rows: [
        [
          code('PRIMARY'),
          code(pk.join(', ')),
          `PRIMARY KEY (clustered)${pk.length > 1 ? ', composite' : ''}`,
          pk.length > 1
            ? 'Composite PK mencegah pasangan ganda dan melayani pencarian berdasarkan kolom pertamanya.'
            : 'Dibuat otomatis oleh InnoDB sebagai clustered index; dipakai untuk akses per id dan semua JOIN dari tabel anak.',
        ],
        ...(table.indexes ?? []).map((idx) => [code(idx.name), code(idx.columns.join(', ')), indexKind(idx), escapeHtml(idx.reason)]),
      ],
    })
  })
  section('4. Strategi Indexing: Pertimbangan Tambahan')
  blocks.push({ t: 'list', items: indexConsiderations.map(escapeHtml) })

  return blocks
}

function slidesHtml(erdImageUrl) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${escapeHtml(meta.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Lexend:wght@500;600;700&display=swap" rel="stylesheet">
<style>
  @page { size: 1920px 1080px; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; background: transparent; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #ffffff; }
  .slide { position: relative; width: 1920px; height: 1080px; overflow: hidden; page-break-after: always; break-after: page; }
  .slide header { position: absolute; left: 270px; right: 360px; top: 64px; }
  .slide h1 { margin: 0; font-family: 'Lexend', 'Segoe UI', sans-serif; font-size: 46px; font-weight: 700; line-height: 1.15; }
  .slide h1 .cont { font-size: 28px; font-weight: 500; color: #ccff00; }
  .slide header p { margin: 10px 0 0; color: #c7d2fe; font-size: 22px; line-height: 1.35; }
  .slide .body { position: absolute; left: 110px; right: 110px; top: 262px; bottom: 96px; overflow: hidden; }
  .slide footer { position: absolute; right: 110px; bottom: 54px; color: #94a3b8; font-size: 17px; }
  .slide footer b { color: #ccff00; }
  .body > * + * { margin-top: 18px; }
  .body p { margin: 0; font-size: 21px; line-height: 1.5; color: #e2e8f0; }
  .body p b { color: #ffffff; }
  .body p code { background: rgba(255,255,255,.12); color: #ecfccb; padding: 1px 6px; border-radius: 4px; font-size: 18px; }
  ul.points { margin: 0; padding: 0; list-style: none; }
  ul.points li { position: relative; padding-left: 34px; font-size: 22px; line-height: 1.5; color: #f1f5f9; }
  ul.points li + li { margin-top: 16px; }
  ul.points li::before { content: ''; position: absolute; left: 4px; top: 9px; width: 10px; height: 22px; background: #ccff00; border-radius: 2px; }
  table.grid { width: 100%; border-collapse: collapse; background: #ffffff; color: #0f172a; font-size: 18.5px; line-height: 1.4; border-radius: 10px; overflow: hidden; }
  table.grid th { background: #1f3864; color: #ffffff; text-align: left; padding: 11px 14px; font-size: 18px; font-weight: 700; }
  table.grid td { padding: 9px 14px; border-top: 1px solid #cbd5e1; vertical-align: top; }
  table.grid td + td, table.grid th + th { border-left: 1px solid #cbd5e1; }
  table.grid code { font-family: Consolas, 'Courier New', monospace; font-size: 17px; color: #0f172a; }
  table.grid code.type { font-weight: 700; }
  table.grid .muted { color: #64748b; font-size: 15px; margin-top: 3px; }
  table.meta { width: 100%; border-collapse: collapse; font-size: 22px; line-height: 1.45; }
  table.meta td { padding: 14px 18px; vertical-align: top; border-top: 1px solid rgba(255,255,255,.18); }
  table.meta td:first-child { width: 22%; color: #ccff00; font-family: 'Lexend', 'Segoe UI', sans-serif; font-weight: 600; }
  table.meta code { color: #ecfccb; font-size: 20px; }
  .erd { position: absolute; inset: 0; background: #ffffff; border-radius: 10px; display: flex; align-items: center; justify-content: center; padding: 14px; }
  .erd img { max-width: 100%; max-height: 100%; }
</style>
</head>
<body>
<div id="deck"></div>
<script id="blocks" type="application/json">${JSON.stringify(slideBlocks()).replace(/</g, '\\u003c')}</script>
<script>
(async () => {
  await document.fonts.ready
  const blocks = JSON.parse(document.getElementById('blocks').textContent)
  const deck = document.getElementById('deck')
  const make = (tag, className, html) => { const el = document.createElement(tag); if (className) el.className = className; if (html !== undefined) el.innerHTML = html; return el }
  let section = { title: '', subtitle: '' }
  let body = null
  let isContinuation = false

  const newSlide = () => {
    const slide = make('section', 'slide')
    const header = make('header')
    header.appendChild(make('h1', '', section.title + (isContinuation ? ' <span class="cont">(lanjutan)</span>' : '')))
    if (section.subtitle && !isContinuation) header.appendChild(make('p', '', section.subtitle))
    slide.appendChild(header)
    body = make('div', 'body')
    slide.appendChild(body)
    slide.appendChild(make('footer'))
    deck.appendChild(slide)
    isContinuation = true
  }
  const overflows = () => body.scrollHeight > body.clientHeight + 1
  const place = (node) => {
    body.appendChild(node)
    if (overflows() && body.children.length > 1) {
      node.remove()
      newSlide()
      body.appendChild(node)
    }
  }

  const tableHead = (cols) => '<thead><tr>' + cols.map((c) => '<th' + (c.width ? ' style="width:' + c.width + '"' : '') + '>' + c.label + '</th>').join('') + '</tr></thead>'

  for (const block of blocks) {
    if (block.t === 'section') {
      section = block
      isContinuation = false
      newSlide()
    } else if (block.t === 'erd') {
      body.appendChild(make('div', 'erd', '<img src="${erdImageUrl}" alt="ERD">'))
    } else if (block.t === 'p') {
      place(make('p', '', block.html))
    } else if (block.t === 'meta') {
      place(make('table', 'meta', '<tbody>' + block.rows.map((r) => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</tbody>'))
    } else if (block.t === 'list') {
      let list = make('ul', 'points')
      place(list)
      for (const item of block.items) {
        const li = make('li', '', item)
        list.appendChild(li)
        if (overflows() && list.children.length > 1) {
          li.remove()
          newSlide()
          list = make('ul', 'points')
          body.appendChild(list)
          list.appendChild(li)
        }
      }
    } else if (block.t === 'table') {
      const start = () => {
        const table = make('table', 'grid', tableHead(block.cols) + '<tbody></tbody>')
        return table
      }
      let table = start()
      place(table)
      for (const row of block.rows) {
        const tr = make('tr', '', row.map((cell) => '<td>' + cell + '</td>').join(''))
        const tbody = table.querySelector('tbody')
        tbody.appendChild(tr)
        if (overflows()) {
          tr.remove()
          if (tbody.children.length === 0) {
            table.remove()
            newSlide()
          } else {
            newSlide()
          }
          table = start()
          body.appendChild(table)
          table.querySelector('tbody').appendChild(tr)
        }
      }
    }
  }

  // Page numbers match the submission PDF: template cover before the deck, GitHub slide after it
  const slides = [...document.querySelectorAll('.slide')]
  const total = slides.length + 2
  slides.forEach((slide, index) => {
    slide.querySelector('footer').innerHTML = 'Dokumentasi Skema Database · Edu Course · <b>' + (index + 2) + '</b> / ' + total
  })
  await Promise.all([...document.images].map((img) => img.complete ? null : new Promise((r) => { img.onload = img.onerror = r })))
  const clipped = slides
    .map((slide, index) => {
      const content = slide.querySelector('.body')
      const header = slide.querySelector('header')
      const tooTall = content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1
      const headerOverlaps = header.getBoundingClientRect().bottom > content.getBoundingClientRect().top
      return tooTall || headerOverlaps ? index + 2 : null
    })
    .filter(Boolean)
  if (clipped.length) throw new Error('content does not fit on page ' + clipped.join(', '))
  document.body.dataset.slides = String(slides.length)
  document.body.dataset.ready = '1'
})().catch((error) => { document.body.dataset.error = error.message })
</script>
</body>
</html>`
}

async function buildSlides() {
  mkdirSync(DOCS_DIR, { recursive: true })
  const erdPng = join(ERD_DIR, `${ERD_BASENAME}.png`)
  if (!existsSync(erdPng)) await buildErd()
  const htmlPath = join(tmpdir(), `${DOC_BASENAME}-slides.html`)
  writeFileSync(htmlPath, slidesHtml(pathToFileURL(erdPng).href))

  const browser = await openBrowser({ port: 9406 })
  try {
    await browser.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    await browser.send('Page.navigate', { url: pathToFileURL(htmlPath).href })
    await browser.waitFor('document.body && (document.body.dataset.ready === "1" || document.body.dataset.error)', 60000)
    const error = await browser.evaluate('document.body.dataset.error || ""')
    if (error) throw new Error(`Slide layout failed: ${error}`)
    const count = await browser.evaluate('document.body.dataset.slides')
    const pdf = await browser.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true })
    writeFileSync(join(DOCS_DIR, `${DOC_BASENAME}-slides.pdf`), Buffer.from(pdf.data, 'base64'))
    console.log(`Wrote database/docs/${DOC_BASENAME}-slides.pdf (${count} slides, transparent background)`)
  } finally {
    browser.close()
  }
}

/* ---------- Main ---------- */

const target = process.argv[2] ?? 'all'
validateModel()
if (target === 'all' || target === 'sql') buildSql()
if (target === 'all' || target === 'erd') await buildErd()
if (target === 'all' || target === 'docs') await buildDocs()
if (target === 'all' || target === 'slides') await buildSlides()
