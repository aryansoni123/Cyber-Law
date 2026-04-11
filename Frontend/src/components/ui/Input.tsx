import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?:   string
  error?:   string
  icon?:    React.ReactNode
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className = '', id, ...props }, ref) => {
    const inputId = id ?? `input-${Math.random().toString(36).slice(2, 8)}`
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-mono font-medium uppercase tracking-widest"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-text-muted)' }}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              skeuo-inset w-full px-3 py-2.5 text-sm outline-none
              placeholder:text-[var(--color-text-muted)]
              text-[var(--color-text-primary)]
              focus:ring-2 focus:ring-[var(--color-gold)] focus:ring-offset-0
              transition-all duration-150
              ${icon ? 'pl-9' : ''}
              ${error ? 'ring-2 ring-red-300' : ''}
              ${className}
            `}
            style={{ fontFamily: "'DM Sans', sans-serif" }}
            {...props}
          />
        </div>
        {error && (
          <p className="text-xs text-red-600" role="alert">{error}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
