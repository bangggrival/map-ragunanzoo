const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function testFunnel() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const res = await ssh.execCommand('curl -v https://yaninfo.tail14acf1.ts.net:8443');
  console.log('CURL Response:', res.stdout, res.stderr);
  
  ssh.dispose();
}
testFunnel().catch(console.error);
