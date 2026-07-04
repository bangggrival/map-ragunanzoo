const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function checkPm2() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const status = await ssh.execCommand('pm2 status ragunan-map');
  console.log('STATUS:', status.stdout);
  
  const logs = await ssh.execCommand('pm2 logs ragunan-map --lines 50 --nostream');
  console.log('LOGS:', logs.stdout);
  
  ssh.dispose();
}
checkPm2().catch(console.error);
