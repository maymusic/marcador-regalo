const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// Estado Inicial Limpio (Sin RAC)
let gameState = {
    homeName: 'LOC', awayName: 'VIS',
    homeFullName: 'EQUIPO LOCAL', awayFullName: 'EQUIPO VISITANTE',
    mainColor: '#0f172a',
    homeScore: 0, awayScore: 0, 
    homeGlobalScore: 0, awayGlobalScore: 0,
    homeColor: '#3b82f6', awayColor: '#ef4444', 
    homeLogo: '', awayLogo: '', 
    homeReds: 0, awayReds: 0,
    minutes: 0, seconds: 0, addedTime: 0, isRunning: false,
    showScoreboard: true, 
    showGlobal: false     
};

// Estado Alineación
let lineupState = {
    teamName: 'NUEVO EQUIPO', teamLogoBase64: '', color: '#3b82f6', bgColor: '#0a0f19',
    formation: '4-3-3', dtName: 'DIRECTOR TÉCNICO', dtPhotoBase64: '',
    info1: 'LIGA TDP - FASE FINAL', info2: 'ESTADIO LOCAL', info3: 'ÁRBITRO CENTRAL',
    players: Array(11).fill({ number: '0', name: 'JUGADOR', photoBase64: '' })
};

let timerInterval;

function startTimer() {
    if (!timerInterval) {
        gameState.isRunning = true;
        timerInterval = setInterval(() => {
            gameState.seconds++;
            if (gameState.seconds >= 60) { gameState.seconds = 0; gameState.minutes++; }
            io.emit('updateTimer', { minutes: gameState.minutes, seconds: gameState.seconds });
        }, 1000);
    }
}

function stopTimer() { gameState.isRunning = false; clearInterval(timerInterval); timerInterval = null; }

io.on('connection', (socket) => {
    socket.emit('stateUpdate', gameState);
    socket.emit('updateTimer', { minutes: gameState.minutes, seconds: gameState.seconds });
    socket.emit('lineupUpdate', lineupState);

    // Controles del Marcador
    socket.on('toggleScoreboard', (isVisible) => { gameState.showScoreboard = isVisible; io.emit('stateUpdate', gameState); });
    socket.on('updateScore', (data) => { 
        gameState.homeScore = data.homeScore; gameState.awayScore = data.awayScore; 
        gameState.homeGlobalScore = data.homeGlobalScore; gameState.awayGlobalScore = data.awayGlobalScore;
        gameState.showGlobal = data.showGlobal; io.emit('stateUpdate', gameState); 
    });
    socket.on('updateTeamInfo', (data) => { 
        gameState.mainColor = data.mainColor; gameState.homeName = data.homeName; gameState.awayName = data.awayName; 
        gameState.homeFullName = data.homeFullName; gameState.awayFullName = data.awayFullName;
        gameState.homeColor = data.homeColor; gameState.awayColor = data.awayColor; 
        if (data.homeLogo !== undefined) gameState.homeLogo = data.homeLogo; 
        if (data.awayLogo !== undefined) gameState.awayLogo = data.awayLogo;
        io.emit('stateUpdate', gameState); 
    });
    socket.on('updateAddedTime', (time) => { gameState.addedTime = time; io.emit('stateUpdate', gameState); });
    socket.on('updateCards', (data) => { gameState.homeReds = data.homeReds; gameState.awayReds = data.awayReds; io.emit('stateUpdate', gameState); });
    socket.on('triggerSubstitution', (data) => { io.emit('showSubstitution', data); });
    
    // Controles del Reloj
    socket.on('timerControl', (command) => {
        if (command.action === 'start') startTimer();
        else if (command.action === 'pause') stopTimer();
        else if (command.action === 'reset') { stopTimer(); gameState.minutes = 0; gameState.seconds = 0; gameState.addedTime = 0; io.emit('updateTimer', { minutes: 0, seconds: 0 }); }
        else if (command.action === 'set') { gameState.minutes = parseInt(command.minutes) || 0; gameState.seconds = 0; io.emit('updateTimer', { minutes: gameState.minutes, seconds: gameState.seconds }); }
        io.emit('stateUpdate', gameState);
    });

    // Alineación
    socket.on('updateLineup', (data) => { lineupState = data; io.emit('lineupUpdate', lineupState); });
    socket.on('startLineupAnimation', () => { io.emit('triggerLineupAnimation'); });
    socket.on('hideLineup', () => { io.emit('triggerHideLineup'); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => { console.log(`🚀 Sistema Unificado corriendo en http://localhost:${PORT}`); });