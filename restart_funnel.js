const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function run() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  console.log('Restarting Funnel...');
  const res1 = await ssh.execCommand('echo password | sudo -S tailscale funnel --bg=false 3005');
  console.log(res1.stdout);
  console.error(res1.stderr);
  
  const res2 = await ssh.execCommand('echo password | sudo -S tailscale funnel --bg --https=443 3005');
  console.log(res2.stdout);
  console.error(res2.stderr);

  ssh.dispose();
}

run().catch(console.error);
