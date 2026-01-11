import { WebSocketServer } from 'ws';

// Przechowywanie aktywnych połączeń i danych
const activeConnections = new Map();
const chatMessages = [];
const activeUsers = new Map();

// Konfiguracja WebSocket Server dla Next.js
const WebSocketHandler = (req, res) => {
  if (res.socket.server.wss) {
    console.log('WebSocket Server już zainicjalizowany');
    res.end();
    return;
  }

  console.log('Inicjalizacja WebSocket Server...');
  
  // Utwórz WebSocket Server
  const wss = new WebSocketServer({ 
    noServer: true,
    path: '/api/websocket'
  });

  res.socket.server.wss = wss;

  // Obsługa upgrade request (WebSocket connection)
  res.socket.server.on('upgrade', (request, socket, head) => {
    if (request.url === '/api/websocket') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    const connectionId = generateId();
    console.log('Nowe połączenie WebSocket:', connectionId);
    
    activeConnections.set(connectionId, {
      ws,
      id: connectionId,
      user: null,
      connectedAt: new Date()
    });

    // Obsługa wiadomości od klienta
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        handleWebSocketMessage(connectionId, message);
      } catch (error) {
        console.error('Błąd parsowania wiadomości:', error);
        sendError(ws, 'Nieprawidłowy format wiadomości');
      }
    });

    // Obsługa zamknięcia połączenia
    ws.on('close', () => {
      console.log('Połączenie zamknięte:', connectionId);
      handleUserLeave(connectionId);
      activeConnections.delete(connectionId);
    });

    // Obsługa błędów
    ws.on('error', (error) => {
      console.error('Błąd WebSocket:', error);
      handleUserLeave(connectionId);
      activeConnections.delete(connectionId);
    });

    // Wysyłanie pingów dla utrzymania połączenia
    const pingInterval = setInterval(() => {
      if (ws.readyState === ws.OPEN) {
        ws.ping();
      }
    }, 30000);

    ws.on('pong', () => {
      // Połączenie aktywne
    });

    ws.on('close', () => {
      clearInterval(pingInterval);
    });

    // Powitanie
    ws.send(JSON.stringify({
      type: 'welcome',
      message: 'Połączono z chatroomem',
      connectionId
    }));
  });

  console.log('WebSocket Server zainicjalizowany');
  res.end();
};

// Generowanie unikalnego ID
function generateId() {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

// Obsługa wiadomości WebSocket
function handleWebSocketMessage(connectionId, message) {
  const connection = activeConnections.get(connectionId);
  if (!connection) return;

  switch (message.type) {
    case 'join':
      handleUserJoin(connectionId, message.data);
      break;
    case 'send_message':
      handleSendMessage(connectionId, message.data);
      break;
    case 'command':
      handleCommand(connectionId, message.data);
      break;
    case 'leave':
      handleUserLeave(connectionId);
      break;
    default:
      sendError(connection.ws, 'Nieznany typ wiadomości');
  }
}

// Obsługa dołączania użytkownika
function handleUserJoin(connectionId, userData) {
  const connection = activeConnections.get(connectionId);
  if (!connection) return;

  const user = {
    id: connectionId,
    nickname: userData.nickname?.trim() || `Użytkownik_${connectionId.substring(0, 6)}`,
    avatar: userData.avatar || '👤',
    joinTime: new Date().toISOString()
  };

  connection.user = user;
  activeUsers.set(connectionId, user);

  // Powiadom wszystkich o nowym użytkowniku
  broadcast({
    type: 'user_joined',
    user,
    timestamp: new Date().toISOString()
  });

  // Wyślij historię czatu do nowego użytkownika
  connection.ws.send(JSON.stringify({
    type: 'chat_history',
    messages: chatMessages.slice(-50),
    users: Array.from(activeUsers.values())
  }));

  // Wiadomość systemowa
  const systemMessage = {
    id: generateId(),
    type: 'system',
    userId: 'system',
    nickname: 'System',
    avatar: '💻',
    message: `${user.nickname} dołączył do czatu`,
    timestamp: new Date().toISOString()
  };

  chatMessages.push(systemMessage);
  broadcast({
    type: 'new_message',
    message: systemMessage
  });

  console.log(`Użytkownik ${user.nickname} dołączył do czatu`);
}

// Obsługa wysyłania wiadomości
function handleSendMessage(connectionId, messageData) {
  const connection = activeConnections.get(connectionId);
  if (!connection || !connection.user) return;

  const message = {
    id: generateId(),
    type: 'message',
    userId: connectionId,
    nickname: connection.user.nickname,
    avatar: connection.user.avatar,
    message: messageData.message,
    timestamp: new Date().toISOString()
  };

  chatMessages.push(message);
  
  // Ogranicz historię do 1000 wiadomości
  if (chatMessages.length > 1000) {
    chatMessages.shift();
  }

  broadcast({
    type: 'new_message',
    message
  });

  console.log(`Wiadomość od ${connection.user.nickname}: ${messageData.message}`);
}

// Obsługa komend
function handleCommand(connectionId, commandData) {
  const connection = activeConnections.get(connectionId);
  if (!connection || !connection.user) return;

  const command = commandData.command.toLowerCase();
  
  switch (command) {
    case '/help':
      connection.ws.send(JSON.stringify({
        type: 'new_message',
        message: {
          id: generateId(),
          type: 'system',
          userId: 'system',
          nickname: 'System',
          avatar: '💻',
          message: 'Dostępne komendy: /help, /users, /clear, /me [akcja]',
          timestamp: new Date().toISOString()
        }
      }));
      break;

    case '/users':
      connection.ws.send(JSON.stringify({
        type: 'new_message',
        message: {
          id: generateId(),
          type: 'system',
          userId: 'system',
          nickname: 'System',
          avatar: '💻',
          message: `Online: ${activeUsers.size} użytkowników`,
          timestamp: new Date().toISOString()
        }
      }));
      break;

    case '/clear':
      // Wyczyść tylko dla tego użytkownika
      connection.ws.send(JSON.stringify({
        type: 'clear_chat'
      }));
      break;

    default:
      if (command.startsWith('/me ')) {
        const action = command.substring(4);
        const actionMessage = {
          id: generateId(),
          type: 'action',
          userId: connectionId,
          nickname: connection.user.nickname,
          avatar: connection.user.avatar,
          message: `${connection.user.nickname} ${action}`,
          timestamp: new Date().toISOString()
        };
        
        chatMessages.push(actionMessage);
        broadcast({
          type: 'new_message',
          message: actionMessage
        });
      }
      break;
  }
}

// Obsługa opuszczania czatu
function handleUserLeave(connectionId) {
  const connection = activeConnections.get(connectionId);
  if (!connection || !connection.user) return;

  const user = connection.user;
  activeUsers.delete(connectionId);

  // Powiadom wszystkich o opuszczeniu użytkownika
  broadcast({
    type: 'user_left',
    userId: connectionId,
    nickname: user.nickname,
    timestamp: new Date().toISOString()
  });

  // Wiadomość systemowa
  const systemMessage = {
    id: generateId(),
    type: 'system',
    userId: 'system',
    nickname: 'System',
    avatar: '💻',
    message: `${user.nickname} opuścił czat`,
    timestamp: new Date().toISOString()
  };

  chatMessages.push(systemMessage);
  broadcast({
    type: 'new_message',
    message: systemMessage
  });

  console.log(`Użytkownik ${user.nickname} opuścił czat`);
}

// Rozgłaszanie wiadomości do wszystkich połączeń
function broadcast(message) {
  const messageStr = JSON.stringify(message);
  
  activeConnections.forEach((connection) => {
    if (connection.ws.readyState === connection.ws.OPEN) {
      connection.ws.send(messageStr);
    }
  });
}

// Wysyłanie błędu do klienta
function sendError(ws, errorMessage) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify({
      type: 'error',
      message: errorMessage
    }));
  }
}

export default WebSocketHandler;
