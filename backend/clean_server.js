const http = require('http');
const server = http.createServer((req, res) => res.end('ok'));
server.listen(5006, () => console.log('clean server running 5006'));
