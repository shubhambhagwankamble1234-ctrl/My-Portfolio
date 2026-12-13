import { useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

const QUOTE_PARAGRAPHS = [
  "You know, people should talk to each other every day, even if it's not about anything important—otherwise, they will always feel sad.",
  'Talking to one another builds friendships and strong bonds, broadens your perspective, and makes you feel the joy of being alive.',
];

const FINAL_SENTENCE = 'We humans are that kind of creature.';

interface ActiveWord {
  paragraphIndex: number;
  wordIndex: number;
}

export function HumanQuoteSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [hoveredParagraph, setHoveredParagraph] = useState<number | null>(null);
  const [activeWord, setActiveWord] = useState<ActiveWord | null>(null);
  const [isContainerHovered, setIsContainerHovered] = useState(false);

  // GPU-friendly radial scanner light following pointer inside quote region
  const rawX = useMotionValue(50);
  const rawY = useMotionValue(50);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.5 });
  const scanGlow = useMotionTemplate`radial-gradient(320px circle at ${smoothX}% ${smoothY}%, rgba(34, 211, 238, 0.085), rgba(14, 165, 233, 0.025) 48%, transparent 76%)`;

  const updateScannerCoords = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    rawX.set(xPct);
    rawY.set(yPct);
  };

  const handleContainerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    updateScannerCoords(e.clientX, e.clientY);
  };

  const handleContainerPointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    setIsContainerHovered(true);
    updateScannerCoords(e.clientX, e.clientY);
  };

  const handleContainerPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    setIsContainerHovered(false);
    setHoveredParagraph(null);
    setActiveWord(null);
  };

  const handleWordEnter = (
    e: React.PointerEvent<HTMLSpanElement>,
    paragraphIndex: number,
    wordIndex: number
  ) => {
    if (e.pointerType === 'touch') return;
    setHoveredParagraph(paragraphIndex);
    setActiveWord({ paragraphIndex, wordIndex });
  };

  const handleWordTap = (
    e: React.PointerEvent<HTMLSpanElement>,
    paragraphIndex: number,
    wordIndex: number
  ) => {
    if (e.pointerType !== 'touch') return;
    updateScannerCoords(e.clientX, e.clientY);

    const isSame =
      activeWord?.paragraphIndex === paragraphIndex &&
      activeWord?.wordIndex === wordIndex;

    if (isSame) {
      setActiveWord(null);
      setHoveredParagraph(null);
      setIsContainerHovered(false);
    } else {
      setIsContainerHovered(true);
      setHoveredParagraph(paragraphIndex);
      setActiveWord({ paragraphIndex, wordIndex });
    }
  };

  const renderInteractiveWords = (
    text: string,
    paragraphIndex: number,
    isFinal = false
  ) => {
    const tokens = text.split(/(\s+)/);
    let wordCounter = 0;
    const isParaActive = hoveredParagraph === paragraphIndex;

    return tokens.map((token, idx) => {
      if (/^\s+$/.test(token)) {
        return <span key={`space-${paragraphIndex}-${idx}`}>{token}</span>;
      }

      const currentWordIndex = wordCounter;
      wordCounter += 1;

      const isSameParagraph = activeWord?.paragraphIndex === paragraphIndex;
      const distance = isSameParagraph
        ? Math.abs((activeWord?.wordIndex ?? -99) - currentWordIndex)
        : 99;

      const isFocused = distance === 0;
      const isNeighbor = distance === 1;

      let color = isFinal ? 'rgba(255, 255, 255, 0.94)' : 'rgba(241, 245, 249, 0.86)';
      let textShadow = '0 0 0px rgba(34, 211, 238, 0)';

      if (isFocused) {
        color = '#ffffff';
        textShadow = isFinal
          ? '0 0 16px rgba(56, 189, 248, 0.72), 0 0 32px rgba(34, 211, 238, 0.34)'
          : '0 0 14px rgba(56, 189, 248, 0.65), 0 0 26px rgba(34, 211, 238, 0.28)';
      } else if (isNeighbor) {
        color = '#e6f9ff';
        textShadow = '0 0 10px rgba(56, 189, 248, 0.34)';
      } else if (isParaActive) {
        color = isFinal ? 'rgba(255, 255, 255, 0.98)' : 'rgba(248, 250, 252, 0.95)';
        textShadow = isFinal
          ? '0 0 12px rgba(34, 211, 238, 0.24)'
          : '0 0 8px rgba(34, 211, 238, 0.14)';
      }

      return (
        <span
          key={`word-${paragraphIndex}-${currentWordIndex}`}
          onPointerEnter={(e) => handleWordEnter(e, paragraphIndex, currentWordIndex)}
          onPointerDown={(e) => handleWordTap(e, paragraphIndex, currentWordIndex)}
          style={{ color, textShadow }}
          className="relative inline cursor-default transition-[color,text-shadow] duration-300 ease-out"
        >
          {token}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-0 -bottom-0.5 left-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent transition-opacity duration-300 ${
              isFocused ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </span>
      );
    });
  };

  return (
    <section
      id="human-perspective"
      aria-label="Human connection reflection"
      className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[#030508] text-white"
    >
      <div
        ref={containerRef}
        onPointerEnter={handleContainerPointerEnter}
        onPointerMove={handleContainerPointerMove}
        onPointerLeave={handleContainerPointerLeave}
        className="relative mx-auto max-w-4xl touch-pan-y px-5 py-24 sm:px-8 sm:py-32 lg:py-36"
      >
        {/* Subtle AI Scanning Radial Luminance */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ background: scanGlow }}
            animate={{ opacity: isContainerHovered ? 1 : 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-3xl"
          />
        )}

        <blockquote className="relative z-10 mx-auto max-w-2xl space-y-9 text-center sm:space-y-11">
          {QUOTE_PARAGRAPHS.map((paragraph, pIdx) => (
            <motion.p
              key={pIdx}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: prefersReducedMotion ? 0.01 : 0.72,
                delay: prefersReducedMotion ? 0 : pIdx * 0.18,
                ease: [0.16, 1, 0.3, 1],
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHoveredParagraph(pIdx);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  setHoveredParagraph((curr) => (curr === pIdx ? null : curr));
                  setActiveWord((curr) =>
                    curr?.paragraphIndex === pIdx ? null : curr
                  );
                }
              }}
              className="text-[1.0625rem] leading-[1.85] font-normal tracking-[0.01em] sm:text-xl sm:leading-[1.9] md:text-[1.3125rem]"
            >
              {renderInteractiveWords(paragraph, pIdx, false)}
            </motion.p>
          ))}

          {/* Emphasized Final Sentence */}
          <motion.footer
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.85,
              delay: prefersReducedMotion ? 0 : 0.36,
              ease: [0.16, 1, 0.3, 1],
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') setHoveredParagraph(2);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') {
                setHoveredParagraph((curr) => (curr === 2 ? null : curr));
                setActiveWord((curr) => (curr?.paragraphIndex === 2 ? null : curr));
              }
            }}
            className="pt-5 sm:pt-7"
          >
            <div
              aria-hidden="true"
              className={`mx-auto mb-8 h-px w-14 bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent transition-opacity duration-500 ${
                hoveredParagraph === 2 ? 'opacity-100' : 'opacity-45'
              }`}
            />
            <p
              className="font-display text-xl leading-[1.6] font-medium tracking-[-0.01em] sm:text-2xl md:text-[1.6875rem]"
              style={{ textWrap: 'balance' }}
            >
              {renderInteractiveWords(FINAL_SENTENCE, 2, true)}
            </p>
          </motion.footer>
        </blockquote>
      </div>
    </section>
  );
}
