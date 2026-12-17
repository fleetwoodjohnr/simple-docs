// @vitest-environment jsdom
import { expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/core'
import { resolveStyle, type StyleMap } from '@/editor/model'
import { exportDocx } from '@/formats/docx/write'
import { importDocx } from '@/formats/docx/read'
import { exportOdt } from '@/formats/odt/write'
import { importOdt } from '@/formats/odt/read'
import { exportHtml, importHtml } from '@/formats/html'

const styles: StyleMap = {
  Normal: { id: 'Normal', name: 'Normal', type: 'paragraph', para: { lineHeight: 18, lineHeightRule: 'exact' } },
  Minimum: { id: 'Minimum', name: 'Minimum', type: 'paragraph', basedOn: 'Normal', para: { lineHeight: 24, lineHeightRule: 'atLeast' } },
  Inherited: { id: 'Inherited', name: 'Inherited', type: 'paragraph', basedOn: 'Minimum' },
  Multiple: { id: 'Multiple', name: 'Multiple', type: 'paragraph', basedOn: 'Minimum', para: { lineHeight: 1.75 } }
}

const doc: JSONContent = {
  type: 'doc',
  attrs: { styles },
  content: [
    { type: 'paragraph', attrs: { lineHeight: 15.5, lineHeightRule: 'exact', spaceBefore: 0 }, content: [{ type: 'text', text: 'Fixed' }] },
    { type: 'heading', attrs: { level: 1, lineHeight: 21.25, lineHeightRule: 'atLeast' }, content: [{ type: 'text', text: 'Minimum' }] },
    { type: 'paragraph', attrs: { styleId: 'Minimum', lineHeight: 2 }, content: [{ type: 'text', text: 'Multiple' }] }
  ]
}

for (const [format, write, read] of [['DOCX', exportDocx, importDocx], ['ODT', exportOdt, importOdt]] as const) {
  it(`${format} preserves point spacing and distinguishes inherited spacing from a multiple`, () => {
    const result = read(write(doc).data)
    expect(result.doc.content?.[0]?.attrs).toMatchObject({ lineHeight: 15.5, lineHeightRule: 'exact', spaceBefore: 0 })
    expect(result.doc.content?.[1]?.attrs).toMatchObject({ lineHeight: 21.25, lineHeightRule: 'atLeast' })
    expect(result.doc.content?.[2]?.attrs?.lineHeight).toBe(2)
    expect(result.doc.content?.[2]?.attrs?.lineHeightRule).toBeUndefined()
    const readStyles = result.doc.attrs?.styles as StyleMap
    expect(resolveStyle(readStyles, 'Normal').para).toMatchObject({ lineHeight: 18, lineHeightRule: 'exact' })
    expect(resolveStyle(readStyles, 'Inherited').para).toMatchObject({ lineHeight: 24, lineHeightRule: 'atLeast' })
    expect(resolveStyle(readStyles, 'Multiple').para).toMatchObject({ lineHeight: 1.75 })
    expect(resolveStyle(readStyles, 'Multiple').para.lineHeightRule).toBeUndefined()
  })
}

it('carries direct point spacing in HTML and generates point spacing for paragraph styles', () => {
  const { data } = exportHtml(doc)
  const html = new TextDecoder().decode(data)
  expect(html).toContain('--sd-line-height:18pt')
  expect(html).toContain('--sd-line-height:max(24pt,')
  const restored = importHtml(data).doc
  expect(restored.content?.[0]?.attrs).toMatchObject({ lineHeight: 15.5, lineHeightRule: 'exact' })
  expect(restored.content?.[1]?.attrs).toMatchObject({ lineHeight: 21.25, lineHeightRule: 'atLeast' })
})
