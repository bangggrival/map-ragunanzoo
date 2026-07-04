const { NodeSSH } = require('node-ssh')
const path = require('path')
const { execSync } = require('child_process');

console.log('Packaging app (excluding dev.db)...');
execSync('tar --exclude=dev.db -czf app.tar.gz src public prisma *.ts *.json *.mjs *.md .env deploy.js');

const ssh = new NodeSSH()

async function deploy() {
  console.log('Connecting to server...')
  await ssh.connect({
    host: '10.41.20.143',
    username: 'yaninfo',
    password: 'password'
  })
  console.log('Connected!')

  const remoteDir = '/home/yaninfo/ragunan-map'
  
  // 1. Create directory
  console.log('Preparing remote directory...')
  await ssh.execCommand(`mkdir -p ${remoteDir}`)
  
  // 2. Upload archive
  console.log('Uploading app.tar.gz (This may take a minute)...')
  await ssh.putFile(path.join(__dirname, 'app.tar.gz'), `${remoteDir}/app.tar.gz`)
  
  // 3. Extract and run setup commands
  console.log('Extracting and configuring on server...')
  const commands = [
    `cd ${remoteDir}`,
    // Clean and install
    `rm -f package-lock.json`,
    `tar -xzf app.tar.gz`,
    `npm install`,
    `npx prisma generate`,
    `npx prisma db push`,
    // Build Next.js
    `rm -f public/sw.js public/workbox-*.js`,
    `rm -rf .next`,
    `npm run build`,
    // Setup PM2
    `pm2 delete ragunan-map || true`,
    `pm2 start npm --name "ragunan-map" -- start -- -p 3005`,
    `pm2 save`
  ]
  
  for (const cmd of commands) {
    console.log(`Executing: ${cmd}`)
    let execCmd = cmd
    if (cmd.startsWith('sudo ')) {
      execCmd = `echo password | sudo -S ${cmd.substring(5)}`
    } else if (cmd.includes('&& sudo ')) {
       // Just in case
       execCmd = cmd.replace('&& sudo ', '&& echo password | sudo -S ')
    }
    
    // Execute command with proper working directory
    const result = await ssh.execCommand(execCmd, { cwd: remoteDir })
    console.log(result.stdout)
    if (result.stderr) console.error(result.stderr)
    
    if (result.code !== 0 && result.code !== null && !cmd.includes('pm2 delete')) {
      console.error(`Command failed with code ${result.code}: ${cmd}`)
      process.exit(1)
    }
  }
  
  console.log('Deployment completed successfully!')
  ssh.dispose()
}

deploy().catch(err => {
  console.error('Deployment failed:', err)
  process.exit(1)
})
