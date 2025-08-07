#!/usr/bin/env node

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const inquirer = require('inquirer');
const { Command } = require('commander');
const { execSync } = require('child_process');

const program = new Command();

program
  .name('create-vexdocs-app')
  .description('Create a new Vexdocs documentation project')
  .version('1.0.0')
  .argument('[project-name]', 'Name of the project directory')
  .action(async (projectName) => {
    await createProject(projectName);
  });

async function createProject(projectName) {
  console.log(chalk.blue.bold('🚀 Creating a new Vexdocs project...\n'));

  try {
    let name = projectName;
    if (!name) {
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'projectName',
          message: 'What is your project name?',
          default: 'my-docs',
          validate: (input) => {
            if (!input.trim()) return 'Project name is required';
            if (fs.existsSync(input)) return 'Directory already exists';
            return true;
          }
        }
      ]);
      name = answers.projectName;
    }

    if (fs.existsSync(name)) {
      console.log(chalk.red(`❌ Error: Directory '${name}' already exists`));
      process.exit(1);
    }

    const projectPath = path.resolve(name);
    fs.mkdirSync(projectPath, { recursive: true });

    await downloadVexdocs(projectPath);

    await createPackageJson(projectPath, name);

    await createProjectReadme(projectPath, name);

    console.log(chalk.green.bold('\n✅ Vexdocs project created successfully!'));
    console.log(chalk.cyan('\n📁 Project structure:'));
    console.log(chalk.gray(`  ${name}/`));
    console.log(chalk.gray(`  ├── src/`));
    console.log(chalk.gray(`  ├── assets/`));
    console.log(chalk.gray(`  ├── vexdocs`));
    console.log(chalk.gray(`  ├── docs/`));
    console.log(chalk.gray(`  │   ├── config.json`));
    console.log(chalk.gray(`  │   ├── v1.0/`));
    console.log(chalk.gray(`  │   │   ├── README.md`));
    console.log(chalk.gray(`  │   │   ├── getting-started.md`));
    console.log(chalk.gray(`  │   │   ├── guides/`));
    console.log(chalk.gray(`  │   │   └── ...`));
    console.log(chalk.gray(`  ├── package.json`));
    console.log(chalk.gray(`  └── README.md`));

    console.log(chalk.cyan('\n🚀 Next steps:'));
    console.log(chalk.gray(`  cd ${name}`));
    console.log(chalk.gray(`  npm start`));

    console.log(chalk.cyan('\n📖 Documentation will be available at:'));
    console.log(chalk.gray(`  http://localhost:3000`));

  } catch (error) {
    console.error(chalk.red(`❌ Error creating project: ${error.message}`));
    process.exit(1);
  }
}

async function downloadVexdocs(projectPath) {
  console.log(chalk.blue('📦 Downloading Vexdocs from npm...'));
  
  try {
    const tempDir = path.join(projectPath, '.temp');
    fs.mkdirSync(tempDir, { recursive: true });
    
    execSync('npm pack vexdocs', { 
      cwd: tempDir, 
      stdio: 'pipe' 
    });
    
    const files = fs.readdirSync(tempDir);
    const tarball = files.find(file => file.endsWith('.tgz'));
    
    if (!tarball) {
      throw new Error('Failed to download vexdocs package');
    }
    
    execSync(`tar -xzf ${tarball}`, { 
      cwd: tempDir, 
      stdio: 'pipe' 
    });
    
    const extractedDirs = fs.readdirSync(tempDir).filter(dir => 
      fs.statSync(path.join(tempDir, dir)).isDirectory() && 
      dir !== 'node_modules'
    );
    
    if (extractedDirs.length === 0) {
      throw new Error('Failed to extract vexdocs package');
    }
    
    const packageDir = path.join(tempDir, extractedDirs[0]);
    
    const filesToCopy = ['src', 'assets', 'vexdocs', 'docs'];
    
    for (const file of filesToCopy) {
      const sourcePath = path.join(packageDir, file);
      const destPath = path.join(projectPath, file);
      
      if (fs.existsSync(sourcePath)) {
        if (fs.statSync(sourcePath).isDirectory()) {
          fs.copySync(sourcePath, destPath);
        } else {
          fs.copyFileSync(sourcePath, destPath);
        }
        console.log(chalk.gray(`  ✅ Copied ${file}`));
      }
    }
    
    const vexdocsExecutable = path.join(projectPath, 'vexdocs');
    if (fs.existsSync(vexdocsExecutable)) {
      fs.chmodSync(vexdocsExecutable, '755');
    }
    
    fs.removeSync(tempDir);
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to download vexdocs: ${error.message}`));
    throw error;
  }
}

async function createPackageJson(projectPath, name) {
  const packageJson = {
    name: name.replace(/[^a-z0-9-]/gi, '-').toLowerCase(),
    version: '1.0.0',
    description: 'Project documentation',
    private: true,
    scripts: {
      start: './vexdocs serve',
      dev: './vexdocs dev',
      build: './vexdocs build',
      serve: './vexdocs serve',
      clean: './vexdocs clean'
    },
    keywords: [
      'documentation',
      'docs',
      'markdown',
      'vexdocs'
    ],
    author: '',
    license: 'MIT',
    dependencies: {},
    devDependencies: {}
  };

  fs.writeFileSync(
    path.join(projectPath, 'package.json'),
    JSON.stringify(packageJson, null, 2)
  );
}

async function createProjectReadme(projectPath, name) {
  const readmeContent = `# ${name}

A Vexdocs documentation project.

## Quick Start

\`\`\`bash
# Start development server
npm start

# Build for production
npm run build

# Or use vexdocs directly
./vexdocs serve
./vexdocs build
\`\`\`

## Project Structure

\`\`\`
${name}/
├── src/                  # Vexdocs source files
├── assets/               # Theme assets
├── vexdocs               # Executable
├── docs/                 # Your documentation
│   ├── config.json      # Configuration
│   └── v1.0/           # Version v1.0
├── package.json          # Project configuration
└── README.md            # This file
\`\`\`

## Documentation

Visit http://localhost:3000 after running \`npm start\` to see your documentation.

## Learn More

- [Vexdocs Documentation](https://github.com/xentixar/vexdocs)
- [Markdown Guide](https://github.com/xentixar/vexdocs/docs/v1.0/guides/markdown-guide.md)

---

*Generated by create-vexdocs-app*
`;

  fs.writeFileSync(
    path.join(projectPath, 'README.md'),
    readmeContent
  );
}

process.on('unhandledRejection', (error) => {
  console.error(chalk.red(`❌ Unhandled error: ${error.message}`));
  process.exit(1);
});

program.parse(); 