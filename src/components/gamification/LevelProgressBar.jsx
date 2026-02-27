import { motion } from "framer-motion";

export default function LevelProgressBar({
  progress,
  currentXp,
  nextLevelXp,
  className = "",
}) {
  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between items-center text-xs text-gray-400 mb-1 font-mono">
        <span>EXP</span>
        <span>
          {Math.floor(currentXp)} / {Math.floor(nextLevelXp)}
        </span>
      </div>

      <div className="relative h-2 bg-gray-800 rounded-full overflow-hidden border border-white/5 box-content">
        {/* Background Glow */}
        <div className="absolute inset-0 bg-purple-900/20" />

        {/* Progress Fill */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-600 to-blue-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]"
        />

        {/* Shine Effect */}
        <motion.div
          animate={{ x: ["-100%", "200%"] }}
          transition={{
            repeat: Infinity,
            duration: 2,
            ease: "linear",
            delay: 1,
          }}
          className="absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12"
        />
      </div>
    </div>
  );
}
