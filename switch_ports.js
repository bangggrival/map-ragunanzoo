const { NodeSSH } = require('node-ssh');
const ssh = new NodeSSH();

async function switchPorts() {
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  });
  
  console.log('Turning off current funnels...');
  await ssh.execCommand('echo password | sudo -S tailscale funnel --https=443 off');
  await ssh.execCommand('echo password | sudo -S tailscale serve --https=443 off');
  await ssh.execCommand('echo password | sudo -S tailscale funnel --https=8443 off');
  await ssh.execCommand('echo password | sudo -S tailscale serve --https=8443 off');
  
  console.log('Starting Ragunan Map on port 443...');
  const res1 = await ssh.execCommand('echo password | sudo -S tailscale funnel --bg --https=443 3005');
  console.log(res1.stdout, res1.stderr);
  
  console.log('Starting other app on port 8443...');
  const res2 = await ssh.execCommand('echo password | sudo -S tailscale funnel --bg --https=8443 3456');
  console.log(res2.stdout, res2.stderr);
  
  const status = await ssh.execCommand('tailscale serve status');
  console.log(status.stdout);
  
  ssh.dispose();
}
switchPorts().catch(console.error);
