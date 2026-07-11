module.exports = {
  apps: [
    {
      name: 'product-reels-api',
      cwd: __dirname + '/..',
      script: 'npm',
      args: 'run start --workspace=apps/api',
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '512M',
    },
    {
      name: 'product-reels-web',
      cwd: __dirname + '/..',
      script: 'npm',
      args: 'run start --workspace=apps/web',
      env: {
        NODE_ENV: 'production',
        PORT: '3000',
      },
      max_memory_restart: '512M',
    },
  ],
};
