const WebSocket = require('ws');

// Levantamos el servidor en el puerto 8080
const wss = new WebSocket.Server({ port: 8080 });

// Aquí guardaremos a los jugadores conectados
let players = {};

console.log("Servidor Host iniciado. Esperando viajeros...");

wss.on('connection', (ws) => {
    // Generar un ID simple para el nuevo jugador
    const playerId = Math.random().toString(36).substring(2, 9);
    players[playerId] = ws;
    
    console.log(`Jugador ${playerId} entró al nexo.`);

    // Avisarle al jugador cuál es su ID
    ws.send(JSON.stringify({ type: 'welcome', id: playerId }));

    // Cuando el servidor recibe un mensaje de un cliente (Godot)
    ws.on('message', (message) => {
        const data = JSON.parse(message);

        // Si es un mensaje de movimiento o cambio de mundo, lo retransmitimos a TODOS los demás
        if (data.type === 'move' || data.type === 'change_world' || data.type === 'chat') {
            broadcast(data, playerId);
        }
    });

    // Cuando alguien cierra el juego
    ws.on('close', () => {
        console.log(`Jugador ${playerId} se desconectó.`);
        delete players[playerId];
        // Avisar a los demás que este avatar debe desaparecer
        broadcast({ type: 'disconnect', id: playerId });
    });
});

// Función para enviar mensajes a todos EXCEPTO al que lo envió
function broadcast(data, senderId = null) {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN && players[senderId] !== client) {
            client.send(JSON.stringify(data));
        }
    });
}