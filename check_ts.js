const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function run() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  const res = await ssh.execCommand('tailscale serve status');
  console.log(res.stdout);
  
  const funnelRes = await ssh.execCommand('tailscale funnel status');
  console.log('Funnel:', funnelRes.stdout);

  ssh.dispose();
}

run().catch(console.error);
