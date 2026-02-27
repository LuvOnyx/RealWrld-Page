import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import NeonButton from "@/components/ui/NeonButton";
import {
  Download,
  FileText,
  Calendar,
  HardDrive,
  ShieldCheck,
  X,
  Archive,
  Code,
  Image as ImageIcon,
  Database,
  File,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://digitalrizz.com/api";

// Icon mapping (reused from FileUploader for consistency)
const ICONS = {
  Archive,
  Code,
  Image: ImageIcon,
  FileText,
  Database,
  File,
};

const getIconComponent = (iconName) => ICONS[iconName] || File;

export default function DownloadModal({ isOpen, onClose, file }) {
  const [downloadStarted, setDownloadStarted] = useState(false);

  if (!file) return null;

  const IconComponent = getIconComponent(file.icon);
  const downloadUrl = `${API_URL}/uploads/download/${file.filename}`;

  const handleDownload = () => {
    setDownloadStarted(true);
    setTimeout(() => {
      window.open(downloadUrl, "_blank");
      setDownloadStarted(false);
      onClose();
    }, 800); // Small delay for animation
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-gray-900/95 backdrop-blur-xl border border-white/10 p-0 overflow-hidden shadow-2xl shadow-purple-900/50">
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative"
          >
            {/* Decorative Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 via-transparent to-blue-600/10 pointer-events-none" />

            {/* Header */}
            <div className="p-6 text-center relative z-10">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: "spring" }}
                className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center mb-4 border border-white/10 shadow-[0_0_30px_-5px_rgba(168,85,247,0.3)]"
              >
                <IconComponent
                  className="w-10 h-10"
                  style={{ color: file.color || "#a855f7" }}
                />
              </motion.div>

              <DialogTitle className="text-2xl font-bold text-white mb-1">
                {file.originalName}
              </DialogTitle>
              <DialogDescription className="text-gray-400">
                Ready to download
              </DialogDescription>

              <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                <span className="uppercase tracking-wider font-semibold text-purple-400">
                  {file.extension?.replace(".", "") || "FILE"}
                </span>
                <span>•</span>
                <span>{file.sizeFormatted}</span>
              </div>
            </div>

            {/* Details Grid */}
            <div className="px-6 pb-6 relative z-10">
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col items-center justify-center text-center">
                  <Clock className="w-5 h-5 text-blue-400 mb-1" />
                  <span className="text-xs text-gray-500">Uploaded</span>
                  <span className="text-sm font-medium text-gray-300">
                    {format(
                      new Date(file.uploadedAt || Date.now()),
                      "MMM d, yyyy",
                    )}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex flex-col items-center justify-center text-center">
                  <ShieldCheck className="w-5 h-5 text-green-400 mb-1" />
                  <span className="text-xs text-gray-500">Status</span>
                  <span className="text-sm font-medium text-gray-300">
                    Scanned & Safe
                  </span>
                </div>
              </div>

              {/* Download Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDownload}
                className="w-full relative group overflow-hidden rounded-xl"
              >
                <div
                  className={`
                                    absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 transition-all duration-300
                                    ${downloadStarted ? "opacity-0" : "opacity-100"}
                                `}
                />

                <div
                  className={`
                                    absolute inset-0 bg-green-500 transition-all duration-300 flex items-center justify-center
                                    ${downloadStarted ? "opacity-100" : "opacity-0"}
                                `}
                />

                <div className="relative p-4 flex items-center justify-center gap-3 font-bold text-white text-lg">
                  {downloadStarted ? (
                    <>
                      <CheckCircle2 className="w-6 h-6 animate-bounce" />
                      <span>Starting Download...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-6 h-6 group-hover:animate-pulse" />
                      <span>DOWNLOAD NOW</span>
                    </>
                  )}
                </div>

                {/* Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000" />
              </motion.button>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-colors z-50"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
