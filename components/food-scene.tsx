const FLOATS = [
  { src: "/food/smash-burger.jpg", className: "top-[12%] left-[4%] w-28 food-delay-0" },
  { src: "/food/chicken-chips.jpg", className: "top-[28%] right-[3%] w-32 food-delay-2" },
  { src: "/food/extra-chips.jpg", className: "bottom-[18%] left-[6%] w-24 food-delay-5" },
  { src: "/food/coke.jpg", className: "top-[58%] right-[8%] w-20 food-delay-7" },
  { src: "/food/chicken-burger.jpg", className: "bottom-[8%] right-[18%] w-28 food-delay-3" },
];

export function FoodScene() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="food-stage absolute inset-0">
        {FLOATS.map((item) => (
          <img
            key={item.src}
            src={item.src}
            alt=""
            className={`food-3d absolute rounded-[2rem] object-cover shadow-[18px_28px_40px_rgba(28,20,16,0.28)] ring-4 ring-white/70 ${item.className}`}
          />
        ))}
      </div>
    </div>
  );
}
