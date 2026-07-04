const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function testLocal() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const res = await ssh.execCommand('curl -I http://localhost:3005');
  console.log('CURL Response:', res.stdout);
  
  ssh.dispose();
}
testLocal().catch(console.error);
