import { expect, test } from '@playwright/test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { init } from '@embedpdf/pdfium'
import { PdfEngine } from '../../src/pdf/engine'
import { doc, launch, LINE_END, quit, stubDialogs, tempDir, withEditor } from './helpers'

test('repeated spacing changes preserve the selection for Delete and Backspace', async () => {
  const { app, page } = await launch()
  try {
    await page.getByTestId('new-doc').click()
    const body = doc(page)
    await body.click()
    for (const [i, text] of ['first KEEP', 'second CHANGE', 'third KEEP'].entries()) {
      if (i) await page.keyboard.press('Enter')
      await page.keyboard.insertText(text)
    }
    await body.locator('p').nth(1).click()
    await page.keyboard.press(LINE_END)
    await page.keyboard.press('Shift+ArrowLeft')
    for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowLeft')
    const selection = () => withEditor(page, '(e) => [e.state.selection.anchor, e.state.selection.head, e.state.doc.textBetween(e.state.selection.from, e.state.selection.to)]')
    const original = [26, 20, 'CHANGE']
    await expect.poll(selection).toEqual(original)

    const menu = page.getByRole('button', { name: 'Line spacing', exact: true })
    for (const preset of ['2.0', '1.5']) {
      await menu.click()
      await page.getByRole('menuitemcheckbox', { name: preset, exact: true }).click()
      await expect(body).toBeFocused()
      await expect.poll(selection).toEqual(original)
    }
    await menu.click()
    await page.getByRole('menuitem', { name: 'Line Spacing Options…' }).click()
    const mode = page.getByLabel('Line spacing mode', { exact: true })
    await mode.selectOption('multiple')
    const amount = page.getByLabel('Line spacing value', { exact: true })
    await amount.fill('')
    await amount.pressSequentially('1.75', { delay: 45 })
    await expect(amount).toBeFocused()
    await expect(amount).toHaveValue('1.75')
    await expect(body.locator('p').nth(1)).toHaveText('second CHANGE')
    await amount.press('Enter')
    await expect(body).toBeFocused()
    await expect.poll(selection).toEqual(original)
    await expect(body.locator('p').nth(1)).toHaveAttribute('data-line-height', '1.75')

    await amount.fill('3')
    await amount.press('Escape')
    await expect(amount).toHaveValue('1.75')
    await expect.poll(selection).toEqual(original)
    const before = page.getByLabel('Space before', { exact: true })
    await before.fill('12')
    await before.press('Tab')
    const after = page.getByLabel('Space after', { exact: true })
    await expect(after).toBeFocused()
    await after.fill('6')
    await after.press('Enter')
    await expect(body).toBeFocused()
    await expect.poll(selection).toEqual(original)
    await expect(body.locator('p').nth(1)).toHaveCSS('padding-top', '16px')
    await expect(body.locator('p').nth(1)).toHaveCSS('margin-bottom', '8px')

    await page.getByRole('tab', { name: 'Layout' }).click()
    const ribbonBefore = page.getByRole('group', { name: 'Spacing', exact: true }).getByLabel('Space before')
    await ribbonBefore.fill('18')
    await ribbonBefore.press('Enter')
    await expect(body).toBeFocused()
    await expect.poll(selection).toEqual(original)
    await expect(body.locator('p').nth(1)).toHaveCSS('padding-top', '24px')

    for (const key of ['Delete', 'Backspace']) {
      await page.keyboard.press(key)
      await expect(body.locator('p')).toHaveText(['first KEEP', 'second ', 'third KEEP'])
      await page.keyboard.press('ControlOrMeta+z')
      await expect(body.locator('p').nth(1)).toHaveText('second CHANGE')
      await expect.poll(selection).toEqual(original)
    }
  } finally { await quit(app) }
})

test('a paragraph with tight Exactly spacing splits across pages', async () => {
  const { app, page } = await launch()
  try {
    await page.getByTestId('new-doc').click()
    await withEditor(page, `(e) => {
      const lines = Array.from({ length: 145 }, (_, i) => [
        { type: 'text', text: 'Line ' + (i + 1) },
        ...(i === 144 ? [] : [{ type: 'hardBreak' }])
      ]).flat()
      e.commands.setContent({
        type: 'doc', attrs: e.getJSON().attrs,
        content: [{ type: 'paragraph', attrs: { lineHeightRule: 'exact', lineHeight: 6 }, content: lines }]
      })
    }`)
    await expect(page.locator('[data-doc-scroll]:visible .page-sheet')).toHaveCount(2)
    await expect(doc(page).locator('.pg-spacer-inline')).toHaveCount(1)
  } finally { await quit(app) }
})

test('paragraph spacing respects selection boundaries while pages reflow', async () => {
  const { app, page } = await launch()
  try {
    await page.getByTestId('new-doc').click()
    await withEditor(page, `(e) => {
      const body = Array.from({ length: 40 }, (_, i) => ({
        type: 'paragraph', attrs: i % 2 ? { lineHeight: 1 } : {}, content: [{ type: 'text', text: 'Paragraph ' + i }]
      }))
      e.commands.setContent({ type: 'doc', attrs: e.getJSON().attrs, content: body })
      const last = e.state.doc.content.size - e.state.doc.lastChild.nodeSize + 1
      e.commands.setTextSelection({ from: last, to: 1 })
      e.view.focus()
    }`)
    const pages = page.locator('[data-doc-scroll]:visible .page-sheet')
    await expect(pages).toHaveCount(2)
    const menu = page.getByRole('button', { name: 'Line spacing', exact: true })
    await menu.click()
    await expect(page.getByRole('menuitemcheckbox', { checked: true })).toHaveCount(0)
    await page.getByRole('menuitemcheckbox', { name: '3.0', exact: true }).click()
    await expect(pages).toHaveCount(3)
    const paragraphs = doc(page).locator('p')
    await expect(paragraphs.nth(38)).toHaveAttribute('data-line-height', '3')
    await expect(paragraphs.nth(39)).toHaveAttribute('data-line-height', '1')
    const range = await withEditor<number[]>(page, '(e) => [e.state.selection.anchor, e.state.selection.head, e.state.doc.content.size - e.state.doc.lastChild.nodeSize + 1]')
    expect(range).toEqual([range[2], 1, range[2]])
  } finally { await quit(app) }
})

test('Exactly and At least set measurable line spacing in the editor and PDF', async () => {
  const { app, page } = await launch()
  try {
    await page.getByTestId('new-doc').click()
    const body = doc(page)
    await withEditor(page, `(e) => {
      const text = (text, size) => ({ type: 'text', text, ...(size ? { marks: [{ type: 'textStyle', attrs: { fontSize: size } }] } : {}) })
      const paragraph = (label, size) => ({ type: 'paragraph', content: [text(label + 'Upper', size), { type: 'hardBreak' }, text(label + 'Lower', size)] })
      e.commands.setContent({
        type: 'doc', attrs: e.getJSON().attrs,
        content: [paragraph('Fixed', null), paragraph('Minimum', null), paragraph('Oversize', '30pt')]
      })
      e.view.focus()
    }`)
    await page.getByRole('button', { name: 'Line spacing', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Line Spacing Options…' }).click()
    const mode = page.getByLabel('Line spacing mode', { exact: true })
    const amount = page.getByLabel('Line spacing value', { exact: true })
    const cases = [['FixedUpper', 'exact'], ['MinimumUpper', 'atLeast'], ['OversizeUpper', 'atLeast']]
    for (const [i, [firstLine, rule]] of cases.entries()) {
      const paragraph = body.locator('p').nth(i)
      // Click inside the first line, away from the ambiguous whitespace between lines.
      await paragraph.click({ position: { x: 8, y: 8 } })
      await expect.poll(() => withEditor<string>(page, '(e) => e.state.selection.$from.parent.textContent')).toContain(firstLine)
      await mode.selectOption(rule)
      await expect(paragraph).toHaveAttribute('data-line-height-rule', rule)
      await expect(amount).toHaveValue('12')
      await amount.fill('18')
      await amount.press('Enter')
      await expect(body).toBeFocused()
      await expect(paragraph).toHaveAttribute('data-line-height-rule', rule)
      await expect(paragraph).toHaveAttribute('data-line-height', '18')
    }

    await page.evaluate(() => document.fonts.ready)
    const heights = await body.locator('p').evaluateAll((paragraphs) => paragraphs.map((p) => {
      const range = document.createRange()
      const br = p.querySelector('br')!
      const top = (node: Node) => {
        range.selectNodeContents(node)
        return range.getBoundingClientRect().top
      }
      return top(br.nextSibling!) - top(br.previousSibling!)
    }))
    expect(heights[0]).toBeCloseTo(24, 0)
    expect(heights[1]).toBeCloseTo(24, 0)
    expect(heights[2]).toBeGreaterThan(24)

    const pdf = path.join(tempDir(), 'spacing.pdf')
    await stubDialogs(app, { save: pdf })
    await page.keyboard.press('ControlOrMeta+Shift+e')
    await expect.poll(() => existsSync(pdf) && statSync(pdf).size > 1000).toBe(true)
    const wasm = readFileSync(path.join(__dirname, '../../node_modules/@embedpdf/pdfium/dist/pdfium.wasm'))
    const engine = new PdfEngine(await init({ wasmBinary: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) } as never))
    const exported = engine.open(readFileSync(pdf))
    try {
      const y = (word: string) => exported.search(word)[0]?.boxes[0][1] ?? NaN
      expect(y('FixedUpper') - y('FixedLower')).toBeCloseTo(18, 0)
      expect(y('MinimumUpper') - y('MinimumLower')).toBeCloseTo(18, 0)
      expect(y('OversizeUpper') - y('OversizeLower')).toBeGreaterThan(18)
    } finally { exported.close() }
  } finally { await quit(app) }
})
