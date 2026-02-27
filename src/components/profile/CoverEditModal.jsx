import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Loader2, MoveVertical } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";
import NeonButton from "@/components/ui/NeonButton";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";

export default function CoverEditModal({ isOpen, onClose, imageFile, imageUrl, initialOffset, onSave }) {
  const [offsetY, setOffsetY] = useState(initialOffset || 50);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef(0);
  const startOffsetY = useRef(0);
  
  console.log('CoverEditModal Render:', { isOpen, hasImageFile: !!imageFile, hasImageUrl: !!imageUrl, previewUrl });
  
  // Create object URL for preview or use existing URL
  useEffect(() => {
    // Reset state when modal opens or inputs change
    if (imageFile) {
      const url = URL.createObjectURL(imageFile);
      setPreviewUrl(url);
      setOffsetY(50); // Reset for new file
      return () => URL.revokeObjectURL(url);
    } else if (imageUrl) {
      // Handle relative paths from API if needed
      let fullUrl = imageUrl;
      if ((imageUrl.startsWith('/api') || imageUrl.startsWith('/uploads')) && !imageUrl.startsWith('http')) {
         const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
         fullUrl = `${apiUrl}${imageUrl}`;
      }
        
      setPreviewUrl(fullUrl);
      // Only set offset if not already set (or if we want to force it)
      // We'll trust the prop
      setOffsetY(initialOffset ?? 50); 
    }
  }, [imageFile, imageUrl, initialOffset, isOpen]);

  // Drag handlers
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartY.current = e.clientY || e.touches?.[0]?.clientY;
    startOffsetY.current = offsetY;
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    
    const clientY = e.clientY || e.touches?.[0]?.clientY;
    const deltaY = clientY - dragStartY.current;
    
    // Sensitivity factor (adjust for feel)
    const sensitivity = 0.3;
    let newOffset = startOffsetY.current - (deltaY * sensitivity);
    
    // Clamp between 0 and 100
    newOffset = Math.max(0, Math.min(100, newOffset));
    setOffsetY(newOffset);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Add touch/mouse listeners to window when dragging
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging]);

  const handleSave = async () => {
    setIsUploading(true);
    try {
      let finalCoverUrl = imageUrl;

      // If there's a new file, upload it
      if (imageFile) {
        const uploadFormData = new FormData();
        uploadFormData.append('cover', imageFile);
        const data = await base44.auth.uploadCover(uploadFormData);
        finalCoverUrl = data.cover_image;
      }
      
      // Return the (possibly new) URL and the chosen offset
      onSave({
        cover_image: finalCoverUrl,
        cover_offset_y: offsetY
      });
      
      onClose();
    } catch (error) {
      console.error('Save failed:', error);
      toast.error(error.response?.data?.error || "Failed to save cover image");
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-2xl"
        >
          <GlassCard className="overflow-hidden p-0 relative" glow>
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/40">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <MoveVertical className="w-4 h-4 text-purple-400" />
                Reposition Cover Photo
              </h3>
              <button 
                onClick={onClose}
                disabled={isUploading}
                className="p-1 rounded-full hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Preview Area - Matches Profile Aspect Ratio (approx 3/1 or 4/1) */}
            <div className="relative bg-gray-900 aspect-[3/1] w-full overflow-hidden cursor-ns-resize group select-none"
                 onMouseDown={handleMouseDown}
                 onTouchStart={handleMouseDown}
            >
              {previewUrl ? (
                <div 
                  className="absolute inset-0 w-full h-full text-center flex items-center justify-center text-gray-700"
                  style={{
                    backgroundImage: `url("${previewUrl}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: `center ${offsetY}%`,
                    transition: isDragging ? 'none' : 'background-position 0.2s ease-out'
                  }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                  <Loader2 className="w-8 h-8 animate-spin" />
                </div>
              )}
              
              {/* Overlay Guidance - Cleaner & Bottom Aligned */}
              <div className={`absolute bottom-4 left-0 right-0 flex justify-center transition-opacity duration-300 pointer-events-none ${isDragging ? 'opacity-50' : 'opacity-100'}`}>
                <div className="bg-black/70 px-4 py-2 rounded-full text-xs font-medium text-white flex items-center gap-2 backdrop-blur-md border border-white/10 shadow-xl transform group-hover:scale-105 transition-transform">
                  <MoveVertical className="w-3 h-3 text-purple-400" />
                  Drag to Reposition
                </div>
              </div>
              
              {/* Subtle Gradient Overlay */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-gray-900/90 to-transparent pointer-events-none" />
            </div>
            
            {/* Footer */}
            <div className="p-4 border-t border-white/10 bg-black/40 flex justify-between items-center">
              <p className="text-xs text-gray-400">
                {Math.round(offsetY)}% Offset
              </p>
              <div className="flex gap-3">
                <NeonButton variant="secondary" onClick={onClose} disabled={isUploading}>
                  Cancel
                </NeonButton>
                <NeonButton onClick={handleSave} disabled={isUploading}>
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Save Position
                    </>
                  )}
                </NeonButton>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
