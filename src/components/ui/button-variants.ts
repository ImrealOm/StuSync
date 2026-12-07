import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium touch-manipulation transition-[color,background-color,border-color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:opacity-90',
        accent:
          'bg-brand-accent text-brand-accent-foreground font-semibold hover:opacity-90',
        destructive:
          'bg-destructive text-destructive-foreground hover:opacity-90',
        outline:
          'border border-border bg-card text-foreground [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-accent-foreground active:bg-accent',
        secondary:
          'bg-secondary text-secondary-foreground hover:opacity-85',
        ghost:
          'text-muted-foreground [@media(hover:hover)]:hover:bg-accent [@media(hover:hover)]:hover:text-foreground active:bg-accent',
        link: 'text-foreground underline-offset-4 [@media(hover:hover)]:hover:underline',
      },
      size: {
        default: 'min-h-11 px-4 py-2 sm:min-h-10',
        sm: 'min-h-11 rounded-[10px] px-3.5 text-xs sm:min-h-9 sm:px-3',
        lg: 'min-h-12 px-6 text-sm font-semibold sm:min-h-11',
        icon: 'size-11 rounded-xl sm:size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)
