import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { io } from 'socket.io-client';
import api from '../services/api';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotification, setShowNotification] = useState(false);
  const [currentNotification, setCurrentNotification] = useState(null);
  const { user, token } = useAuth();

  // Connect to socket
  useEffect(() => {
    if (user && token) {
      const newSocket = io(process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000', {
        auth: { token }
      });

      newSocket.on('connect', () => {
        console.log('Connected to notification server');
        // Join user's groups
        fetchUserGroups();
      });

      // Listen for new notices
      newSocket.on('new-notice', (data) => {
        addNotification({
          id: Date.now(),
          type: 'notice',
          title: 'New Notice',
          message: data.message,
          data: data.notice,
          priority: data.priority,
          timestamp: new Date()
        });
      });

      // Listen for notice updates
      newSocket.on('update-notice', (data) => {
        addNotification({
          id: Date.now(),
          type: 'notice-update',
          title: 'Notice Updated',
          message: data.message,
          data: data.notice,
          timestamp: new Date()
        });
      });

      // Listen for notice deletions
      newSocket.on('delete-notice', (data) => {
        addNotification({
          id: Date.now(),
          type: 'notice-delete',
          title: 'Notice Deleted',
          message: data.message,
          data: data.noticeId,
          timestamp: new Date()
        });
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [user, token]);

  // Fetch user's groups to join socket rooms
  const fetchUserGroups = async () => {
    try {
      const response = await api.get('/groups/my-groups');
      if (response.data.success && socket) {
        const groupIds = response.data.groups.map(g => g.group._id);
        socket.emit('join-groups', groupIds);
      }
    } catch (error) {
      console.error('Failed to fetch user groups for socket:', error);
    }
  };

  // Fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await api.get('/notices/unread/count');
      if (response.data.success) {
        setUnreadCount(response.data.unreadCount);
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      // Poll for unread count every minute
      const interval = setInterval(fetchUnreadCount, 60000);
      return () => clearInterval(interval);
    }
  }, [user, fetchUnreadCount]);

  const addNotification = (notification) => {
    setNotifications(prev => [notification, ...prev].slice(0, 50)); // Keep last 50
    setCurrentNotification(notification);
    setShowNotification(true);
    setUnreadCount(prev => prev + 1);

    // Trigger vibration if supported
    if (window.navigator.vibrate) {
      window.navigator.vibrate(200);
    }

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setShowNotification(false);
    }, 5000);
  };

  const markAsRead = (notificationId) => {
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const hideNotification = () => {
    setShowNotification(false);
  };

  const value = {
    notifications,
    unreadCount,
    showNotification,
    currentNotification,
    addNotification,
    markAsRead,
    markAllAsRead,
    hideNotification,
    fetchUnreadCount
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};