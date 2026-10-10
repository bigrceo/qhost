"use client";

import { motion, type Transition } from "motion/react";
import type { ReactNode } from "react";

/**
 * L'animation d'apparition du template FintechX, reproduite à l'identique.
 *
 * Extraite du JSON Framer (`__framer__appearAnimationsContent`) :
 *   initial : { opacity: 0.001, y: 10 | 15 | 20 | 50 }
 *   animate : { opacity: 1, y: 0 }
 *   transition : spring, bounce 0, duration 0.6s ou 1s, delay échelonné
 *
 * `bounce: 0` donne un spring critiquement amorti — aucun rebond, juste
 * une décélération douce. C'est la signature du template.
 */

type Props = {
  children: ReactNode;
  /** Décalage vertical de départ, en px. 20 par défaut, comme le template. */
  y?: number;
  /** Rotation finale — le badge du hero arrive à -16°. */
  rotate?: number;
  delay?: number;
  duration?: number;
  className?: string;
  /** true = joue au montage (hero). false = joue à l'entrée dans le viewport. */
  onLoad?: boolean;
  as?: "div" | "span" | "section" | "li";
};

export const springTransition = (
  duration: number,
  delay: number,
): Transition => ({
  type: "spring",
  bounce: 0,
  duration,
  delay,
});

export function Reveal({
  children,
  y = 20,
  rotate = 0,
  delay = 0,
  duration = 0.6,
  className,
  onLoad = false,
  as = "div",
}: Props) {
  const MotionTag = motion[as];
  const initial = { opacity: 0.001, y, rotate: 0 };
  const target = { opacity: 1, y: 0, rotate };
  const transition = springTransition(duration, delay);

  if (onLoad) {
    return (
      <MotionTag
        className={className}
        initial={initial}
        animate={target}
        transition={transition}
      >
        {children}
      </MotionTag>
    );
  }

  return (
    <MotionTag
      className={className}
      initial={initial}
      whileInView={target}
      viewport={{ once: true, amount: 0.15, margin: "0px 0px -80px 0px" }}
      transition={transition}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Enchaîne les enfants avec le stagger de 0.1s du template.
 * `start` décale toute la séquence.
 */
export function RevealStack({
  children,
  start = 0,
  step = 0.1,
  y = 20,
  duration = 0.6,
  className,
  onLoad = false,
}: {
  children: ReactNode[];
  start?: number;
  step?: number;
  y?: number;
  duration?: number;
  className?: string;
  onLoad?: boolean;
}) {
  return (
    <>
      {children.map((child, i) => (
        <Reveal
          key={i}
          y={y}
          delay={start + i * step}
          duration={duration}
          className={className}
          onLoad={onLoad}
        >
          {child}
        </Reveal>
      ))}
    </>
  );
}
