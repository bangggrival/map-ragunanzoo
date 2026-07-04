const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function checkPort() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const res = await ssh.execCommand('echo password | sudo -S netstat -tulpn | grep 3456');
  console.log('Port 3456:', res.stdout);
  
  ssh.dispose();
}
checkPort().catch(console.error);
