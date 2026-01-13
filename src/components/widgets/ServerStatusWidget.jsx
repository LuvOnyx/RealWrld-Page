import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import {
    Server,
    Users,
    Activity,
    Wifi,
    WifiOff,
    RefreshCw,
    Globe,
    Clock,
    Gamepad2
} from "lucide-react";

// This widget fetches server status from FiveM API
// You can configure this with your actual server IP/cfx.re code

export default function ServerStatusWidget({
    serverCode = "your-cfx-code", // CFX.re code like "abc123"
    serverName = "Real-Wrld RP",
    showPlayers = true,
    compact = false
}) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Fetch server status from FiveM API
    const { data: serverData, isLoading, error, refetch } = useQuery({
        queryKey: ['serverStatus', serverCode],
        queryFn: async () => {
            // FiveM API endpoint - replace with your actual server
            const response = await fetch(`https://servers-frontend.fivem.net/api/servers/single/${serverCode}`);
            if (!response.ok) {
                throw new Error('Failed to fetch server status');
            }
            const data = await response.json();
            return data.Data || data;
        },
        enabled: mounted && serverCode !== "your-cfx-code",
        refetchInterval: 60000, // Refresh every minute
        retry: 2,
        staleTime: 30000
    });

    // Mock data for demo/development
    const mockData = {
        hostname: serverName,
        clients: 128,
        sv_maxclients: 256,
        gametype: "Roleplay",
        mapname: "Los Santos",
        online: true
    };

    const data = serverData || mockData;
    const isOnline = !error && (serverData?.clients !== undefined || serverCode === "your-cfx-code");
    const playerCount = data?.clients || 0;
    const maxPlayers = data?.sv_maxclients || 256;
    const fillPercentage = (playerCount / maxPlayers) * 100;

    if (compact) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-gray-900/80 to-gray-800/50 border border-white/10 backdrop-blur-lg"
            >
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                <span className="text-sm font-medium text-white">{serverName}</span>
                <div className="flex items-center gap-1 text-sm">
                    <Users className="w-4 h-4 text-purple-400" />
                    <span className="text-white font-bold">{playerCount}</span>
                    <span className="text-gray-500">/{maxPlayers}</span>
                </div>
            </motion.div>
        );
    }

    return (
        <GlassCard className="p-0 overflow-hidden" hover={false} glow>
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}>
                        {isOnline && (
                            <motion.div
                                className="w-full h-full rounded-full bg-green-500"
                                animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                                transition={{ duration: 2, repeat: Infinity }}
                            />
                        )}
                    </div>
                    <div>
                        <h3 className="font-bold text-white flex items-center gap-2">
                            <Server className="w-4 h-4 text-purple-400" />
                            SERVER STATUS
                        </h3>
                    </div>
                </div>
                <button
                    onClick={() => refetch()}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    title="Refresh"
                >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Content */}
            <div className="p-5">
                {/* Server Name & Status */}
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 flex items-center justify-center">
                        <Gamepad2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white truncate">{serverName}</h4>
                        <div className="flex items-center gap-2">
                            {isOnline ? (
                                <>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-medium">
                                        ONLINE
                                    </span>
                                    <span className="text-xs text-gray-500">{data?.gametype || 'Roleplay'}</span>
                                </>
                            ) : (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 font-medium">
                                    OFFLINE
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Player Count */}
                {showPlayers && isOnline && (
                    <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-purple-400" />
                                <span className="text-sm text-gray-400">Players Online</span>
                            </div>
                            <div className="text-right">
                                <span className="text-2xl font-bold text-white">{playerCount}</span>
                                <span className="text-gray-500">/{maxPlayers}</span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="h-3 rounded-full bg-white/5 overflow-hidden">
                            <motion.div
                                className="h-full rounded-full"
                                style={{
                                    background: fillPercentage > 80
                                        ? 'linear-gradient(90deg, #EF4444, #F97316)'
                                        : fillPercentage > 50
                                            ? 'linear-gradient(90deg, #F59E0B, #10B981)'
                                            : 'linear-gradient(90deg, #8B5CF6, #3B82F6)'
                                }}
                                initial={{ width: 0 }}
                                animate={{ width: `${fillPercentage}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                            />
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-right">{Math.round(fillPercentage)}% capacity</p>
                    </div>
                )}

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex items-center gap-2 mb-1">
                            <Activity className="w-4 h-4 text-green-400" />
                            <span className="text-xs text-gray-400">Uptime</span>
                        </div>
                        <p className="text-lg font-bold text-white">99.9%</p>
                    </div>
                    <div className="p-3 rounded-lg bg-white/5 border border-white/5">
                        <div className="flex items-center gap-2 mb-1">
                            <Globe className="w-4 h-4 text-blue-400" />
                            <span className="text-xs text-gray-400">Region</span>
                        </div>
                        <p className="text-lg font-bold text-white">NA</p>
                    </div>
                </div>

                {/* Join Button */}
                <motion.a
                    href={serverCode !== "your-cfx-code" ? `fivem://connect/cfx.re/join/${serverCode}` : '#'}
                    className="mt-4 block w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-500 text-white text-center font-bold hover:from-purple-500 hover:to-blue-400 transition-all shadow-lg shadow-purple-500/25"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                >
                    <div className="flex items-center justify-center gap-2">
                        <Wifi className="w-5 h-5" />
                        Connect Now
                    </div>
                </motion.a>
            </div>
        </GlassCard>
    );
}
