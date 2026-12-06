"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import useMeasure from "react-use-measure";

import { cn } from "./utils";

// =============================================================================
// Stepper Context
// =============================================================================
interface StepperContextValue {
  /** Direction of the last transition: +1 forward, -1 backward. */
  direction: number;
  /** Navigate to the next step. */
  goNext: () => void;
  /** Navigate to the previous step. */
  goPrevious: () => void;
  /** Navigate to a specific step index. */
  goTo: (step: number) => void;
  /** Whether the current step is the first step. */
  isFirst: boolean;
  /** Whether the current step is the last step. */
  isLast: boolean;
  /** Total number of steps. */
  totalSteps: number;
  /** Current step index (0-based). */
  value: number;
}

const StepperContext = createContext<StepperContextValue | undefined>(
  undefined
);

/**
 * Hook to access the stepper state and navigation methods.
 *
 * Must be used within a `<Stepper>` component.
 */
function useStepper(): StepperContextValue {
  const context = useContext(StepperContext);
  if (context === undefined) {
    throw new Error("useStepper must be used within a <Stepper> component.");
  }
  return context;
}

// =============================================================================
// Stepper (Root)
// =============================================================================
export interface StepperProps {
  children: ReactNode;
  /** Callback when the step changes. */
  onValueChange: (value: number) => void;
  /** Current step index (0-based). */
  value: number;
}

function Stepper({ value, onValueChange, children }: StepperProps) {
  // Direction is derived while rendering, from the value this render has
  // versus the one before it -- React's "adjusting state during render"
  // pattern. It used to be set in an effect, which arrives one render late:
  // the entering step mounts on the very render that changes `value` and
  // reads its slide-in side from `direction` right then, so 1 → 2 → 1 slid
  // in from the wrong edge before the effect corrected it. A state update
  // during render makes React discard this render and start over with the
  // new values before any child sees the stale pair.
  const [previousValue, setPreviousValue] = useState(value);
  const [direction, setDirection] = useState(1);
  if (value !== previousValue) {
    setPreviousValue(value);
    setDirection(value > previousValue ? 1 : -1);
  }

  // Count StepperStep children to determine totalSteps.
  // We walk the tree looking inside StepperContent for StepperStep children.
  const totalSteps = useMemo(() => {
    let count = 0;
    const countSteps = (node: ReactNode) => {
      Children.forEach(node, (child) => {
        if (isValidElement(child) && child.type === StepperStep) {
          count++;
        } else if (isValidElement(child)) {
          const props = child.props as { children?: ReactNode };
          if (props.children) {
            countSteps(props.children);
          }
        }
      });
    };
    countSteps(children);
    return count;
  }, [children]);

  const goTo = useCallback(
    (step: number) => {
      const clamped = Math.max(0, Math.min(totalSteps - 1, step));
      onValueChange(clamped);
    },
    [totalSteps, onValueChange]
  );

  const goNext = useCallback(() => {
    goTo(value + 1);
  }, [goTo, value]);

  const goPrevious = useCallback(() => {
    goTo(value - 1);
  }, [goTo, value]);

  const contextValue = useMemo<StepperContextValue>(
    () => ({
      value,
      totalSteps,
      direction,
      goTo,
      goNext,
      goPrevious,
      isFirst: value === 0,
      isLast: value === totalSteps - 1,
    }),
    [value, totalSteps, direction, goTo, goNext, goPrevious]
  );

  return (
    <StepperContext.Provider value={contextValue}>
      {children}
    </StepperContext.Provider>
  );
}

// =============================================================================
// StepperContent (Animated container)
// =============================================================================
const stepVariants = {
  initial: (direction: number) => ({
    x: `${110 * direction}%`,
    opacity: 0,
  }),
  active: { x: "0%", opacity: 1 },
  exit: (direction: number) => ({
    x: `${-110 * direction}%`,
    opacity: 0,
  }),
};

const reducedMotionVariants = {
  initial: { opacity: 0 },
  active: { opacity: 1 },
  exit: { opacity: 0 },
};

export interface StepperContentProps {
  /**
   * Animate the container's height to each step's. Turn it off where the
   * container is a fixed height anyway — a sheet pinned to a set height,
   * say — and the measured height would be animated for nothing.
   * @default true
   */
  animateHeight?: boolean;
  children: ReactNode;
  className?: string;
}

function StepperContent({
  animateHeight = true,
  className,
  children,
}: StepperContentProps) {
  const { value, direction } = useStepper();
  const shouldReduceMotion = useReducedMotion();
  const [ref, bounds] = useMeasure();

  // The height glides only while a step change plays, from the change until
  // the new step has settled: there it explains the swap. A resize inside a
  // step (an error line appearing, a section expanding) follows the content
  // at once, because a glide there only lags and clips it. Reduced motion
  // never glides: growing height moves everything below.
  const [stepChanging, setStepChanging] = useState(false);
  const [shownValue, setShownValue] = useState(value);
  if (value !== shownValue) {
    setShownValue(value);
    setStepChanging(true);
  }
  const glide = stepChanging && !shouldReduceMotion;

  const variants = shouldReduceMotion ? reducedMotionVariants : stepVariants;
  const customValue = shouldReduceMotion ? undefined : direction;

  // Extract only StepperStep children and pick the active one
  const steps: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === StepperStep) {
      steps.push(child);
    }
  });

  const activeStep = steps[value] ?? null;

  return (
    <MotionConfig
      transition={
        shouldReduceMotion
          ? { duration: 0.15 }
          : // 350ms, iOS's push: a step is a drill-in made several times a
            // session, and half a second each way made every edit feel slow.
            { duration: 0.35, type: "spring", bounce: 0 }
      }
    >
      <motion.div
        animate={
          animateHeight
            ? { height: glide && bounds.height > 0 ? bounds.height : "auto" }
            : undefined
        }
        className={cn("relative overflow-hidden", className)}
        data-direction={direction}
        data-slot="stepper-content"
        transition={glide ? undefined : { height: { duration: 0 } }}
      >
        <div ref={ref}>
          <AnimatePresence
            custom={customValue}
            initial={false}
            mode="popLayout"
          >
            <motion.div
              animate="active"
              custom={customValue}
              exit="exit"
              initial="initial"
              key={value}
              onAnimationComplete={(definition) => {
                if (definition === "active") {
                  setStepChanging(false);
                }
              }}
              variants={variants}
            >
              {activeStep}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </MotionConfig>
  );
}

// =============================================================================
// StepperStep (Individual step wrapper)
// =============================================================================
export interface StepperStepProps extends ComponentProps<"div"> {}

function StepperStep({ className, ...props }: StepperStepProps) {
  return <div className={className} data-slot="stepper-step" {...props} />;
}

// =============================================================================
// Exports
// =============================================================================
export { Stepper, StepperContent, StepperStep, useStepper };
