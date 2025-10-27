import { useRef } from "react";
import { gsap } from "gsap";

export default function CustomButton({ text = "Bonjour" }) {
  const buttonRef = useRef(null);
  const spotlightRef = useRef(null);

  const handleMouseMove = (e) => {
    const rect = buttonRef.current.getBoundingClientRect();
    const movX = e.clientX - rect.x;

    gsap.to(spotlightRef.current, {
      x: movX,
      scale: 30,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = (e) => {
    const rect = buttonRef.current.getBoundingClientRect();
    const movX = e.clientX - rect.x;

    gsap.to(spotlightRef.current, {
      x: movX,
      scale: 0,
      duration: 0.3,
      ease: "power2.in",
    });
  };

  return (
    <a
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="
        cursor-pointer w-full relative inline-flex items-center justify-center
        overflow-hidden rounded-[23.5px] p-[2px] text-center no-underline
        bg-gradient-to-r from-[#1e293b] to-[#facc154d]
        group
      "
    >
      {/* Spotlight */}
      <span
        ref={spotlightRef}
        className="
          absolute z-[1] h-[10px] w-[10px] rounded-full
          bg-gradient-to-r from-[#1e293b] to-[#facc154d]
          top-1/2 left-0 scale-0
        "
      />

      {/* Inner wrapper */}
      <span
        className="
          relative flex h-[45px] w-full items-center justify-center
          rounded-[22.5px] transition-colors
          duration-300 ease-in-out group-hover:bg-transparent
        "
      >
        <span
          className="
            font-mono relative z-[2] 
            text-white transition-colors duration-300
          "
        >
          {text}
        </span>
      </span>
    </a>
  );
}
