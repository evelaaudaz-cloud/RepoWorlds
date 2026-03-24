const WebSocket = require('ws');

// Usamos el puerto de Render o el 8080 local
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: port });

// Aquí guardaremos las conexiones físicas (los sockets)
let clients = {};
// Aquí guardaremos los DATOS de cada jugador (posición, mundo, etc.)
let playerStates = {};

console.log(`Servidor Host iniciado en puerto ${port}. Esperando viajeros...`);

wss.on('connection', (ws) => {
    // 1. Generar ID único
    const playerId = Math.random().toString(36).substring(2, 9);
    clients[playerId] = ws;
    
    console.log(`Jugador ${playerId} entró al nexo.`);

    // 2. Avisar al nuevo jugador cuál es su ID
    ws.send(JSON.stringify({ type: 'welcome', id: playerId }));

    // 3. Sincronización Inicial: Mandarle al nuevo los datos de los que YA ESTÁN
    Object.keys(playerStates).forEach((existingId) => {
        ws.send(JSON.stringify(playerStates[existingId]));
    });

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            if (data.type === 'move') {
                // GUARDAR el estado en el servidor para los nuevos que entren
                playerStates[playerId] = data;
                // Reenviar a los demás
                broadcast(data, playerId);
            } 
            
            else if (data.type === 'chat' || data.type === 'change_world') {
                broadcast(data, playerId);
            }
        } catch (e) {
            console.error("Error procesando mensaje:", e);
        }
    });

    ws.on('close', () => {
        console.log(`Jugador ${playerId} se desconectó.`);
        
        // Limpiamos la memoria del servidor
        delete clients[playerId];
        delete playerStates[playerId];
        
        // Avisamos a todos los demás que borren el cubo de este ID
        broadcast({ type: 'disconnect', id: playerId });
    });

    // Manejo de errores para evitar que el servidor se caiga
    ws.on('error', (err) => {
        console.error(`Error en socket del jugador ${playerId}:`, err);
    });
});

function broadcast(data, senderId) {
    const message = JSON.stringify(data);
    wss.clients.forEach((client) => {
        // Solo enviamos si el socket está abierto y no es el que envió el mensaje
        if (client.readyState === WebSocket.OPEN && client !== clients[senderId]) {
            client.send(message);
        }
    });
}
