import { useState, useEffect, useCallback } from 'react';
import { useWebSocketContext } from '../contexts/WebSocketContext';
import axios from 'axios';

interface Notification {
  id: string;
  type: 'alert' | 'trade' | 'order' | 'system' | 'info';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  createdAt: string;
  readAt?: string;
}

export const useNotifications = () => {
  const { connected, on, off } = useWebSocketContext();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    try {
      const response = await axios.get('/notifications');
      const data = Array.isArray(response.data) ? response.data : [];
      setNotifications(data);
      
      const unread = data.filter((n: Notification) => !n.isRead).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle new notification from WebSocket
  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
    
    // Show toast notification
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/logo.png',
        });
      }
    }
  }, []);

  // Handle alert from WebSocket
  const handleAlert = useCallback((alert: any) => {
    const notification: Notification = {
      id: alert.id || `alert-${Date.now()}`,
      type: 'alert',
      title: alert.title || 'Alert Triggered',
      message: alert.message,
      data: alert,
      priority: 'high',
      isRead: false,
      createdAt: alert.timestamp || new Date().toISOString(),
    };
    handleNewNotification(notification);
  }, [handleNewNotification]);

  // Mark notification as read
  const markAsRead = useCallback(async (id: string) => {
    try {
      await axios.patch(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      await axios.patch('/notifications/mark-all-read');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  }, []);

  // Delete notification
  const deleteNotification = useCallback(async (id: string) => {
    try {
      await axios.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
      
      const wasUnread = notifications.find(n => n.id === id && !n.isRead);
      if (wasUnread) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  }, [notifications]);

  // Delete all notifications
  const deleteAll = useCallback(async () => {
    try {
      await axios.delete('/notifications');
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to delete all notifications:', error);
    }
  }, []);

  // Request browser notification permission
  const requestPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    
    const init = async () => {
      if (mounted) {
        await fetchNotifications();
        await requestPermission();
      }
    };
    
    init();
    
    return () => {
      mounted = false;
    };
  }, []); // Empty dependency array - only run once

  useEffect(() => {
    if (!connected) return;

    // Listen for WebSocket events
    on('notification', handleNewNotification);
    on('alert', handleAlert);

    return () => {
      off('notification', handleNewNotification);
      off('alert', handleAlert);
    };
  }, [connected, on, off, handleNewNotification, handleAlert]);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAll,
    refresh: fetchNotifications,
  };
};
