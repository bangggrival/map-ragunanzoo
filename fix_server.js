const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function fixServer() {
  console.log('Connecting...');
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  console.log('Cleaning .next and rebuilding...');
  const res = await ssh.execCommand('rm -rf .next && npm run build', { cwd: '/home/yaninfo/ragunan-map' });
  console.log(res.stdout);
  if (res.stderr) console.error(res.stderr);
  
  console.log('Restarting pm2...');
  const res2 = await ssh.execCommand('pm2 restart ragunan-map', { cwd: '/home/yaninfo/ragunan-map' });
  console.log(res2.stdout);
  
  ssh.dispose();
}
fixServer().catch(console.error);
