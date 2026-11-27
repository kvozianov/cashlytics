'use client'

import { Check, X } from 'lucide-react'
import { useState } from 'react'

import { cn } from '@/lib/utils'

import type { Question } from './content'

/** One multiple-choice question with instant feedback. */
export function SelfCheck({ question }: { question: Question }) {
  const [picked, setPicked] = useState<number | null>(null)
  const right = picked === question.answer
  return (
    <fieldset className="space-y-4 border-t border-border pt-5">
      <legend className="t-label float-left w-full text-muted-foreground">Check yourself</legend>
      <p className="clear-left pt-3 text-lg leading-snug font-medium tracking-[-0.01em] text-pretty">{question.prompt}</p>
      <div className="grid gap-2">
        {question.options.map((option, i) => {
          const chosen = picked === i
          const isAnswer = i === question.answer
          const reveal = picked !== null
          return (
            <button
              key={option}
              type="button"
              aria-pressed={chosen}
              onClick={() => setPicked(i)}
              className={cn(
                'flex min-h-12 items-center gap-3 rounded-md border px-4 py-2.5 text-left text-[15px] transition-colors duration-200 ease-out',
                !reveal && 'border-border bg-card hover:border-foreground/40',
                reveal && isAnswer && 'border-success bg-success/5',
                reveal && chosen && !isAnswer && 'border-destructive bg-destructive/5',
                reveal && !chosen && !isAnswer && 'border-border bg-card text-muted-foreground',
              )}
            >
              <span className="t-label flex size-6 shrink-0 items-center justify-center rounded-full border border-current/40 text-[10px]">
                {reveal && isAnswer ? <Check className="size-3.5 text-success" aria-hidden="true" /> : reveal && chosen ? <X className="size-3.5 text-destructive" aria-hidden="true" /> : String.fromCharCode(65 + i)}
              </span>
              <span>{option}</span>
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-pretty">
        {picked !== null && (
          <>
            <span className={cn('font-medium', right ? 'text-success' : 'text-destructive')}>{right ? 'Right. ' : 'Not quite. '}</span>
            {question.explain}
          </>
        )}
      </p>
    </fieldset>
  )
}
