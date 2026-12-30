import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 400);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      className={`
        fixed z-50
        bottom-5 right-4
        flex items-center justify-center
        h-11 w-11
        sm:bottom-6 sm:right-6 sm:h-12 sm:w-12
        lg:bottom-8 lg:right-8 lg:h-13 lg:w-13
        rounded-xl sm:rounded-2xl
        border border-teal-500/20
        bg-teal-600 text-white
        shadow-lg shadow-teal-900/20
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:bg-teal-700 hover:shadow-xl
        active:scale-95
        focus:outline-none focus:ring-4 focus:ring-teal-500/30
        dark:border-teal-400/20
        dark:bg-teal-500
        dark:hover:bg-teal-400 dark:hover:text-slate-950
        ${
          isVisible
            ? "translate-y-0 scale-100 opacity-100 pointer-events-auto"
            : "translate-y-4 scale-90 opacity-0 pointer-events-none"
        }
      `}
    >
      <ArrowUp size={19} className="sm:h-5 sm:w-5" strokeWidth={2.5} />
    </button>
  );
}
