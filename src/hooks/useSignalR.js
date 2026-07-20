// src/hooks/useSignalR.js

import { useState, useEffect, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';

// NOTE: Ensure this URL matches the mapping in Program.cs
const HUB_URL = '/notificationhub'; 

/**
 * Custom hook for managing the SignalR connection and receiving notifications.
 * @param {string} token - JWT token for authentication.
 * @param {string} userId - The user ID (used for connection identification).
 * @returns {object} { notifications, setNotifications, unreadCount }
 */
const useSignalR = (token, userId) => {
  const [connection, setConnection] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Function to calculate unread count
  const calculateUnreadCount = useCallback((notifList) => {
      // Count items where notificationId > 0 (to ignore placeholder real-time entries if any) AND isRead is false
      return notifList.filter(n => !n.isRead && n.notificationId > 0).length;
  }, []);

  // Effect to update unread count whenever notifications change
  useEffect(() => {
    setUnreadCount(calculateUnreadCount(notifications));
  }, [notifications, calculateUnreadCount]);


  // 1. Connection and Setup Effect
  useEffect(() => {
    // Only proceed if we have a token and userId
    if (!token || !userId) return;

    const newConnection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => token, // Pass JWT token in header for authentication
        skipNegotiation: true, 
        transport: signalR.HttpTransportType.WebSockets, 
      })
      .withAutomaticReconnect() 
      .build();

    setConnection(newConnection);

    newConnection.start()
      .then(() => {
        console.log('SignalR Connection started.');
        
        // NOTE: JoinGroup is removed as requested. SignalR will use the JWT Claim 
        // (User ID) to identify this connection.
        
        // 2. Set up the handler for incoming notifications
        newConnection.on('ReceiveNotification', (newNotification) => {
          console.log('Received real-time notification:', newNotification);
          
          // Temporary placeholder notification for immediate display:
          const tempNotification = {
              notificationId: Date.now() * -1, // Temporary negative ID
              message: newNotification.message,
              isRead: false,
              createdAt: newNotification.createdAt, 
              relatedEntityId: newNotification.expenseId.toString(),
              notificationType: newNotification.Title,
          };

          // Add the temporary notification to the list
          setNotifications(prevNotifications => [tempNotification, ...prevNotifications]);
        });
      })
      .catch(err => console.error('SignalR Connection Error: ', err.toString()));

    // Cleanup function
    return () => {
      newConnection.stop()
        .then(() => console.log('SignalR Connection stopped.'))
        .catch(err => console.error('Error stopping connection: ', err.toString()));
      newConnection.off('ReceiveNotification');
    };

  }, [token, userId]); 
  
  // Return the necessary states
  return { notifications, setNotifications, unreadCount };
};

export default useSignalR;