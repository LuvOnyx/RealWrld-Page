import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import NotificationList from "@/components/notifications/NotificationList";
import GlassCard from "@/components/ui/GlassCard";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Notifications() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const { data: notificationsData = { notifications: [] }, isLoading, refetch } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => base44.entities.Notification.list(1, 50),
    enabled: !!user
  });

  const handleMarkAllRead = async () => {
    await base44.entities.Notification.markAllRead();
    refetch();
  };

  const notifications = notificationsData.notifications || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <GlassCard className="p-0 overflow-hidden">
          <NotificationList 
            notifications={notifications} 
            onMarkAllRead={handleMarkAllRead}
            onClose={() => {}} // No-op for page view
          />
        </GlassCard>
      </motion.div>
    </div>
  );
}
