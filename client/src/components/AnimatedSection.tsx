import { motion } from "framer-motion"
import { useInView, useReducedMotion } from "framer-motion"
import { useRef } from "react"

interface AnimatedSectionProps {
  children: React.ReactNode
  className?: string
  delay?: number
  variant?: 'fadeUp' | 'fadeIn' | 'slideLeft' | 'slideRight' | 'scale' | 'bounce'
  duration?: number
  once?: boolean
}

const variants = {
  fadeUp: {
    initial: { opacity: 0, y: 50 },
    animate: { opacity: 1, y: 0 }
  },
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 }
  },
  slideLeft: {
    initial: { opacity: 0, x: -50 },
    animate: { opacity: 1, x: 0 }
  },
  slideRight: {
    initial: { opacity: 0, x: 50 },
    animate: { opacity: 1, x: 0 }
  },
  scale: {
    initial: { opacity: 0, scale: 0.8 },
    animate: { opacity: 1, scale: 1 }
  },
  bounce: {
    initial: { opacity: 0, y: 50, scale: 0.8 },
    animate: { opacity: 1, y: 0, scale: 1 }
  }
}

export default function AnimatedSection({ 
  children, 
  className = "", 
  delay = 0,
  variant = 'fadeUp',
  duration = 0.4,
  once = true
}: AnimatedSectionProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const isInView = useInView(ref, { once, margin: "-100px" })

  const selectedVariant = variants[variant]

  return (
    <motion.div
      ref={ref}
      initial={reducedMotion ? false : selectedVariant.initial}
      animate={reducedMotion || isInView ? selectedVariant.animate : selectedVariant.initial}
      transition={{ 
        duration: reducedMotion ? 0 : duration,
        delay: reducedMotion ? 0 : delay,
        ease: variant === 'bounce' ? [0.68, -0.55, 0.265, 1.55] : [0.21, 0.47, 0.32, 0.98],
        type: variant === 'bounce' ? 'spring' : 'tween',
        stiffness: variant === 'bounce' ? 100 : undefined,
        damping: variant === 'bounce' ? 10 : undefined
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Stagger container for animating multiple children
export function AnimatedStagger({ 
  children, 
  id,
  className = "",
  staggerDelay = 0.1 
}: {
  children: React.ReactNode
  id?: string
  className?: string
  staggerDelay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  return (
    <motion.div
      ref={ref}
      initial={reducedMotion ? false : "hidden"}
      id={id}
      animate={reducedMotion || isInView ? "visible" : "hidden"}
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: reducedMotion ? 0 : staggerDelay
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

// Individual stagger item
export function StaggerItem({ 
  children, 
  className = "",
  variant = 'fadeUp',
  revealDelay,
  ...pointerEvents
}: {
  children: React.ReactNode
  className?: string
  variant?: 'fadeUp' | 'fadeIn' | 'slideLeft' | 'slideRight' | 'scale'
  revealDelay?: number
} & Pick<React.HTMLAttributes<HTMLDivElement>, "onPointerMove" | "onPointerLeave" | "onPointerCancel">) {
  const selectedVariant = variants[variant]

  return (
    <motion.div
      initial={revealDelay === undefined ? undefined : "hidden"}
      animate={revealDelay === undefined ? undefined : "visible"}
      variants={{
        hidden: selectedVariant.initial,
        visible: selectedVariant.animate
      }}
      transition={{
        duration: 0.4,
        delay: revealDelay,
        ease: [0.21, 0.47, 0.32, 0.98]
      }}
      className={className}
      {...pointerEvents}
    >
      {children}
    </motion.div>
  )
}
