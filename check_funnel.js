const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function checkFunnel() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const result = await ssh.execCommand('tailscale serve status');
  console.log('STDOUT:', result.stdout);
  console.log('STDERR:', result.stderr);
  
  ssh.dispose();
}
checkFunnel().catch(console.error);
