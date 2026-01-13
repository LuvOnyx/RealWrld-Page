import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    X,
    ZoomIn,
    ZoomOut,
    RotateCw,
    Download,
    Maximize2,
    Minimize2
} from "lucide-react";

export default function ImageViewer({
    src,
    alt = "Image",
    isOpen,
    onClose,
    showDownload = true
}) {
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Reset state when opening
    useEffect(() => {
        if (isOpen) {
            setZoom(1);
            setRotation(0);
            setPosition({ x: 0, y: 0 });
        }
    }, [isOpen]);

    // Keyboard controls
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isOpen) return;

            switch (e.key) {
                case 'Escape':
                    onClose();
                    break;
                case '+':
                case '=':
                    setZoom(z => Math.min(z + 0.25, 4));
                    break;
                case '-':
                    setZoom(z => Math.max(z - 0.25, 0.5));
                    break;
                case 'r':
                case 'R':
                    setRotation(r => r + 90);
                    break;
                case '0':
                    setZoom(1);
                    setPosition({ x: 0, y: 0 });
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    // Prevent body scroll when open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleZoomIn = () => setZoom(z => Math.min(z + 0.25, 4));
    const handleZoomOut = () => setZoom(z => Math.max(z - 0.25, 0.5));
    const handleRotate = () => setRotation(r => r + 90);
    const handleReset = () => {
        setZoom(1);
        setRotation(0);
        setPosition({ x: 0, y: 0 });
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = src;
        link.download = alt || 'image';
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleMouseDown = (e) => {
        if (zoom > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleMouseMove = useCallback((e) => {
        if (isDragging && zoom > 1) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    }, [isDragging, dragStart, zoom]);

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleWheel = (e) => {
        e.preventDefault();
        if (e.deltaY < 0) {
            setZoom(z => Math.min(z + 0.1, 4));
        } else {
            setZoom(z => Math.max(z - 0.1, 0.5));
        }
    };

    if (!src) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center"
                    onClick={onClose}
                >
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />

                    {/* Controls */}
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 p-2 rounded-xl bg-gray-900/80 border border-white/10 backdrop-blur-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={handleZoomOut}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            title="Zoom out (-)"
                        >
                            <ZoomOut className="w-5 h-5" />
                        </button>
                        <span className="text-sm text-white min-w-[50px] text-center">
                            {Math.round(zoom * 100)}%
                        </span>
                        <button
                            onClick={handleZoomIn}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            title="Zoom in (+)"
                        >
                            <ZoomIn className="w-5 h-5" />
                        </button>
                        <div className="w-px h-6 bg-white/10" />
                        <button
                            onClick={handleRotate}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            title="Rotate (R)"
                        >
                            <RotateCw className="w-5 h-5" />
                        </button>
                        <button
                            onClick={handleReset}
                            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                            title="Reset (0)"
                        >
                            <Minimize2 className="w-5 h-5" />
                        </button>
                        {showDownload && (
                            <>
                                <div className="w-px h-6 bg-white/10" />
                                <button
                                    onClick={handleDownload}
                                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                                    title="Download"
                                >
                                    <Download className="w-5 h-5" />
                                </button>
                            </>
                        )}
                    </motion.div>

                    {/* Close button */}
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={onClose}
                        className="absolute top-4 right-4 z-10 p-3 rounded-full bg-gray-900/80 border border-white/10 text-white hover:bg-red-500/20 hover:border-red-500/50 transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </motion.button>

                    {/* Image */}
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className="relative max-w-[90vw] max-h-[85vh] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        onWheel={handleWheel}
                        style={{ cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
                    >
                        <motion.img
                            src={src}
                            alt={alt}
                            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
                            style={{
                                transform: `scale(${zoom}) rotate(${rotation}deg) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
                                transition: isDragging ? 'none' : 'transform 0.2s ease'
                            }}
                            draggable={false}
                        />
                    </motion.div>

                    {/* Keyboard hints */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-gray-500 flex items-center gap-4"
                    >
                        <span><kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-400">Esc</kbd> Close</span>
                        <span><kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-400">+/-</kbd> Zoom</span>
                        <span><kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-400">R</kbd> Rotate</span>
                        <span><kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-400">Scroll</kbd> Zoom</span>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

// Hook to use the image viewer
export function useImageViewer() {
    const [viewerState, setViewerState] = useState({ isOpen: false, src: '', alt: '' });

    const openViewer = (src, alt = '') => {
        setViewerState({ isOpen: true, src, alt });
    };

    const closeViewer = () => {
        setViewerState({ isOpen: false, src: '', alt: '' });
    };

    return { viewerState, openViewer, closeViewer };
}

// Wrapper component for clickable images
export function ClickableImage({ src, alt, className, ...props }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <img
                src={src}
                alt={alt}
                className={`cursor-zoom-in ${className || ''}`}
                onClick={() => setIsOpen(true)}
                {...props}
            />
            <ImageViewer
                src={src}
                alt={alt}
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
            />
        </>
    );
}
