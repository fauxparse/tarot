import { useLayoutEffect, useRef } from "react";
import type { Card as TarotCard } from "../cards";
import { cardBackImage, getCardFilename } from "../cards";
import { dealPose, faceShades, poseTransform, restingTransform } from "../cardMotion";
import type { Resting } from "../cardMotion";

type CardProps = {
  card: TarotCard;
  /** How far through the deal the card is: 0 below the screen, 1 at rest. */
  progress: number;
  /** Whether the card turns over on the way: a dealt card does, one swept back stays face up. */
  flip: boolean;
  resting: Resting;
};

/** Keeps the card and its shadow clear of the screen until it starts moving. */
const OFFSCREEN_MARGIN = 80;

// Sizes scale with --card-w, the card's width. Only a black shadow: anything lighter would brighten
// the black table as cards pile up.
const FACE =
  "absolute inset-0 overflow-hidden rounded-[calc(var(--card-w)*0.06)] border border-[#dab98b]/65 bg-white shadow-[0_10px_30px_rgb(0_0_0_/_75%)] [backface-visibility:hidden]";

function Card({ card, progress, flip, resting }: CardProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const image = getCardFilename(card);
  const label = "name" in card ? card.name : `${card.rank} of ${card.suit}`;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const node = cardRef.current;
    if (!stage || !node) return;

    const startY = window.innerHeight - stage.getBoundingClientRect().top + OFFSCREEN_MARGIN;
    const pose = dealPose(progress, { width: stage.offsetWidth, height: stage.offsetHeight, startY, flip });
    // At rest, drop the 3D transform so the card renders crisply.
    const rest = restingTransform(resting);
    node.style.transform = progress < 1 ? `${rest} ${poseTransform(pose)}` : rest;
    const shades = faceShades(pose);
    node.style.setProperty("--front-shade", shades.front);
    node.style.setProperty("--back-shade", shades.back);
  }, [progress, flip, resting]);

  return (
    <div
      ref={stageRef}
      role="img"
      aria-label={label}
      className="relative aspect-[3/5] w-(--card-w) [--card-w:min(60vw,42vh)] [perspective:calc(var(--card-w)*6)]"
    >
      <div ref={cardRef} className="absolute inset-0 origin-bottom-right [transform-style:preserve-3d]">
        <span className={`${FACE} [transform:rotateY(180deg)]`}>
          <img className="absolute [inset:3.25%] h-[93.5%] w-[93.5%] select-none rounded-[calc(var(--card-w)*0.032)] bg-white object-cover" src={cardBackImage} alt="" draggable="false" />
          <span className="absolute inset-0 bg-(--back-shade)" />
        </span>
        <span className={FACE}>
          <img className="absolute [inset:3.25%] h-[93.5%] w-[93.5%] select-none rounded-[calc(var(--card-w)*0.032)] bg-white object-contain" src={image} alt="" draggable="false" />
          <span className="absolute inset-0 bg-(--front-shade)" />
        </span>
      </div>
    </div>
  );
}

export default Card;
