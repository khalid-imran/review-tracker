interface StarRatingProps {
  value: number | null
  onChange?: (value: number) => void
  size?: 'sm' | 'md'
  disabled?: boolean
}

export default function StarRating({ value, onChange, size = 'md', disabled }: StarRatingProps) {
  return (
    <div className={`stars ${size}`} role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={`star${value != null && n <= value ? ' on' : ''}`}
          disabled={disabled}
          onClick={() => onChange?.(n)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
