import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect } from 'vitest'
import { Card } from '../Card'

describe('Card', () => {
  it('renders rank and suit glyph for face-up card', () => {
    const html = renderToStaticMarkup(<Card rank="A" suit="spades" />)
    expect(html).toContain('data-rank="A"')
    expect(html).toContain('data-suit="spades"')
    expect(html).toContain('data-face-down="false"')
    expect(html).toContain('♠') // ♠
  })

  it('renders red color class for hearts', () => {
    const html = renderToStaticMarkup(<Card rank="K" suit="hearts" />)
    expect(html).toContain('text-red-600')
  })

  it('renders red color class for diamonds', () => {
    const html = renderToStaticMarkup(<Card rank="Q" suit="diamonds" />)
    expect(html).toContain('text-red-600')
  })

  it('renders dark color class for spades', () => {
    const html = renderToStaticMarkup(<Card rank="K" suit="spades" />)
    expect(html).toContain('text-gray-900')
  })

  it('renders dark color class for clubs', () => {
    const html = renderToStaticMarkup(<Card rank="K" suit="clubs" />)
    expect(html).toContain('text-gray-900')
  })

  it('applies is-face-down inner class for face-down card', () => {
    const html = renderToStaticMarkup(<Card rank="2" suit="diamonds" faceDown />)
    expect(html).toContain('is-face-down')
    expect(html).toContain('Face-down card')
  })

  it('sets data-face-down to true for face-down card', () => {
    const html = renderToStaticMarkup(<Card rank="2" suit="diamonds" faceDown />)
    expect(html).toContain('data-face-down="true"')
  })

  it('applies card-deal-in class when isNew is true', () => {
    const html = renderToStaticMarkup(<Card rank="7" suit="hearts" isNew />)
    expect(html).toContain('card-deal-in')
  })

  it('does not apply card-deal-in class when isNew is false', () => {
    const html = renderToStaticMarkup(<Card rank="7" suit="hearts" isNew={false} />)
    expect(html).not.toContain('card-deal-in')
  })

  it('embeds inline animationDelay when animationDelayMs is provided', () => {
    const html = renderToStaticMarkup(<Card rank="7" suit="hearts" isNew animationDelayMs={300} />)
    expect(html).toMatch(/animation-delay:\s*300ms/i)
  })

  it('does not embed inline style when animationDelayMs is not provided', () => {
    const html = renderToStaticMarkup(<Card rank="7" suit="hearts" />)
    expect(html).not.toContain('animation-delay')
  })

  it('renders correct aria-label for face-up card', () => {
    const html = renderToStaticMarkup(<Card rank="A" suit="hearts" />)
    expect(html).toContain('aria-label="A of hearts"')
  })

  it('renders correct aria-label for face-down card', () => {
    const html = renderToStaticMarkup(<Card rank="A" suit="hearts" faceDown />)
    expect(html).toContain('aria-label="Face-down card"')
  })

  it('applies sm size classes when size is sm', () => {
    const html = renderToStaticMarkup(<Card rank="5" suit="clubs" size="sm" />)
    expect(html).toContain('w-10')
  })

  it('applies lg size classes when size is lg', () => {
    const html = renderToStaticMarkup(<Card rank="5" suit="clubs" size="lg" />)
    expect(html).toContain('w-20')
  })

  it('passes through extra className to wrapper', () => {
    const html = renderToStaticMarkup(<Card rank="5" suit="clubs" className="my-custom-class" />)
    expect(html).toContain('my-custom-class')
  })
})
