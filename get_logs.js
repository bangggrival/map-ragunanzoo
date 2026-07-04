const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function getLogs() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  const result = await ssh.execCommand('pm2 logs ragunan-map --lines 100 --nostream');
  console.log('STDOUT:', result.stdout);
  console.log('STDERR:', result.stderr);
  
  ssh.dispose();
}
getLogs().catch(console.error);
