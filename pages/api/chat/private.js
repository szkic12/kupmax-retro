// Prywatne pokoje czatu - jak na starym Onet.pl
let privateRooms = new Map(); // roomId -> { messages: [], users: [], password: null }

// Proste przechowywanie w pamięci serwera
// (Dane będą dostępne dopóki serwer nie zostanie zrestartowany)
console.log('🔒 Prywatne pokoje czatu - system uruchomiony');

export default function handler(req, res) {
  if (req.method === 'GET') {
    const { roomId } = req.query;
    
    if (!roomId) {
      return res.status(400).json({ error: 'Brak roomId' });
    }

    const room = privateRooms.get(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Pokój nie istnieje' });
    }

    return res.status(200).json({
      messages: room.messages.slice(-100),
      users: room.users,
      roomId: roomId,
      timestamp: Date.now()
    });
  }

  if (req.method === 'POST') {
    const { action, data } = req.body;

    switch (action) {
      case 'create_room':
        // Stwórz nowy prywatny pokój
        const roomId = generateRoomId();
        const password = data.password || null;
        
        const newRoom = {
          messages: [],
          users: [],
          password: password,
          created: new Date().toISOString(),
          creator: data.creator
        };
        
        privateRooms.set(roomId, newRoom);
        
        // Automatycznie dodaj twórcę do pokoju
        const creatorUser = {
          id: data.userId,
          nickname: data.nickname,
          avatar: data.avatar || '👤',
          joinTime: new Date().toISOString()
        };
        
        newRoom.users.push(creatorUser);
        
        // Wiadomość powitalna
        const welcomeMessage = {
          id: Date.now().toString(),
          userId: 'system',
          nickname: 'System',
          avatar: '🔒',
          message: `Prywatny pokój utworzony przez ${data.nickname}`,
          timestamp: new Date().toISOString(),
          type: 'system'
        };
        
        newRoom.messages.push(welcomeMessage);
        
        console.log(`🔒 Utworzono nowy pokój: ${roomId} przez ${data.nickname}`);
        
        return res.status(200).json({ 
          success: true, 
          roomId: roomId,
          messages: newRoom.messages,
          users: newRoom.users
        });

      case 'join_room':
        // Dołącz do istniejącego pokoju
        const joinRoomId = data.roomId;
        const joinRoom = privateRooms.get(joinRoomId);
        
        if (!joinRoom) {
          return res.status(404).json({ error: 'Pokój nie istnieje' });
        }
        
        // Sprawdź hasło jeśli istnieje
        if (joinRoom.password && joinRoom.password !== data.password) {
          return res.status(401).json({ error: 'Nieprawidłowe hasło' });
        }
        
        const joinUser = {
          id: data.userId,
          nickname: data.nickname,
          avatar: data.avatar || '👤',
          joinTime: new Date().toISOString(),
          lastActive: new Date().toISOString()
        };
        
        // Sprawdź czy użytkownik już istnieje w pokoju
        const existingUserIndex = joinRoom.users.findIndex(u => u.id === data.userId);
        
        if (existingUserIndex !== -1) {
          // Użytkownik już istnieje - aktualizuj czas aktywności
          joinRoom.users[existingUserIndex].lastActive = new Date().toISOString();
          console.log(`🔒 ${data.nickname} powrócił do pokoju: ${joinRoomId}`);
        } else {
          // Nowy użytkownik - dodaj do listy
          joinRoom.users.push(joinUser);
          
          // Wiadomość o dołączeniu tylko dla nowych użytkowników
          const joinMessage = {
            id: Date.now().toString(),
            userId: 'system',
            nickname: 'System',
            avatar: '🔒',
            message: `${data.nickname} dołączył do pokoju`,
            timestamp: new Date().toISOString(),
            type: 'system'
          };
          
          joinRoom.messages.push(joinMessage);
          console.log(`🔒 ${data.nickname} dołączył do pokoju: ${joinRoomId}`);
        }
        
        return res.status(200).json({ 
          success: true, 
          messages: joinRoom.messages.slice(-100),
          users: joinRoom.users
        });

      case 'send_message':
        // Wyślij wiadomość do pokoju
        const sendRoomId = data.roomId;
        const sendRoom = privateRooms.get(sendRoomId);
        
        if (!sendRoom) {
          return res.status(404).json({ error: 'Pokój nie istnieje' });
        }
        
        const message = {
          id: Date.now().toString(),
          userId: data.userId,
          nickname: data.nickname,
          avatar: data.avatar,
          message: data.message,
          timestamp: new Date().toISOString(),
          type: 'message'
        };
        
        sendRoom.messages.push(message);
        
        // Aktualizuj czas aktywności użytkownika
        const userIndex = sendRoom.users.findIndex(u => u.id === data.userId);
        if (userIndex !== -1) {
          sendRoom.users[userIndex].lastActive = new Date().toISOString();
        }
        
        // Ogranicz do 500 wiadomości
        if (sendRoom.messages.length > 500) {
          sendRoom.messages = sendRoom.messages.slice(-500);
        }
        
        console.log(`🔒 ${data.nickname} wysłał wiadomość do pokoju: ${sendRoomId}`);
        
        return res.status(200).json({ success: true, message });

      case 'leave_room':
        // Opuść pokój
        const leaveRoomId = data.roomId;
        const leaveRoom = privateRooms.get(leaveRoomId);
        
        if (leaveRoom) {
          // Usuń użytkownika
          leaveRoom.users = leaveRoom.users.filter(u => u.id !== data.userId);
          
          // Wiadomość o opuszczeniu
          const leaveMessage = {
            id: Date.now().toString(),
            userId: 'system',
            nickname: 'System',
            avatar: '🔒',
            message: `${data.nickname} opuścił pokój`,
            timestamp: new Date().toISOString(),
            type: 'system'
          };
          
          leaveRoom.messages.push(leaveMessage);
          
          // Usuń pokój jeśli pusty
          if (leaveRoom.users.length === 0) {
            privateRooms.delete(leaveRoomId);
          }
          
          console.log(`🔒 ${data.nickname} opuścił pokój: ${leaveRoomId}`);
        }
        
        return res.status(200).json({ success: true });

      case 'command':
        // Komendy w prywatnym pokoju
        const commandRoomId = data.roomId;
        const commandRoom = privateRooms.get(commandRoomId);
        
        if (!commandRoom) {
          return res.status(404).json({ error: 'Pokój nie istnieje' });
        }
        
        const command = data.command.toLowerCase();
        let newMessages = [];

        switch (command) {
          case '/help':
            newMessages.push({
              id: Date.now().toString(),
              userId: 'system',
              nickname: 'System',
              avatar: '🔒',
              message: 'Komendy prywatne: /help, /users, /clear, /me [akcja]',
              timestamp: new Date().toISOString(),
              type: 'system'
            });
            break;

          case '/users':
            newMessages.push({
              id: Date.now().toString(),
              userId: 'system',
              nickname: 'System',
              avatar: '🔒',
              message: `W pokoju: ${commandRoom.users.length} użytkowników`,
              timestamp: new Date().toISOString(),
              type: 'system'
            });
            break;

          case '/clear':
            // Wyczyść wiadomości w pokoju
            commandRoom.messages = [];
            newMessages.push({
              id: Date.now().toString(),
              userId: 'system',
              nickname: 'System',
              avatar: '🔒',
              message: 'Pokój został wyczyszczony',
              timestamp: new Date().toISOString(),
              type: 'system'
            });
            break;

          default:
            if (command.startsWith('/me ')) {
              const action = command.substring(4);
              const user = commandRoom.users.find(u => u.id === data.userId);
              if (user) {
                const actionMessage = {
                  id: Date.now().toString(),
                  userId: data.userId,
                  nickname: user.nickname,
                  avatar: user.avatar,
                  message: `${user.nickname} ${action}`,
                  timestamp: new Date().toISOString(),
                  type: 'action'
                };
                
                commandRoom.messages.push(actionMessage);
                newMessages.push(actionMessage);
              }
            }
            break;
        }

        console.log(`🔒 ${data.nickname} użył komendy: ${command} w pokoju: ${commandRoomId}`);
        
        return res.status(200).json({ success: true, newMessages });

      default:
        return res.status(400).json({ error: 'Nieznana akcja' });
    }
  }

  res.status(405).json({ error: 'Metoda nieobsługiwana' });
}

// Generuj unikalny ID pokoju
function generateRoomId() {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}

// Automatyczne czyszczenie nieaktywnych użytkowników co 30 sekund
setInterval(() => {
  const now = new Date();
  for (const [roomId, room] of privateRooms.entries()) {
    let usersRemoved = false;
    
    // Sprawdź aktywność użytkowników
    room.users = room.users.filter(user => {
      const lastActive = new Date(user.lastActive || user.joinTime);
      const minutesSinceActive = (now - lastActive) / (1000 * 60);
      
      // Usuń użytkowników nieaktywnych dłużej niż 5 minut
      if (minutesSinceActive > 5) {
        console.log(`🔒 Usunięto nieaktywnego użytkownika: ${user.nickname} z pokoju: ${roomId}`);
        usersRemoved = true;
        return false;
      }
      return true;
    });
    
    // Jeśli usunięto użytkowników, dodaj wiadomość systemową
    if (usersRemoved && room.users.length > 0) {
      const cleanupMessage = {
        id: Date.now().toString(),
        userId: 'system',
        nickname: 'System',
        avatar: '🔒',
        message: 'System wyczyścił nieaktywnych użytkowników',
        timestamp: now.toISOString(),
        type: 'system'
      };
      room.messages.push(cleanupMessage);
    }
    
    // Usuń pokój jeśli pusty dłużej niż 1 godzinę
    if (room.users.length === 0 && 
        now - new Date(room.created).getTime() > 3600000) {
      privateRooms.delete(roomId);
      console.log(`🔒 Usunięto pusty pokój: ${roomId}`);
    }
  }
}, 30000); // Co 30 sekund
