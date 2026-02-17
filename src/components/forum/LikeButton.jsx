import { useState } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function LikeButton({ likes = [], userEmail, onToggle, disabled }) {
  const [isAnimating, setIsAnimating] = useState(false);
  const isLiked = likes.includes(userEmail);
  const likeCount = likes.length;

  const handleClick = () => {
    if (disabled) return;
    setIsAnimating(true);
    onToggle();
    setTimeout(() => setIsAnimating(false), 300);
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all",
        "border",
        isLiked 
          ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20" 
          : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <motion.div
        animate={isAnimating ? { scale: [1, 1.3, 1] } : {}}
        transition={{ duration: 0.3 }}
      >
        <Heart 
          className={cn("w-4 h-4", isLiked && "fill-current")} 
        />
      </motion.div>
      <span className="text-sm font-medium">{likeCount}</span>
    </button>
  );
}
