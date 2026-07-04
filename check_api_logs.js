const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function checkApiLogs() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const res = await ssh.execCommand('pm2 logs ragunan-map --lines 50 --nostream');
  console.log('LOGS:', res.stdout);
  
  ssh.dispose();
}
checkApiLogs().catch(console.error);
