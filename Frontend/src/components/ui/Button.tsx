import React from 'react'

type Variant = 'primary' | 'ghost' | 'danger'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:  Variant
  size?:     Size
  loading?:  boolean
  icon?:     React.ReactNode
  children?: React.ReactNode
}

const variantClasses: Record<Variant, string> = {
  primary: 'skeuo-btn-primary',
  ghost:   'skeuo-btn-ghost',
  danger:  'rounded cursor-pointer transition-colors',
}

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3.5 text-base gap-2.5',
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, icon, children, className = '', disabled, style, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`
          inline-flex items-center justify-center font-body font-medium
          select-none
          ${variantClasses[variant]}
          ${sizeClasses[size]}
          ${disabled || loading ? 'opacity-50 cursor-not-allowed' : ''}
          ${className}
        `}
        disabled={disabled || loading}
        aria-busy={loading}
        style={{
          // Inline active press — CSS only
          transition: 'transform 0.1s ease, box-shadow 0.1s ease',
          ...style,
        }}
        onMouseDown={e => {
          if (!disabled && !loading) {
            (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(1px) scale(0.97)'
          }
        }}
        onMouseUp={e => { (e.currentTarget as HTMLButtonElement).style.transform = '' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = '' }}
        {...props}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />
        ) : icon ? (
          <span className="flex-shrink-0" aria-hidden="true">{icon}</span>
        ) : null}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
