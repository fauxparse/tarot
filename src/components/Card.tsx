import { useLayoutEffect, useRef } from "react";
import type { Card as TarotCard } from "../cards";
import { getCardFilename } from "../cards";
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

// Only a black shadow: anything lighter would brighten the black table as cards pile up.
const FACE =
  "absolute inset-0 overflow-hidden rounded-[22px] border border-[#dab98b]/65 bg-white shadow-[0_10px_30px_rgb(0_0_0_/_75%)] [backface-visibility:hidden]";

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
      className="relative aspect-[3/5] w-[min(66vw,370px)] [perspective:calc(min(66vw,370px)*6)]"
    >
      <div ref={cardRef} className="absolute inset-0 origin-bottom-right [transform-style:preserve-3d]">
        <span className={`${FACE} [transform:rotateY(180deg)]`}>
          <img className="absolute [inset:20px_12px] h-[calc(100%-40px)] w-[calc(100%-24px)] select-none rounded-xl bg-white object-cover" src="/cards/back.jpg" alt="" draggable="false" />
          <span className="absolute inset-0 bg-(--back-shade)" />
        </span>
        <span className={FACE}>
          <img className="absolute [inset:20px_12px] h-[calc(100%-40px)] w-[calc(100%-24px)] select-none rounded-xl bg-white object-contain" src={image} alt="" draggable="false" />
          <span className="absolute inset-0 bg-(--front-shade)" />
        </span>
      </div>
    </div>
  );
}

export default Card;
