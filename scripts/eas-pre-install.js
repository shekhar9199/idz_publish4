const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const serverOnlyDeps = [
  'express',
  'pg',
  'multer',
  'ws',
  'tsx',
  'http-proxy-middleware',
  'drizzle-orm',
  'drizzle-zod',
  'stripe',
  'stripe-replit-sync',
  '@types/multer',
  '@types/pg',
  '@stardazed/streams-text-encoding',
  '@ungap/structured-clone',
];

const serverOnlyDevDeps = [
  'drizzle-kit',
  '@types/express',
];

for (const dep of serverOnlyDeps) {
  if (pkg.dependencies && pkg.dependencies[dep]) {
    delete pkg.dependencies[dep];
    console.log(`Removed dependency: ${dep}`);
  }
}

for (const dep of serverOnlyDevDeps) {
  if (pkg.devDependencies && pkg.devDependencies[dep]) {
    delete pkg.devDependencies[dep];
    console.log(`Removed devDependency: ${dep}`);
  }
}

if (pkg.scripts && pkg.scripts.postinstall) {
  delete pkg.scripts.postinstall;
  console.log('Removed postinstall script');
}

fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
console.log('package.json cleaned for EAS build');
