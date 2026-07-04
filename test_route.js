const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function testRoute() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  // Try calling the route API with some coordinates
  const res = await ssh.execCommand('curl -s "http://localhost:3005/api/route?start=106.820,-6.305&end=106.823,-6.308"');
  console.log('Route API Response:', res.stdout);
  
  ssh.dispose();
}
testRoute().catch(console.error);
