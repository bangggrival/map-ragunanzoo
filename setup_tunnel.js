const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function run() {
  console.log('Connecting to Ubuntu server...');
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  console.log('Connected!');

  console.log('Starting Tailscale Funnel on port 8443 pointing to 3005...');
  // We might need sudo for tailscale? usually not for funnel.
  const tunnelRes = await ssh.execCommand('echo password | sudo -S tailscale funnel --bg --https=8443 3005');
  console.log('Tunnel Output:', tunnelRes.stdout);
  if (tunnelRes.stderr) console.error('Tunnel Error:', tunnelRes.stderr);
  
  console.log('Checking PM2 status...');
  const pm2Res = await ssh.execCommand('pm2 status');
  console.log(pm2Res.stdout);
  
  ssh.dispose();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
