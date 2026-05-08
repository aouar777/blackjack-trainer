import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ChipStack } from '../ChipStack/ChipStack'

// Pattern B: react-dom/server renderToStaticMarkup (no @testing-library/react).
// Matches Card.test.tsx and BetPicker.test.tsx style.

describe('ChipStack', () => {
  it('renders dollar amount with comma thousands separator', () => {
    const html = renderToStaticMarkup(<ChipStack amount={1234} />)
    expect(html).toContain('$1,234')
  })

  it('renders small amounts without comma', () => {
    const html = renderToStaticMarkup(<ChipStack amount={25} />)
    expect(html).toContain('$25')
  })

  it('returns null (empty markup) for amount=0', () => {
    const html = renderToStaticMarkup(<ChipStack amount={0} />)
    expect(html).toBe('')
  })

  it('sets aria-label with the bet amount for screen readers', () => {
    const html = renderToStaticMarkup(<ChipStack amount={50} />)
    expect(html).toContain('aria-label="Bet $50"')
  })

  it('renders three chip circles for stacked-poker-chip visual', () => {
    const html = renderToStaticMarkup(<ChipStack amount={10} />)
    // Three rounded-full chip circles
    const circleMatches = html.match(/rounded-full/g)
    expect(circleMatches).not.toBeNull()
    expect(circleMatches!.length).toBe(3)
    // Distinct chip colors for stack-depth illusion
    expect(html).toContain('bg-red-500')
    expect(html).toContain('bg-blue-500')
    expect(html).toContain('bg-amber-400')
  })

  it('applies caller-supplied className alongside built-ins', () => {
    const html = renderToStaticMarkup(<ChipStack amount={5} className="ml-auto" />)
    expect(html).toContain('ml-auto')
    // Built-in layout class still present
    expect(html).toContain('inline-flex')
  })
})
