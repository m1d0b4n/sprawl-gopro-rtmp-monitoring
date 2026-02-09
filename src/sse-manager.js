class SSEManager {
  constructor() {
    this.clients = [];
  }

  addClient(req, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });

    res.write('data: {"type":"connected"}\n\n');
    this.clients.push(res);

    req.on('close', () => {
      this.clients = this.clients.filter(c => c !== res);
    });
  }

  broadcast(data) {
    const message = `data: ${JSON.stringify(data)}\n\n`;
    this.clients.forEach(client => {
      try {
        client.write(message);
      } catch (e) {
        // Client disconnected
      }
    });
  }
}

module.exports = { SSEManager };
